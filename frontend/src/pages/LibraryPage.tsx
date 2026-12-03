import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import {
  clearOperation,
  deleteEntry,
  fetchLibrary,
  selectLibrarySummary,
  selectSortedLibrary,
} from '../features/library/librarySlice';
import { statuses, platforms, isKey, type LibraryEntry } from '../domain/types';
import { AsyncState, Button, Dialog } from '../components/ui';
import { gameCount } from '../domain/catalog';

export function LibraryPage() {
  const dispatch = useAppDispatch();
  const library = useAppSelector((state) => state.library);
  const items = useAppSelector(selectSortedLibrary);
  const summary = useAppSelector(selectLibrarySummary);
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status') ?? '';
  const status = isKey(rawStatus, statuses) ? rawStatus : '';
  const filtered = status ? items.filter((entry) => entry.status === status) : items;
  const [deleting, setDeleting] = useState<LibraryEntry | null>(null);
  const location = useLocation();
  const [notice, setNotice] = useState(() => {
    const state: unknown = location.state;
    return state && typeof state === 'object' && 'saved' in state && state.saved === true
      ? 'Запись сохранена в коллекцию.'
      : '';
  });
  useEffect(() => {
    document.title = 'Моя коллекция — PlayShelf';
  }, []);
  const busy = library.operationStatus === 'loading';
  function closeDelete() {
    if (!busy) {
      setDeleting(null);
      dispatch(clearOperation());
    }
  }
  async function confirmDelete() {
    if (!deleting || busy) return;
    const result = await dispatch(deleteEntry(deleting.id));
    if (deleteEntry.fulfilled.match(result)) {
      setNotice(`«${deleting.game.title}» удалена из коллекции.`);
      setDeleting(null);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ВАШИ ИСТОРИИ И ВПЕЧАТЛЕНИЯ</p>
          <h1>
            Моя коллекция<span className="accent">.</span>
          </h1>
          <p className="muted">Всё, во что хочется сыграть. Всё, что хочется запомнить.</p>
        </div>
        <Link className="button-link secondary" to="/games">
          Найти игру
        </Link>
      </div>
      {notice && (
        <div className="success-message" role="status">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Скрыть уведомление">
            ×
          </button>
        </div>
      )}
      <div className="stats-grid">
        <div>
          <strong>{summary.total}</strong>
          <span>В коллекции</span>
        </div>
        <div>
          <strong>{summary.playing}</strong>
          <span>Сейчас играете</span>
        </div>
        <div>
          <strong>{summary.completed}</strong>
          <span>Пройдено</span>
        </div>
        <div>
          <strong>{summary.averageRating === null ? '—' : summary.averageRating.toFixed(1)}</strong>
          <span>Средняя оценка</span>
        </div>
      </div>
      <div className="status-filters" role="group" aria-label="Фильтр статуса">
        <button aria-pressed={!status} onClick={() => setParams({})}>
          Все игры <span>{summary.total}</span>
        </button>
        {Object.entries(statuses).map(([key, label]) => (
          <button
            key={key}
            aria-pressed={status === key}
            onClick={() => setParams({ status: key })}
          >
            {label} <span>{summary[key as keyof typeof statuses]}</span>
          </button>
        ))}
      </div>
      {library.status === 'idle' || library.status === 'loading' ? (
        <AsyncState kind="loading" title="Открываем коллекцию…" />
      ) : library.status === 'failed' ? (
        <AsyncState
          kind="error"
          title="Не удалось открыть коллекцию"
          message={library.error?.message}
          onRetry={() => {
            void dispatch(fetchLibrary());
          }}
        />
      ) : !filtered.length ? (
        <AsyncState
          kind="empty"
          title={items.length ? 'Здесь пока пусто' : 'Ваша полка ждёт первую игру'}
          message={
            items.length
              ? 'Игры с другими статусами остаются в коллекции.'
              : 'Выберите игру в каталоге и сохраните её на потом.'
          }
        >
          <Link className="button-link" to="/games">
            Посмотреть каталог
          </Link>
        </AsyncState>
      ) : (
        <section aria-label="Игры в коллекции">
          <p className="muted">{gameCount(filtered.length)} · сначала последние изменения</p>
          <div className="library-list">
            {filtered.map((entry) => (
              <article className="library-row" key={entry.id}>
                <Link to={`/games/${entry.gameId}`} tabIndex={-1} aria-hidden="true">
                  <img src={`/covers/${entry.game.coverKey}.svg`} width="96" height="120" alt="" />
                </Link>
                <div className="library-description">
                  <span className={`status-badge ${entry.status}`}>{statuses[entry.status]}</span>
                  <h2>
                    <Link to={`/games/${entry.gameId}`}>{entry.game.title}</Link>
                  </h2>
                  <p className="muted">
                    {platforms[entry.platform]} <span aria-hidden="true">·</span>{' '}
                    {entry.rating === null ? 'Без оценки' : `${entry.rating} / 10`}
                  </p>
                  {entry.notes && <p className="entry-note">{entry.notes}</p>}
                </div>
                <div className="library-actions">
                  <Link className="button-link secondary" to={`/library/${entry.gameId}/edit`}>
                    Изменить<span className="sr-only"> {entry.game.title}</span>
                  </Link>
                  <button
                    className="text-button"
                    onClick={() => {
                      dispatch(clearOperation());
                      setDeleting(entry);
                    }}
                  >
                    Удалить<span className="sr-only"> {entry.game.title}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {deleting && (
        <Dialog title="Удалить игру с полки?" id="delete-title" onClose={closeDelete} busy={busy}>
          <p>
            Запись «{deleting.game.title}», её оценка и заметка будут удалены. Саму игру можно будет
            добавить заново.
          </p>
          {library.operationError && (
            <p role="alert" className="error-message">
              {library.operationError.message}
            </p>
          )}
          <div className="dialog-actions">
            <Button variant="secondary" onClick={closeDelete} disabled={busy} autoFocus>
              Оставить
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void confirmDelete();
              }}
              busy={busy}
            >
              {busy ? 'Удаляем…' : 'Удалить запись'}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
