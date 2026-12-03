import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { HashRouter } from 'react-router-dom';
import { createAppStore } from './app/store';
import { restoreSession } from './features/auth/authSlice';
import { createMockApi } from './services/mockApi';
import { App } from './app/App';
import './styles/global.css';

const dataSource = import.meta.env.VITE_DATA_SOURCE ?? 'mock';
if (dataSource !== 'mock')
  throw new Error('Stage 3 supports VITE_DATA_SOURCE=mock only; HTTP is not implemented yet.');
// Access storage lazily, so a blocked storage API produces a visible recoverable error.
const api = createMockApi({
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
    removeItem: (key) => localStorage.removeItem(key),
  },
});
const store = createAppStore(api);
void store.dispatch(restoreSession());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <HashRouter>
        <App />
      </HashRouter>
    </Provider>
  </StrictMode>,
);
