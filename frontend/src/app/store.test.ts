import { describe, expect, it } from 'vitest';
import { createAppStore } from './store';
import { createMockApi } from '../services/mockApi';
import { ApiException } from '../services/api';
import { login, logout } from '../features/auth/authSlice';
import { fetchGames } from '../features/catalog/catalogSlice';
import { deleteEntry, fetchLibrary, saveEntry } from '../features/library/librarySlice';
import { parseCatalogQuery } from '../domain/catalog';
import { games } from '../data/games';
import type { EntryInput, Game, Page } from '../domain/types';

const input: EntryInput = { platform: 'pc', status: 'planned', rating: null, notes: '' };
describe('Redux async state', () => {
  it('ignores a slow old search result', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    let resolveOld!: (value: Page<Game>) => void;
    api.games.list = (query) =>
      query.q === 'old'
        ? new Promise((resolve) => {
            resolveOld = resolve;
          })
        : Promise.resolve({ items: [games[1]], total: 1, page: 1, pageSize: 12 });
    const store = createAppStore(api);
    const old = store.dispatch(fetchGames(parseCatalogQuery(new URLSearchParams('q=old'))));
    expect(store.getState().catalog.status).toBe('loading');
    await store.dispatch(fetchGames(parseCatalogQuery(new URLSearchParams('q=new'))));
    resolveOld({ items: [games[0]], total: 1, page: 1, pageSize: 12 });
    await old;
    expect(store.getState().catalog.result.items[0].title).toBe('Moss Garden');
  });
  it('preserves previous catalog on failure and clears error when retrying', async () => {
    let broken = false;
    const api = createMockApi({
      storage: localStorage,
      delayMs: 0,
      before: () => {
        if (broken) throw new Error('Offline');
      },
    });
    const store = createAppStore(api);
    const query = parseCatalogQuery(new URLSearchParams());
    await store.dispatch(fetchGames(query));
    broken = true;
    await store.dispatch(fetchGames(query));
    expect(store.getState().catalog).toMatchObject({ status: 'failed', result: { total: 12 } });
    broken = false;
    const retry = store.dispatch(fetchGames(query));
    expect(store.getState().catalog.error).toBeNull();
    await retry;
    expect(store.getState().catalog.status).toBe('succeeded');
  });
  it('does not remove entries when deletion fails; logout clears private Redux state', async () => {
    const api = createMockApi({
      storage: localStorage,
      delayMs: 0,
      before: (op) => {
        if (op === 'library.remove') throw new Error('Offline');
      },
    });
    const store = createAppStore(api);
    await store.dispatch(login('Алексей'));
    await store.dispatch(saveEntry({ gameId: games[0].id, input }));
    const id = store.getState().library.items[0].id;
    await store.dispatch(deleteEntry(id));
    expect(store.getState().library).toMatchObject({ operationStatus: 'failed', items: [{ id }] });
    await store.dispatch(logout());
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().library.items).toEqual([]);
  });
  it('passes field errors through rejectWithValue', async () => {
    const api = createMockApi({
      storage: localStorage,
      delayMs: 0,
      before: (op) => {
        if (op === 'library.create')
          throw new ApiException({
            code: 'VALIDATION_ERROR',
            message: 'Ошибка',
            fields: { rating: 'Неверная оценка' },
          });
      },
    });
    const store = createAppStore(api);
    await store.dispatch(login('Алексей'));
    const action = await store.dispatch(saveEntry({ gameId: games[0].id, input }));
    expect(saveEntry.rejected.match(action)).toBe(true);
    expect(store.getState().library.operationError?.fields?.rating).toBe('Неверная оценка');
  });
  it('does not restore private data from a late list after logout', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    const store = createAppStore(api);
    await store.dispatch(login('Алексей'));
    await store.dispatch(saveEntry({ gameId: games[0].id, input }));
    const saved = store.getState().library.items;
    let finish!: (items: typeof saved) => void;
    api.library.list = () =>
      new Promise((resolve) => {
        finish = resolve;
      });
    const pending = store.dispatch(fetchLibrary());
    await store.dispatch(logout());
    finish(saved);
    await pending;
    expect(store.getState().library.items).toEqual([]);
  });
});
