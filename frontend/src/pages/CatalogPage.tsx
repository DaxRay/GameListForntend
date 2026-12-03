import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { fetchGames } from '../features/catalog/catalogSlice';
import { gameCount, parseCatalogQuery, serializeCatalogQuery } from '../domain/catalog';
import { genres, platforms, type CatalogQuery } from '../domain/types';
import { AsyncState, Button, Field } from '../components/ui';
import { GameCard } from '../components/GameCard';

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const query = useMemo(() => parseCatalogQuery(params), [params]);
  const [search, setSearch] = useState(query.q);
  const dispatch = useAppDispatch();
  const { result, status, error } = useAppSelector((state) => state.catalog);
  const entries = useAppSelector((state) => state.library.items);
  useEffect(() => {
    document.title = 'Каталог игр — PlayShelf';
  }, []);
  useEffect(() => {
    setSearch(query.q);
  }, [query.q]);
  useEffect(() => {
    const request = dispatch(fetchGames(query));
    return () => request.abort();
  }, [dispatch, query]);
  function update(changes: Partial<CatalogQuery>) {
    setParams(serializeCatalogQuery({ ...query, page: 1, ...changes }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    update({ q: search.trim().slice(0, 100) });
  }
  const active = !!(
    query.q ||
    query.platform ||
    query.genre ||
    query.maxMinutes ||
    query.page !== 1 ||
    query.sort !== 'title-asc'
  );
  const pages = Math.ceil(result.total / query.pageSize);
  return (
    <>
      <section className="catalog-hero" aria-labelledby="catalog-title">
        <div className="hero-copy">
          <p className="eyebrow">ДЛЯ ВЕЧЕРА. ДЛЯ ВЫХОДНЫХ. ДЛЯ СЕБЯ.</p>
          <h1 id="catalog-title">
            Ваша следующая
            <br />
            <span>любимая игра.</span>
          </h1>
          <p>
            Найдите историю под своё настроение и время.
            <br className="desktop-break" /> Сохраните на полку — и возвращайтесь, когда захотите.
          </p>
          <div className="hero-footnote">
            <span aria-hidden="true">✦</span> Маленькие открытия. Большие впечатления.
          </div>
        </div>
        <Link
          className="hero-feature"
          to="/games/a0ce4f2d-719a-4408-8e50-d06bad6a62cf"
          aria-label="Открыть Orbit Letters"
        >
          <img src="/covers/orbit.svg" width="720" height="960" alt="" />
          <div>
            <span className="feature-label">ОТКРОЙТЕ ДЛЯ СЕБЯ</span>
            <strong>Orbit Letters</strong>
            <span>Приключение среди звёзд · 8 ч</span>
          </div>
        </Link>
      </section>
      <section aria-labelledby="explore-title" className="catalog-section">
        <div className="section-heading">
          <h2 id="explore-title">Найдите свою историю</h2>
          <span className="muted">Коллекция из 12 демоигр</span>
        </div>
        <form className="search-row" onSubmit={submit} role="search">
          <label className="sr-only" htmlFor="search">
            Название игры
          </label>
          <div className="search-input">
            <span aria-hidden="true">⌕</span>
            <input
              id="search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={100}
              placeholder="Какую игру ищем?"
            />
          </div>
          <Button type="submit">Найти</Button>
        </form>
        <div className="filters">
          <Field id="platform" label="Платформа">
            <select
              id="platform"
              value={query.platform}
              onChange={(event) =>
                update({
                  platform: parseCatalogQuery(new URLSearchParams({ platform: event.target.value }))
                    .platform,
                })
              }
            >
              <option value="">Все платформы</option>
              {Object.entries(platforms).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="genre" label="Жанр">
            <select
              id="genre"
              value={query.genre}
              onChange={(event) =>
                update({
                  genre: parseCatalogQuery(new URLSearchParams({ genre: event.target.value }))
                    .genre,
                })
              }
            >
              <option value="">Все жанры</option>
              {Object.entries(genres).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="duration" label="Время на прохождение">
            <select
              id="duration"
              value={query.maxMinutes ?? ''}
              onChange={(event) =>
                update({ maxMinutes: event.target.value ? Number(event.target.value) : null })
              }
            >
              <option value="">Сколько угодно</option>
              <option value="300">До 5 часов</option>
              <option value="600">До 10 часов</option>
              <option value="1200">До 20 часов</option>
              {query.maxMinutes && ![300, 600, 1200].includes(query.maxMinutes) && (
                <option value={query.maxMinutes}>До {query.maxMinutes} мин</option>
              )}
            </select>
          </Field>
          <Field id="sort" label="Сортировка">
            <select
              id="sort"
              value={query.sort}
              onChange={(event) =>
                update({
                  sort: parseCatalogQuery(new URLSearchParams({ sort: event.target.value })).sort,
                })
              }
            >
              <option value="title-asc">По названию</option>
              <option value="duration-asc">Сначала короткие</option>
              <option value="duration-desc">Сначала длинные</option>
            </select>
          </Field>
        </div>
        <div className="results-line">
          <p aria-live="polite">
            {status === 'loading'
              ? 'Ищем игры…'
              : status === 'succeeded'
                ? gameCount(result.total)
                : 'Каталог'}
            {query.q && <span className="muted"> по запросу «{query.q}»</span>}
          </p>
          {active && (
            <button
              className="text-button"
              onClick={() => {
                setParams({});
                setSearch('');
              }}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
        {status === 'loading' || status === 'idle' ? (
          <AsyncState kind="loading" title="Собираем каталог…" />
        ) : status === 'failed' ? (
          <AsyncState
            kind="error"
            title="Каталог временно недоступен"
            message={error?.message}
            onRetry={() => {
              void dispatch(fetchGames(query));
            }}
          />
        ) : result.items.length === 0 ? (
          <AsyncState
            kind="empty"
            title="Пока ничего не нашлось"
            message="Попробуйте другое название или уберите часть фильтров."
          >
            <Button
              variant="secondary"
              onClick={() => {
                setParams({});
                setSearch('');
              }}
            >
              Показать все игры
            </Button>
          </AsyncState>
        ) : (
          <div className="game-grid">
            {result.items.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                entry={entries.find((entry) => entry.gameId === game.id)}
              />
            ))}
          </div>
        )}
        {status === 'succeeded' && (pages > 1 || query.page > 1) && (
          <nav className="pagination" aria-label="Страницы каталога">
            <Button
              variant="secondary"
              disabled={query.page === 1}
              onClick={() => update({ page: query.page - 1 })}
            >
              Предыдущая
            </Button>
            <span>
              Страница {query.page}
              {pages > 0 && ` из ${pages}`}
            </span>
            <Button
              variant="secondary"
              disabled={query.page >= pages}
              onClick={() => update({ page: query.page + 1 })}
            >
              Следующая
            </Button>
          </nav>
        )}
      </section>
    </>
  );
}
