import type {
  ApiError,
  CatalogQuery,
  DemoUser,
  EntryInput,
  Game,
  LibraryEntry,
  Page,
} from '../domain/types';

export interface GameApi {
  list(query: CatalogQuery, signal?: AbortSignal): Promise<Page<Game>>;
  get(id: string, signal?: AbortSignal): Promise<Game>;
}
export interface LibraryApi {
  list(signal?: AbortSignal): Promise<LibraryEntry[]>;
  create(gameId: string, input: EntryInput, signal?: AbortSignal): Promise<LibraryEntry>;
  update(id: string, input: EntryInput, signal?: AbortSignal): Promise<LibraryEntry>;
  remove(id: string, signal?: AbortSignal): Promise<string>;
}
export interface Api {
  games: GameApi;
  library: LibraryApi;
  auth: {
    restore(signal?: AbortSignal): Promise<DemoUser | null>;
    login(name: string, signal?: AbortSignal): Promise<DemoUser>;
    logout(signal?: AbortSignal): Promise<void>;
  };
}
export class ApiException extends Error {
  constructor(public detail: ApiError) {
    super(detail.message);
  }
}
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiException) return error.detail;
  return {
    code: 'UNEXPECTED_ERROR',
    message: 'Не удалось выполнить действие. Попробуйте ещё раз.',
  };
}
