import { games as fixtures } from '../data/games';
import { filterGames } from '../domain/catalog';
import { validateLibraryEntry } from '../domain/library';
import type { DemoUser, EntryInput, Game, LibraryEntry } from '../domain/types';
import { ApiException, type Api } from './api';

export const LIBRARY_KEY = 'playshelf.library.v1';
export const SESSION_KEY = 'playshelf.demo-session.v1';
type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Operation =
  | 'games.list'
  | 'games.get'
  | 'library.list'
  | 'library.create'
  | 'library.update'
  | 'library.remove'
  | 'auth.restore'
  | 'auth.login'
  | 'auth.logout';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function fail(code: string, message: string): never {
  throw new ApiException({ code, message });
}

// Dependencies make delays, failure, storage and generated IDs controllable in tests.
export function createMockApi(options: {
  storage: StoragePort;
  delayMs?: number;
  games?: Game[];
  now?: () => string;
  makeId?: () => string;
  before?: (operation: Operation) => void;
}): Api {
  const catalog = options.games ?? fixtures;
  const now = options.now ?? (() => new Date().toISOString());
  const makeId = options.makeId ?? (() => crypto.randomUUID());

  async function wait(operation: Operation, signal?: AbortSignal) {
    signal?.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', abort);
        resolve();
      }, options.delayMs ?? 260);
      signal?.addEventListener('abort', abort, { once: true });
    });
    signal?.throwIfAborted();
    options.before?.(operation);
  }
  function read(key: string): unknown {
    let value: string | null;
    try {
      value = options.storage.getItem(key);
    } catch {
      return fail(
        'STORAGE_UNAVAILABLE',
        'Браузер не разрешил чтение сохранений. Разрешите хранение данных сайта и повторите действие.',
      );
    }
    if (value === null) return null;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return fail(
        'CORRUPTED_STORAGE',
        'Сохранённые данные повреждены. Они не были перезаписаны. Обратитесь к инструкции восстановления в README.',
      );
    }
  }
  function write(key: string, value: unknown) {
    try {
      options.storage.setItem(key, JSON.stringify(value));
    } catch {
      fail(
        'STORAGE_UNAVAILABLE',
        'Браузер не сохранил данные. Проверьте доступное место и разрешение на хранение данных, затем повторите.',
      );
    }
  }
  function user(): DemoUser | null {
    const value = read(SESSION_KEY);
    if (value === null) return null;
    if (
      !record(value) ||
      value.id !== 'local-demo' ||
      typeof value.name !== 'string' ||
      value.name.trim().length < 2 ||
      value.name.length > 40
    )
      return fail(
        'CORRUPTED_STORAGE',
        'Не удалось прочитать демонстрационный профиль. Проверьте сохранения браузера.',
      );
    return { id: 'local-demo', name: value.name };
  }
  function requireUser() {
    if (!user()) fail('UNAUTHORIZED', 'Откройте демопрофиль, чтобы продолжить.');
  }
  function findGame(id: string): Game {
    return (
      catalog.find((game) => game.id === id) ??
      fail('NOT_FOUND', 'Игра не найдена. Вернитесь в каталог.')
    );
  }
  function validate(input: EntryInput, game: Game): EntryInput {
    const checked = validateLibraryEntry(
      { ...input, rating: input.rating === null ? '' : String(input.rating) },
      game,
    );
    if (!checked.value)
      throw new ApiException({
        code: 'VALIDATION_ERROR',
        message: 'Проверьте поля формы.',
        fields: checked.errors,
      });
    return checked.value;
  }
  function entries(): LibraryEntry[] {
    const stored = read(LIBRARY_KEY);
    if (stored === null) return [];
    if (!record(stored) || stored.version !== 1 || !Array.isArray(stored.entries))
      return fail(
        'CORRUPTED_STORAGE',
        'Формат коллекции не поддерживается. Исходные данные сохранены без изменений.',
      );
    const ids = new Set<string>();
    const gameIds = new Set<string>();
    return stored.entries.map((raw: unknown) => {
      if (
        !record(raw) ||
        typeof raw.id !== 'string' ||
        typeof raw.gameId !== 'string' ||
        typeof raw.platform !== 'string' ||
        typeof raw.status !== 'string' ||
        typeof raw.notes !== 'string' ||
        !(raw.rating === null || typeof raw.rating === 'number') ||
        typeof raw.createdAt !== 'string' ||
        typeof raw.updatedAt !== 'string' ||
        !Number.isFinite(Date.parse(raw.createdAt)) ||
        !Number.isFinite(Date.parse(raw.updatedAt))
      )
        return fail(
          'CORRUPTED_STORAGE',
          'Повреждена запись коллекции. Данные не были перезаписаны.',
        );
      const game = findGame(raw.gameId);
      const check = validateLibraryEntry(
        {
          platform: raw.platform,
          status: raw.status,
          notes: raw.notes,
          rating: raw.rating === null ? '' : String(raw.rating),
        },
        game,
      );
      if (!check.value || !raw.id || ids.has(raw.id) || gameIds.has(raw.gameId))
        return fail(
          'CORRUPTED_STORAGE',
          'Коллекция содержит некорректные или повторяющиеся записи. Данные не были перезаписаны.',
        );
      ids.add(raw.id);
      gameIds.add(raw.gameId);
      return {
        ...check.value,
        id: raw.id,
        gameId: raw.gameId,
        game,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      };
    });
  }
  function persist(items: LibraryEntry[]) {
    // Catalog stays read-only; only entry fields are stored.
    write(LIBRARY_KEY, { version: 1, entries: items.map(({ game: _game, ...entry }) => entry) });
  }

  return {
    games: {
      async list(query, signal) {
        await wait('games.list', signal);
        return filterGames(catalog, query);
      },
      async get(id, signal) {
        await wait('games.get', signal);
        return findGame(id);
      },
    },
    auth: {
      async restore(signal) {
        await wait('auth.restore', signal);
        return user();
      },
      async login(name, signal) {
        await wait('auth.login', signal);
        const trimmed = name.trim();
        if (trimmed.length < 2 || trimmed.length > 40)
          fail('VALIDATION_ERROR', 'Имя должно содержать от 2 до 40 символов.');
        const profile = { id: 'local-demo', name: trimmed };
        write(SESSION_KEY, profile);
        return profile;
      },
      async logout(signal) {
        await wait('auth.logout', signal);
        try {
          options.storage.removeItem(SESSION_KEY);
        } catch {
          fail(
            'STORAGE_UNAVAILABLE',
            'Браузер не позволил закрыть демопрофиль. Повторите действие.',
          );
        }
      },
    },
    library: {
      async list(signal) {
        await wait('library.list', signal);
        requireUser();
        return entries();
      },
      async create(gameId, input, signal) {
        await wait('library.create', signal);
        requireUser();
        const items = entries();
        if (items.some((entry) => entry.gameId === gameId))
          fail(
            'CONFLICT',
            'Эта игра уже есть в коллекции. Обновите страницу и откройте её запись.',
          );
        const game = findGame(gameId);
        const timestamp = now();
        const entry = {
          ...validate(input, game),
          gameId,
          game,
          id: makeId(),
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        persist([...items, entry]);
        return entry;
      },
      async update(id, input, signal) {
        await wait('library.update', signal);
        requireUser();
        const items = entries();
        const old =
          items.find((entry) => entry.id === id) ??
          fail('NOT_FOUND', 'Запись не найдена. Возможно, она удалена в другой вкладке.');
        const entry = { ...old, ...validate(input, old.game), updatedAt: now() };
        persist(items.map((item) => (item.id === id ? entry : item)));
        return entry;
      },
      async remove(id, signal) {
        await wait('library.remove', signal);
        requireUser();
        const items = entries();
        if (!items.some((entry) => entry.id === id))
          fail('NOT_FOUND', 'Запись уже удалена. Обновите коллекцию.');
        persist(items.filter((entry) => entry.id !== id));
        return id;
      },
    },
  };
}
