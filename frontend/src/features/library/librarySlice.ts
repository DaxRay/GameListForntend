import { createSelector, createSlice } from '@reduxjs/toolkit';
import { createApiThunk } from '../../app/thunk';
import type { RootState } from '../../app/store';
import { toApiError } from '../../services/api';
import { summarizeLibrary } from '../../domain/library';
import type { ApiError, EntryInput, LibraryEntry, LoadStatus } from '../../domain/types';
import { logout, restoreSession } from '../auth/authSlice';

export const fetchLibrary = createApiThunk(
  'library/list',
  async (_, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.library.list(signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
export const saveEntry = createApiThunk(
  'library/save',
  async (
    arg: { gameId: string; entryId?: string; input: EntryInput },
    { extra, signal, rejectWithValue },
  ) => {
    try {
      return arg.entryId
        ? await extra.library.update(arg.entryId, arg.input, signal)
        : await extra.library.create(arg.gameId, arg.input, signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
export const deleteEntry = createApiThunk(
  'library/delete',
  async (id: string, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.library.remove(id, signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
interface LibraryState {
  items: LibraryEntry[];
  status: LoadStatus;
  error: ApiError | null;
  requestId?: string;
  operationStatus: LoadStatus;
  operationError: ApiError | null;
  operationId?: string;
}
const initialState: LibraryState = {
  items: [],
  status: 'idle',
  error: null,
  operationStatus: 'idle',
  operationError: null,
};
const slice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    clearOperation(state) {
      state.operationStatus = 'idle';
      state.operationError = null;
      state.operationId = undefined;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout.fulfilled, () => initialState)
      .addCase(restoreSession.fulfilled, (state, action) =>
        action.payload === null ? initialState : state,
      )
      .addCase(fetchLibrary.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchLibrary.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.items = action.payload;
        state.status = 'succeeded';
        state.requestId = undefined;
      })
      .addCase(fetchLibrary.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = action.meta.aborted ? 'idle' : 'failed';
        state.requestId = undefined;
        if (!action.meta.aborted)
          state.error = action.payload ?? {
            code: 'LIBRARY_ERROR',
            message: 'Не удалось загрузить коллекцию.',
          };
      })
      .addCase(saveEntry.fulfilled, (state, action) => {
        if (state.operationId !== action.meta.requestId) return;
        const index = state.items.findIndex((entry) => entry.id === action.payload.id);
        if (index < 0) state.items.push(action.payload);
        else state.items[index] = action.payload;
        state.operationStatus = 'succeeded';
        state.operationId = undefined;
        // A list started before a mutation must not restore an outdated collection.
        state.requestId = undefined;
        state.status = 'succeeded';
        state.error = null;
      })
      .addCase(deleteEntry.fulfilled, (state, action) => {
        if (state.operationId !== action.meta.requestId) return;
        state.items = state.items.filter((entry) => entry.id !== action.payload);
        state.operationStatus = 'succeeded';
        state.operationId = undefined;
        state.requestId = undefined;
        state.status = 'succeeded';
        state.error = null;
      });
    for (const thunk of [saveEntry, deleteEntry]) {
      builder.addCase(thunk.pending, (state, action) => {
        state.operationStatus = 'loading';
        state.operationError = null;
        state.operationId = action.meta.requestId;
      });
      builder.addCase(thunk.rejected, (state, action) => {
        if (state.operationId !== action.meta.requestId) return;
        state.operationStatus = action.meta.aborted ? 'idle' : 'failed';
        state.operationId = undefined;
        if (!action.meta.aborted)
          state.operationError = action.payload ?? {
            code: 'SAVE_ERROR',
            message: 'Изменения не сохранены. Попробуйте снова.',
          };
      });
    }
  },
});
export const { clearOperation } = slice.actions;
export const selectLibraryItems = (state: RootState) => state.library.items;
export const selectLibrarySummary = createSelector([selectLibraryItems], summarizeLibrary);
export const selectEntryForGame = (state: RootState, gameId: string) =>
  state.library.items.find((entry) => entry.gameId === gameId);
export const selectSortedLibrary = createSelector([selectLibraryItems], (items) =>
  [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id)),
);
export default slice.reducer;
