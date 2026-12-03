import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from './hooks';
import { logout, restoreSession } from '../features/auth/authSlice';
import { fetchLibrary } from '../features/library/librarySlice';
import { AuthDialog } from '../features/auth/AuthDialog';
import { AsyncState, Button } from '../components/ui';
import { CatalogPage } from '../pages/CatalogPage';
import { GamePage } from '../pages/GamePage';
import { LibraryPage } from '../pages/LibraryPage';
import { EditPage } from '../pages/EditPage';

const AuthPrompt = createContext<() => void>(() => undefined);
export function RequireDemo({ children }: { children: ReactNode }) {
  const { user, status, error } = useAppSelector((state) => state.auth);
  const prompt = useContext(AuthPrompt);
  const dispatch = useAppDispatch();
  if (!user && (status === 'idle' || status === 'loading'))
    return <AsyncState kind="loading" title="Открываем профиль…" />;
  if (!user && error)
    return (
      <AsyncState
        kind="error"
        title="Профиль недоступен"
        message={error.message}
        onRetry={() => {
          void dispatch(restoreSession());
        }}
      />
    );
  if (!user)
    return (
      <AsyncState
        kind="empty"
        title="У каждой игры — своё место"
        message="Откройте демопрофиль, чтобы составить коллекцию, отмечать пройденное и сохранять впечатления."
      >
        <Button onClick={prompt}>Начать коллекцию</Button>
      </AsyncState>
    );
  return children;
}

export function App() {
  const dispatch = useAppDispatch();
  const { user, status, error } = useAppSelector((state) => state.auth);
  const library = useAppSelector((state) => state.library);
  const [authOpen, setAuthOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    if (!user) return;
    const request = dispatch(fetchLibrary());
    return () => request.abort();
  }, [dispatch, user?.id]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [location.pathname]);
  return (
    <AuthPrompt.Provider value={() => setAuthOpen(true)}>
      <a href="#main" className="skip-link">
        Перейти к содержимому
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/games" className="brand" aria-label="PlayShelf — каталог">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            PlayShelf<span className="brand-period">.</span>
          </Link>
          <nav aria-label="Основная навигация">
            <NavLink to="/games">Каталог</NavLink>
            <NavLink to="/library">
              Моя коллекция
              {user && library.status === 'succeeded' && (
                <span className="nav-count">{library.items.length}</span>
              )}
            </NavLink>
          </nav>
          <div className="profile-actions">
            {user ? (
              <>
                <span className="profile-name" title={user.name}>
                  {user.name}
                </span>
                <Button
                  variant="secondary"
                  busy={status === 'loading'}
                  disabled={library.operationStatus === 'loading'}
                  onClick={() => {
                    void dispatch(logout());
                  }}
                >
                  Выйти
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                busy={status === 'loading'}
                onClick={() => setAuthOpen(true)}
              >
                Демопрофиль
              </Button>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="container main">
        {user && error && (
          <p role="alert" className="error-message">
            {error.message}
          </p>
        )}
        <Routes>
          <Route path="/" element={<Navigate to="/games" replace />} />
          <Route path="/games" element={<CatalogPage />} />
          <Route path="/games/:gameId" element={<GamePage />} />
          <Route
            path="/library"
            element={
              <RequireDemo>
                <LibraryPage />
              </RequireDemo>
            }
          />
          <Route
            path="/library/:gameId/edit"
            element={
              <RequireDemo>
                <EditPage />
              </RequireDemo>
            }
          />
          <Route
            path="*"
            element={
              <AsyncState
                kind="empty"
                title="Такой страницы нет"
                message="Проверьте адрес или выберите игру в каталоге."
              >
                <Link className="button-link" to="/games">
                  Открыть каталог
                </Link>
              </AsyncState>
            }
          />
        </Routes>
      </main>
      <footer className="site-footer container">
        <div>
          <Link to="/games" className="footer-brand">
            PlayShelf.
          </Link>
          <p>Меньше выбирать. Больше играть.</p>
        </div>
        <div>
          <span className="demo-tag">Демонстрационная версия</span>
          <p>Игры вымышленные. Коллекция хранится в этом браузере.</p>
          <a href="https://playshelf-alexey-stage-two.noemimiller837811.chatgpt.site/">О проекте</a>
        </div>
      </footer>
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
    </AuthPrompt.Provider>
  );
}
