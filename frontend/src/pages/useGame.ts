import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { fetchGame } from '../features/catalog/catalogSlice';

export function useGame(gameId: string) {
  const dispatch = useAppDispatch();
  const catalog = useAppSelector((state) => state.catalog);
  useEffect(() => {
    const task = dispatch(fetchGame(gameId));
    return () => task.abort();
  }, [dispatch, gameId]);
  return {
    game: catalog.selected?.id === gameId ? catalog.selected : null,
    status: catalog.detailStatus,
    error: catalog.detailError,
    retry: () => {
      void dispatch(fetchGame(gameId));
    },
  };
}
