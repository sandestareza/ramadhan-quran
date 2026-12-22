import { createRoute } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { GameHubPage } from '@/features/game/GameHubPage';
import { GamePlayPage } from '@/features/game/GamePlayPage';
import { ArGamePage } from '@/features/game/ArGamePage';

export const gameHubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game',
  component: GameHubPage,
});

export const gameArRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game/ar',
  component: ArGamePage,
});

export const gamePlayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game/$mode',
  component: GamePlayPage,
});
