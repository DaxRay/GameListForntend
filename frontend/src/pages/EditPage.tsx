import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { fetchLibrary, selectEntryForGame } from '../features/library/librarySlice';
import { EntryForm } from '../features/library/EntryForm';
import { AsyncState } from '../components/ui';
import { genres } from '../domain/types';
import { formatDuration } from '../domain/catalog';
import { useGame } from './useGame';

export function EditPage() {
  const { gameId = '' } = useParams();
  const { game, status, error, retry } = useGame(gameId);
  const library = useAppSelector((state) => state.library);
  const entry = useAppSelector((state) => selectEntryForGame(state, gameId));
  const dispatch = useAppDispatch();
  useEffect(() => {
    document.title = `${entry ? 'Редактирование' : 'Новая запись'} — PlayShelf`;
  }, [entry]);
  if (status === 'failed')
    return (
      <AsyncState
        kind="error"
        title="Не удалось открыть игру"
        message={error?.message}
        onRetry={retry}
      />
    );
  if (library.status === 'failed')
    return (
      <AsyncState
        kind="error"
        title="Не удалось проверить коллекцию"
        message={library.error?.message}
        onRetry={() => {
          void dispatch(fetchLibrary());
        }}
      />
    );
  if (!game || status === 'loading' || library.status === 'idle' || library.status === 'loading')
    return <AsyncState kind="loading" title="Подготавливаем запись…" />;
  return (
    <>
      <Link className="back-link" to={`/games/${game.id}`}>
        К странице игры
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ВАША КОЛЛЕКЦИЯ</p>
          <h1>
            {entry ? 'Запишите впечатления' : 'Новая история на полке'}
            <span className="accent">.</span>
          </h1>
        </div>
      </div>
      <div className="edit-grid">
        <aside className="edit-game">
          <img src={`/covers/${game.coverKey}.svg`} width="720" height="960" alt="" />
          <h2>{game.title}</h2>
          <p className="muted">
            {genres[game.genre]} · {formatDuration(game.estimatedMinutes)}
          </p>
        </aside>
        <EntryForm key={entry?.id ?? game.id} game={game} entry={entry} />
      </div>
    </>
  );
}
