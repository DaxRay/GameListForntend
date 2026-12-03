import { createSlice } from '@reduxjs/toolkit';
import { createApiThunk } from '../../app/thunk';
import { toApiError } from '../../services/api';
import type { ApiError, DemoUser, LoadStatus } from '../../domain/types';

export const restoreSession = createApiThunk(
  'auth/restore',
  async (_, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.auth.restore(signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
export const login = createApiThunk(
  'auth/login',
  async (name: string, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.auth.login(name, signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
export const logout = createApiThunk(
  'auth/logout',
  async (_, { extra, signal, rejectWithValue }) => {
    try {
      await extra.auth.logout(signal);
      return null;
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

interface AuthState {
  user: DemoUser | null;
  status: LoadStatus;
  error: ApiError | null;
  requestId?: string;
}
const initialState: AuthState = { user: null, status: 'idle', error: null };
const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    for (const thunk of [restoreSession, login, logout]) {
      builder.addCase(thunk.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      });
      builder.addCase(thunk.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'succeeded';
        state.user = action.payload;
        state.requestId = undefined;
      });
      builder.addCase(thunk.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = action.meta.aborted ? 'idle' : 'failed';
        state.requestId = undefined;
        if (!action.meta.aborted)
          state.error = action.payload ?? {
            code: 'AUTH_ERROR',
            message: 'Не удалось открыть профиль.',
          };
      });
    }
  },
});
export default slice.reducer;
