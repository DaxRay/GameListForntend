import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { login } from './authSlice';
import { Button, Dialog, Field } from '../../components/ui';

export function AuthDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const dispatch = useAppDispatch();
  const { status, error: apiError } = useAppSelector((state) => state.auth);
  const busy = status === 'loading';
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (name.trim().length < 2 || name.trim().length > 40) {
      setError('Введите имя от 2 до 40 символов.');
      return;
    }
    setError('');
    const result = await dispatch(login(name));
    if (login.fulfilled.match(result)) onClose();
  }
  return (
    <Dialog title="Ваша игровая полка" id="auth-title" onClose={onClose} busy={busy}>
      <p className="muted">
        Это демопрофиль без пароля. Одна общая коллекция сохраняется только в этом браузере. Имя
        можно изменить при следующем входе — коллекция останется прежней.
      </p>
      <form onSubmit={submit} noValidate className="stack">
        <Field id="demo-name" label="Как к вам обращаться?" error={error}>
          <input
            id="demo-name"
            value={name}
            autoComplete="nickname"
            autoFocus
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? 'demo-name-error' : undefined}
            disabled={busy}
            placeholder="Например, Алексей"
          />
        </Field>
        {apiError && (
          <p className="error-message" role="alert">
            {apiError.message}
          </p>
        )}
        <Button busy={busy} type="submit">
          {busy ? 'Открываем…' : 'Открыть демопрофиль'}
        </Button>
        <small className="muted">Здесь нет регистрации и синхронизации между устройствами.</small>
      </form>
    </Dialog>
  );
}
