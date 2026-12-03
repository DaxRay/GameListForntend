import { Link } from 'react-router-dom';
import { formatDuration } from '../domain/catalog';
import { genres, platforms, statuses, type Game, type LibraryEntry } from '../domain/types';
import styles from './GameCard.module.css';

export function GameCard({ game, entry }: { game: Game; entry?: LibraryEntry }) {
  return (
    <article className={styles.card}>
      <Link to={`/games/${game.id}`} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
        <img src={`/covers/${game.coverKey}.svg`} alt="" width="720" height="960" loading="lazy" />
        <span className={styles.duration}>{formatDuration(game.estimatedMinutes)}</span>
        {entry && <span className={styles.saved}>{statuses[entry.status]}</span>}
      </Link>
      <div className={styles.info}>
        <p className={styles.genre}>{genres[game.genre]}</p>
        <h3>
          <Link to={`/games/${game.id}`}>{game.title}</Link>
        </h3>
        <p className={styles.platforms}>
          {game.platforms.map((platform) => platforms[platform]).join(' · ')}
        </p>
      </div>
    </article>
  );
}
