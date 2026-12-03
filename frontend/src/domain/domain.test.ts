import { describe, expect, it } from 'vitest';
import { games } from '../data/games';
import {
  filterGames,
  formatDuration,
  gameCount,
  parseCatalogQuery,
  serializeCatalogQuery,
} from './catalog';
import { summarizeLibrary, validateLibraryEntry } from './library';
import type { LibraryEntry } from './types';

describe('catalog URL and filtering', () => {
  it('normalizes invalid URL values and trims search', () => {
    expect(
      parseCatalogQuery(
        new URLSearchParams(
          'q= orbit &page=-2&pageSize=100&maxMinutes=abc&platform=phone&genre=no&sort=no',
        ),
      ),
    ).toEqual({
      q: 'orbit',
      page: 1,
      pageSize: 12,
      maxMinutes: null,
      platform: '',
      genre: '',
      sort: 'title-asc',
    });
  });
  it('round-trips all valid query fields', () => {
    const query = parseCatalogQuery(
      new URLSearchParams(
        'q=Garden&platform=pc&genre=puzzle&maxMinutes=600&sort=duration-desc&page=2&pageSize=3',
      ),
    );
    expect(parseCatalogQuery(serializeCatalogQuery(query))).toEqual(query);
  });
  it('combines filters with AND and excludes unknown durations', () => {
    const query = parseCatalogQuery(
      new URLSearchParams('platform=switch&genre=puzzle&maxMinutes=300'),
    );
    expect(filterGames(games, query).items.map((game) => game.title)).toEqual(['Moss Garden']);
  });
  it('sorts unknown duration last in both directions without mutating the source', () => {
    const original = games.map((game) => game.id);
    for (const sort of ['duration-asc', 'duration-desc'])
      expect(
        filterGames(games, parseCatalogQuery(new URLSearchParams({ sort }))).items.at(-1)?.title,
      ).toBe('Wandering Shapes');
    expect(games.map((game) => game.id)).toEqual(original);
  });
  it('returns the actual total for an out-of-range page', () => {
    expect(
      filterGames(games, parseCatalogQuery(new URLSearchParams('page=20&pageSize=4'))),
    ).toMatchObject({ items: [], total: 12, page: 20 });
  });
  it('formats fractional hours and Russian plural forms', () => {
    expect(formatDuration(90)).toBe('1,5 ч');
    expect([1, 2, 5, 11, 21].map(gameCount)).toEqual([
      '1 игра',
      '2 игры',
      '5 игр',
      '11 игр',
      '21 игра',
    ]);
  });
});

describe('entry validation and summary', () => {
  const valid = { platform: 'pc', status: 'planned', rating: '', notes: '  На выходные  ' };
  it('keeps an absent rating null and trims notes', () => {
    expect(validateLibraryEntry(valid, games[0]).value).toEqual({
      platform: 'pc',
      status: 'planned',
      rating: null,
      notes: 'На выходные',
    });
  });
  it.each(['0', '11', '2.5', 'bad'])('rejects rating %s', (rating) => {
    expect(validateLibraryEntry({ ...valid, rating }, games[0]).errors.rating).toBeTruthy();
  });
  it.each(['1', '10'])('accepts boundary rating %s', (rating) => {
    expect(validateLibraryEntry({ ...valid, rating }, games[0]).value?.rating).toBe(Number(rating));
  });
  it('rejects unsupported platforms, statuses and long notes together', () => {
    expect(
      Object.keys(
        validateLibraryEntry(
          { platform: 'xbox', status: 'won', rating: '', notes: 'a'.repeat(2001) },
          games[0],
        ).errors,
      ).sort(),
    ).toEqual(['notes', 'platform', 'status']);
  });
  it('does not count unrated games as zero when computing the average', () => {
    const entry: LibraryEntry = {
      id: 'one',
      gameId: games[0].id,
      game: games[0],
      platform: 'pc',
      status: 'completed',
      rating: 8,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    expect(
      summarizeLibrary([entry, { ...entry, id: 'two', status: 'planned', rating: null }]),
    ).toEqual({ total: 2, planned: 1, playing: 0, completed: 1, dropped: 0, averageRating: 8 });
    expect(summarizeLibrary([]).averageRating).toBeNull();
  });
});
