import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { entryToDraft, validateLibraryEntry } from '../../domain/library';
import {
  platforms,
  statuses,
  type EntryDraft,
  type FieldErrors,
  type Game,
  type LibraryEntry,
} from '../../domain/types';
import { clearOperation, saveEntry } from './librarySlice';
import { Button, Field } from '../../components/ui';

export function EntryForm({ game, entry }: { game: Game; entry?: LibraryEntry }) {
  const [draft, setDraft] = useState(() => entryToDraft(entry, game));
  const [errors, setErrors] = useState<FieldErrors>({});
  const operation = useAppSelector((state) => state.library);
  const busy = operation.operationStatus === 'loading';
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  useEffect(() => {
    dispatch(clearOperation());
  }, [dispatch, game.id]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(entryToDraft(entry, game));
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  function change(key: keyof EntryDraft, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || busy) return;
    const checked = validateLibraryEntry(draft, game);
    setErrors(checked.errors);
    if (!checked.value) {
      const first = Object.keys(checked.errors)[0];
      formRef.current?.querySelector<HTMLElement>(`#entry-${first}`)?.focus();
      return;
    }
    submitting.current = true;
    const result = await dispatch(
      saveEntry({ gameId: game.id, entryId: entry?.id, input: checked.value }),
    );
    submitting.current = false;
    if (saveEntry.fulfilled.match(result))
      navigate('/library', { replace: true, state: { saved: true } });
    else if (result.payload?.fields) setErrors(result.payload.fields);
  }
  return (
    <form ref={formRef} className="entry-form stack" onSubmit={submit} noValidate>
      <div className="form-columns">
        <Field id="entry-status" label="Статус прохождения" error={errors.status}>
          <select
            id="entry-status"
            value={draft.status}
            onChange={(event) => change('status', event.target.value)}
            disabled={busy}
            aria-invalid={!!errors.status}
            aria-describedby={errors.status ? 'entry-status-error' : undefined}
          >
            {Object.entries(statuses).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </Field>
        <Field id="entry-platform" label="На чём играете?" error={errors.platform}>
          <select
            id="entry-platform"
            value={draft.platform}
            onChange={(event) => change('platform', event.target.value)}
            disabled={busy}
            aria-invalid={!!errors.platform}
            aria-describedby={errors.platform ? 'entry-platform-error' : undefined}
          >
            {game.platforms.map((key) => (
              <option key={key} value={key}>
                {platforms[key]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        id="entry-rating"
        label="Ваша оценка"
        hint="Целое число от 1 до 10. Можно оставить без оценки."
        error={errors.rating}
      >
        <input
          id="entry-rating"
          className="rating-input"
          type="number"
          min="1"
          max="10"
          step="1"
          placeholder="—"
          value={draft.rating}
          onChange={(event) => change('rating', event.target.value)}
          disabled={busy}
          aria-invalid={!!errors.rating}
          aria-describedby={`entry-rating-hint${errors.rating ? ' entry-rating-error' : ''}`}
        />
      </Field>
      <Field
        id="entry-notes"
        label="Заметка для себя"
        hint={`${draft.notes.length} / 2000 символов`}
        error={errors.notes}
      >
        <textarea
          id="entry-notes"
          rows={6}
          value={draft.notes}
          onChange={(event) => change('notes', event.target.value)}
          disabled={busy}
          aria-invalid={!!errors.notes}
          aria-describedby={`entry-notes-hint${errors.notes ? ' entry-notes-error' : ''}`}
          placeholder="Почему хочется сыграть? Что запомнилось?"
        />
      </Field>
      {operation.operationError && (
        <p className="error-message" role="alert">
          {operation.operationError.message}
        </p>
      )}
      <div className="form-actions">
        <Button type="submit" busy={busy}>
          {busy ? 'Сохраняем…' : entry ? 'Сохранить изменения' : 'Добавить на полку'}
        </Button>
        <Link
          className="text-button"
          to={entry ? '/library' : `/games/${game.id}`}
          onClick={(event) => {
            if (busy || (dirty && !window.confirm('Отменить изменения в форме?')))
              event.preventDefault();
          }}
        >
          Отмена
        </Link>
      </div>
      <p className="fine-print">
        Запись останется после обновления страницы. Очистка данных браузера удалит коллекцию.
      </p>
    </form>
  );
}
