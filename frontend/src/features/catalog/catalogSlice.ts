import { createSlice } from '@reduxjs/toolkit';
import { createApiThunk } from '../../app/thunk';
import { toApiError } from '../../services/api';
import type { ApiError, CatalogQuery, Game, LoadStatus, Page } from '../../domain/types';

export const fetchGames = createApiThunk(
  'catalog/list',
  async (query: CatalogQuery, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.games.list(query, signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
export const fetchGame = createApiThunk(
  'catalog/detail',
  async (id: string, { extra, signal, rejectWithValue }) => {
    try {
      return await extra.games.get(id, signal);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
interface CatalogState {
  result: Page<Game>;
  status: LoadStatus;
  error: ApiError | null;
  requestId?: string;
  selected: Game | null;
  detailStatus: LoadStatus;
  detailError: ApiError | null;
  detailRequestId?: string;
}
const initialState: CatalogState = {
  result: { items: [], page: 1, pageSize: 12, total: 0 },
  status: 'idle',
  error: null,
  selected: null,
  detailStatus: 'idle',
  detailError: null,
};
const slice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {},
  extraReducers: (builder) =>
    builder
      .addCase(fetchGames.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchGames.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.result = action.payload;
        state.status = 'succeeded';
        state.requestId = undefined;
      })
      .addCase(fetchGames.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = action.meta.aborted ? 'idle' : 'failed';
        state.requestId = undefined;
        if (!action.meta.aborted)
          state.error = action.payload ?? {
            code: 'CATALOG_ERROR',
            message: 'Не удалось загрузить каталог.',
          };
      })
      .addCase(fetchGame.pending, (state, action) => {
        state.detailStatus = 'loading';
        state.detailError = null;
        state.detailRequestId = action.meta.requestId;
        if (state.selected?.id !== action.meta.arg) state.selected = null;
      })
      .addCase(fetchGame.fulfilled, (state, action) => {
        if (state.detailRequestId !== action.meta.requestId) return;
        state.selected = action.payload;
        state.detailStatus = 'succeeded';
        state.detailRequestId = undefined;
      })
      .addCase(fetchGame.rejected, (state, action) => {
        if (state.detailRequestId !== action.meta.requestId) return;
        state.detailStatus = action.meta.aborted ? 'idle' : 'failed';
        state.detailRequestId = undefined;
        if (!action.meta.aborted)
          state.detailError = action.payload ?? {
            code: 'DETAIL_ERROR',
            message: 'Не удалось загрузить игру.',
          };
      }),
});
export default slice.reducer;
