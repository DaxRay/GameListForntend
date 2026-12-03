import {
  isKey,
  platforms,
  statuses,
  type EntryDraft,
  type EntryInput,
  type FieldErrors,
  type Game,
  type LibraryEntry,
} from './types';

export function validateLibraryEntry(
  draft: EntryDraft,
  game: Game,
): { errors: FieldErrors; value?: EntryInput } {
  const errors: FieldErrors = {};
  if (!isKey(draft.platform, platforms) || !game.platforms.includes(draft.platform))
    errors.platform = 'Выберите платформу, доступную для этой игры.';
  if (!isKey(draft.status, statuses)) errors.status = 'Выберите статус прохождения.';
  const rating = draft.rating.trim() === '' ? null : Number(draft.rating);
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 10))
    errors.rating = 'Укажите целое число от 1 до 10 или оставьте поле пустым.';
  if (draft.notes.length > 2000) errors.notes = 'Заметка должна быть не длиннее 2000 символов.';
  if (
    Object.keys(errors).length ||
    !isKey(draft.platform, platforms) ||
    !isKey(draft.status, statuses)
  )
    return { errors };
  return {
    errors,
    value: { platform: draft.platform, status: draft.status, rating, notes: draft.notes.trim() },
  };
}

export function summarizeLibrary(entries: readonly LibraryEntry[]) {
  const result = {
    total: entries.length,
    planned: 0,
    playing: 0,
    completed: 0,
    dropped: 0,
    averageRating: null as number | null,
  };
  let sum = 0;
  let rated = 0;
  for (const entry of entries) {
    result[entry.status]++;
    if (entry.rating !== null) {
      sum += entry.rating;
      rated++;
    }
  }
  if (rated) result.averageRating = sum / rated;
  return result;
}

export function entryToDraft(entry: LibraryEntry | undefined, game: Game): EntryDraft {
  return {
    platform: entry?.platform ?? game.platforms[0],
    status: entry?.status ?? 'planned',
    rating: entry?.rating?.toString() ?? '',
    notes: entry?.notes ?? '',
  };
}
