import { describe, expect, it } from 'vitest';
import { createMockApi, LIBRARY_KEY } from './mockApi';
import { games } from '../data/games';
import type { EntryInput } from '../domain/types';

const input: EntryInput = { platform: 'pc', status: 'planned', rating: null, notes: '' };
describe('browser storage adapter', () => {
  it('completes CRUD and preserves data across adapter recreation', async () => {
    let api = createMockApi({ storage: localStorage, delayMs: 0 });
    await api.auth.login('Алексей');
    const entry = await api.library.create(games[0].id, input);
    api = createMockApi({ storage: localStorage, delayMs: 0 });
    expect(await api.library.list()).toEqual([entry]);
    await api.library.update(entry.id, { ...input, status: 'completed', rating: 9 });
    expect((await api.library.list())[0]).toMatchObject({ status: 'completed', rating: 9 });
    await api.library.remove(entry.id);
    expect(await api.library.list()).toEqual([]);
  });
  it('rejects duplicate games and unsupported platforms', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    await api.auth.login('Алексей');
    await expect(
      api.library.create(games[0].id, { ...input, platform: 'xbox' }),
    ).rejects.toMatchObject({ detail: { code: 'VALIDATION_ERROR' } });
    await api.library.create(games[0].id, input);
    await expect(api.library.create(games[0].id, input)).rejects.toMatchObject({
      detail: { code: 'CONFLICT' },
    });
    expect(await api.library.list()).toHaveLength(1);
  });
  it('does not overwrite malformed saved data', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    await api.auth.login('Алексей');
    localStorage.setItem(LIBRARY_KEY, '{broken');
    await expect(api.library.create(games[0].id, input)).rejects.toMatchObject({
      detail: { code: 'CORRUPTED_STORAGE' },
    });
    expect(localStorage.getItem(LIBRARY_KEY)).toBe('{broken');
  });
  it('reports write failures and leaves previous data unchanged', async () => {
    const normal = createMockApi({ storage: localStorage, delayMs: 0 });
    await normal.auth.login('Алексей');
    const entry = await normal.library.create(games[0].id, input);
    const api = createMockApi({
      delayMs: 0,
      storage: {
        getItem: (key) => localStorage.getItem(key),
        removeItem: (key) => localStorage.removeItem(key),
        setItem: () => {
          throw new DOMException('Quota', 'QuotaExceededError');
        },
      },
    });
    await expect(api.library.update(entry.id, { ...input, rating: 10 })).rejects.toMatchObject({
      detail: { code: 'STORAGE_UNAVAILABLE' },
    });
    expect((await normal.library.list())[0].rating).toBeNull();
  });
  it('rejects access after logout, but restores the same demo collection after reopening', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    await api.auth.login('Алексей');
    await api.library.create(games[0].id, input);
    await api.auth.logout();
    await expect(api.library.list()).rejects.toMatchObject({ detail: { code: 'UNAUTHORIZED' } });
    await api.auth.login('Новое имя');
    expect(await api.library.list()).toHaveLength(1);
  });
  it('cancels a pending write without side effects', async () => {
    const api = createMockApi({ storage: localStorage, delayMs: 0 });
    await api.auth.login('Алексей');
    const controller = new AbortController();
    const pending = api.library.create(games[0].id, input, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(await api.library.list()).toEqual([]);
  });
});
