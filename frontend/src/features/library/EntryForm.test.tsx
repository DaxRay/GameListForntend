import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createAppStore } from '../../app/store';
import { createMockApi } from '../../services/mockApi';
import { games } from '../../data/games';
import { login } from '../auth/authSlice';
import { EntryForm } from './EntryForm';

async function renderForm(fail = false, delayMs = 0) {
  const api = createMockApi({
    storage: localStorage,
    delayMs,
    before: (operation) => {
      if (fail && operation === 'library.create') throw new Error('Offline');
    },
  });
  const store = createAppStore(api);
  await store.dispatch(login('Алексей'));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/edit']}>
        <Routes>
          <Route path="/edit" element={<EntryForm game={games[0]} />} />
          <Route path="/library" element={<h1>Коллекция открыта</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store, user: userEvent.setup() };
}
describe('entry form', () => {
  it('associates labels and errors and focuses the invalid field', async () => {
    const { user, store } = await renderForm();
    await user.type(screen.getByLabelText('Ваша оценка'), '11');
    await user.click(screen.getByRole('button', { name: 'Добавить на полку' }));
    expect(screen.getByLabelText('Ваша оценка')).toHaveFocus();
    expect(screen.getByLabelText('Ваша оценка')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('от 1 до 10');
    expect(store.getState().library.items).toHaveLength(0);
  });
  it('preserves typed notes and rating when saving fails', async () => {
    const { user } = await renderForm(true);
    await user.type(screen.getByLabelText('Заметка для себя'), 'Хочу пройти на выходных');
    await user.type(screen.getByLabelText('Ваша оценка'), '8');
    await user.click(screen.getByRole('button', { name: 'Добавить на полку' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось');
    expect(screen.getByLabelText('Заметка для себя')).toHaveValue('Хочу пройти на выходных');
    expect(screen.getByLabelText('Ваша оценка')).toHaveValue(8);
    expect(screen.getByRole('button', { name: 'Добавить на полку' })).toBeEnabled();
  });
  it('submits with Enter and disables repeat submission until fulfilled', async () => {
    const { user, store } = await renderForm(false, 100);
    await user.type(screen.getByLabelText('Ваша оценка'), '9{Enter}');
    expect(screen.getByRole('button', { name: 'Сохраняем…' })).toBeDisabled();
    expect(await screen.findByRole('heading', { name: 'Коллекция открыта' })).toBeInTheDocument();
    expect(store.getState().library.items).toHaveLength(1);
    expect(store.getState().library.items[0].rating).toBe(9);
  });
});
