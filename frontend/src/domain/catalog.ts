import { genres, isKey, platforms, type CatalogQuery, type Game, type Page } from './types';

function boundedInteger(raw: string | null, fallback: number, max: number): number {
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 1 && value <= max ? value : fallback;
}

// The browser normalizes editable URLs. The future HTTP API will reject invalid DTOs.
export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  const platform = params.get('platform') ?? '';
  const genre = params.get('genre') ?? '';
  const sort = params.get('sort');
  const maxMinutes = boundedInteger(params.get('maxMinutes'), 0, 100000);
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    platform: isKey(platform, platforms) ? platform : '',
    genre: isKey(genre, genres) ? genre : '',
    sort: sort === 'duration-asc' || sort === 'duration-desc' ? sort : 'title-asc',
    maxMinutes: maxMinutes || null,
    page: boundedInteger(params.get('page'), 1, 100000),
    pageSize: boundedInteger(params.get('pageSize'), 12, 48),
  };
}

export function serializeCatalogQuery(query: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.platform) params.set('platform', query.platform);
  if (query.genre) params.set('genre', query.genre);
  if (query.maxMinutes !== null) params.set('maxMinutes', String(query.maxMinutes));
  if (query.sort !== 'title-asc') params.set('sort', query.sort);
  if (query.page !== 1) params.set('page', String(query.page));
  if (query.pageSize !== 12) params.set('pageSize', String(query.pageSize));
  return params;
}

export function filterGames(games: readonly Game[], query: CatalogQuery): Page<Game> {
  const filtered = games.filter(
    (game) =>
      game.title.toLocaleLowerCase().includes(query.q.toLocaleLowerCase()) &&
      (!query.platform || game.platforms.includes(query.platform)) &&
      (!query.genre || game.genre === query.genre) &&
      (query.maxMinutes === null ||
        (game.estimatedMinutes !== null && game.estimatedMinutes <= query.maxMinutes)),
  );
  filtered.sort((a, b) => {
    if (query.sort === 'title-asc')
      return a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id);
    if (a.estimatedMinutes === null)
      return b.estimatedMinutes === null ? a.id.localeCompare(b.id) : 1;
    if (b.estimatedMinutes === null) return -1;
    const delta = a.estimatedMinutes - b.estimatedMinutes;
    return (query.sort === 'duration-asc' ? delta : -delta) || a.id.localeCompare(b.id);
  });
  const start = (query.page - 1) * query.pageSize;
  return {
    items: filtered.slice(start, start + query.pageSize),
    total: filtered.length,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export function formatDuration(minutes: number | null): string {
  if (minutes === null) return 'Время неизвестно';
  return minutes < 60
    ? `${minutes} мин`
    : `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(minutes / 60)} ч`;
}

export function gameCount(count: number): string {
  const form = new Intl.PluralRules('ru').select(count);
  return `${count} ${form === 'one' ? 'игра' : form === 'few' ? 'игры' : 'игр'}`;
}
