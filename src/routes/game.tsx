import { createRoute } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { GameHubPage } from '@/features/game/GameHubPage';
import { GamePlayPage } from '@/features/game/GamePlayPage';
import { ArGamePage } from '@/features/game/ArGamePage';
import type { GameDifficulty } from '@/types';
import type { ArGameMode } from '@/lib/ar-game';

export interface GameArSearch {
  mode?: ArGameMode;
  level?: GameDifficulty;
  juz?: number;
}

export const gameHubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game',
  component: GameHubPage,
});

export const gameArRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game/ar',
  validateSearch: (search: Record<string, unknown>): GameArSearch => {
    const mode =
      search.mode === 'sambung-ayat' || search.mode === 'tebak-surah'
        ? search.mode
        : undefined;
    const level =
      search.level === 'mudah' || search.level === 'sedang' || search.level === 'sulit'
        ? search.level
        : undefined;
    const rawJuz = search.juz !== undefined ? Number(search.juz) : NaN;
    const juz = Number.isInteger(rawJuz) && rawJuz >= 1 && rawJuz <= 30 ? rawJuz : undefined;
    return { mode, level, juz };
  },
  component: ArGamePage,
});

export const gamePlayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game/$mode',
  component: GamePlayPage,
});
