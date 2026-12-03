export const platforms = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Nintendo Switch',
} as const;
export const genres = {
  adventure: 'Приключения',
  rpg: 'Ролевая',
  puzzle: 'Головоломки',
  strategy: 'Стратегии',
  action: 'Экшен',
} as const;
export const statuses = {
  planned: 'Хочу пройти',
  playing: 'Играю',
  completed: 'Пройдено',
  dropped: 'Отложено',
} as const;
export type Platform = keyof typeof platforms;
export type Genre = keyof typeof genres;
export type EntryStatus = keyof typeof statuses;
export type Sort = 'title-asc' | 'duration-asc' | 'duration-desc';
export type LoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface Game {
  id: string;
  title: string;
  description: string;
  genre: Genre;
  platforms: Platform[];
  estimatedMinutes: number | null;
  coverKey: string;
}
export interface CatalogQuery {
  q: string;
  platform: Platform | '';
  genre: Genre | '';
  maxMinutes: number | null;
  sort: Sort;
  page: number;
  pageSize: number;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface EntryInput {
  platform: Platform;
  status: EntryStatus;
  rating: number | null;
  notes: string;
}
export interface LibraryEntry extends EntryInput {
  id: string;
  gameId: string;
  createdAt: string;
  updatedAt: string;
  game: Game;
}
export interface EntryDraft {
  platform: string;
  status: string;
  rating: string;
  notes: string;
}
export type FieldErrors = Partial<Record<keyof EntryDraft, string>>;
export interface ApiError {
  code: string;
  message: string;
  fields?: FieldErrors;
}
export interface DemoUser {
  id: string;
  name: string;
}

export function isKey<T extends object>(
  value: string,
  dictionary: T,
): value is Extract<keyof T, string> {
  return Object.hasOwn(dictionary, value);
}
