import { configureStore } from '@reduxjs/toolkit';
import auth from '../features/auth/authSlice';
import catalog from '../features/catalog/catalogSlice';
import library from '../features/library/librarySlice';
import type { Api } from '../services/api';

export function createAppStore(api: Api) {
  return configureStore({
    reducer: { auth, catalog, library },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({ thunk: { extraArgument: api } }),
  });
}
export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
