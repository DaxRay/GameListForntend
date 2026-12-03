import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { selectEntryForGame } from '../features/library/librarySlice';
import { AsyncState } from '../components/ui';
import { formatDuration } from '../domain/catalog';
import { genres, platforms, statuses } from '../domain/types';
import { useGame } from './useGame';

export function GamePage() {
  const { gameId = '' } = useParams();
  const { game, status, error, retry } = useGame(gameId);
  const entry = useAppSelector((state) => selectEntryForGame(state, gameId));
  useEffect(() => {
    document.title = `${game?.title ?? 'Игра'} — PlayShelf`;
  }, [game?.title]);
  return (
    <>
      <Link className="back-link" to="/games">
        В каталог
      </Link>
      {status === 'failed' ? (
        <AsyncState
          kind="error"
          title="Не удалось открыть игру"
          message={error?.message}
          onRetry={error?.code === 'NOT_FOUND' ? undefined : retry}
        />
      ) : !game || status === 'loading' ? (
        <AsyncState kind="loading" title="Открываем игру…" />
      ) : (
        <article className="detail-grid">
          <div className="detail-cover">
            <img
              src={`/covers/${game.coverKey}.svg`}
              width="720"
              height="960"
              alt={`Иллюстрация игры ${game.title}`}
            />
            <span>Демонстрационная игра</span>
          </div>
          <div className="detail-copy">
            <p className="eyebrow">{genres[game.genre]}</p>
            <h1>{game.title}</h1>
            <p className="detail-description">{game.description}</p>
            <dl className="game-facts">
              <div>
                <dt>Основная история</dt>
                <dd>{formatDuration(game.estimatedMinutes)}</dd>
              </div>
              <div>
                <dt>Платформы</dt>
                <dd>{game.platforms.map((key) => platforms[key]).join(' · ')}</dd>
              </div>
              <div>
                <dt>Жанр</dt>
                <dd>{genres[game.genre]}</dd>
              </div>
            </dl>
            <div className="collection-callout">
              <span className="eyebrow">ВАША КОЛЛЕКЦИЯ</span>
              <h2>{entry ? statuses[entry.status] : 'Место для новой истории'}</h2>
              <p>
                {entry
                  ? 'Измените статус, оставьте оценку или запишите впечатления.'
                  : 'Сохраните игру на потом и отмечайте свой прогресс.'}
              </p>
              <Link className="button-link" to={`/library/${game.id}/edit`}>
                {entry ? 'Изменить запись' : 'Добавить в коллекцию'}
              </Link>
            </div>
            <p className="fine-print">
              Название, сюжет и время прохождения придуманы для учебного проекта. Это не страница
              покупки игры.
            </p>
          </div>
        </article>
      )}
    </>
  );
}
