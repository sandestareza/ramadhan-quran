import { JUZ_MAPPING } from '@/data/juz-mapping';
import type { GameDifficulty, GameMode } from '@/types';

export interface GameLevelConfig {
  id: GameDifficulty;
  label: string;
  emoji: string;
  juzLabel: string;
  description: string;
  surahRange: { start: number; end: number };
  badgeClass: string;
  cardClass: string;
}

const getJuzStartSurah = (juz: number) =>
  JUZ_MAPPING.find((j) => j.juz === juz)?.start.surah ?? 1;

export const GAME_LEVELS: GameLevelConfig[] = [
  {
    id: 'mudah',
    label: 'Mudah',
    emoji: '🌱',
    juzLabel: 'Juz 30',
    description: 'Surah pendek (An-Naba – An-Nas)',
    surahRange: { start: getJuzStartSurah(30), end: 114 }, // 78–114
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    cardClass: 'from-emerald-400 to-teal-500 dark:from-emerald-600 dark:to-teal-700',
  },
  {
    id: 'sedang',
    label: 'Sedang',
    emoji: '🔥',
    juzLabel: 'Juz 26–30',
    description: 'Surah menengah & pendek (Al-Ahqaf – An-Nas)',
    surahRange: { start: getJuzStartSurah(26), end: 114 }, // 46–114
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    cardClass: 'from-amber-400 to-orange-500 dark:from-amber-600 dark:to-orange-700',
  },
  {
    id: 'sulit',
    label: 'Sulit',
    emoji: '🏆',
    juzLabel: 'Semua 30 Juz',
    description: "Seluruh Al-Qur'an (Al-Fatihah – An-Nas)",
    surahRange: { start: getJuzStartSurah(1), end: 114 }, // 1–114
    badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    cardClass: 'from-rose-500 to-purple-600 dark:from-rose-700 dark:to-purple-800',
  },
];

export const GAME_LEVEL_MAP: Record<GameDifficulty, GameLevelConfig> = {
  mudah: GAME_LEVELS[0],
  sedang: GAME_LEVELS[1],
  sulit: GAME_LEVELS[2],
};

export function getGameHighScoreKey(mode: GameMode, difficulty: GameDifficulty): string {
  return `game-highscore-${mode}-${difficulty}`;
}

export function getGameHighScore(mode: GameMode, difficulty: GameDifficulty): number {
  try {
    return Number(localStorage.getItem(getGameHighScoreKey(mode, difficulty))) || 0;
  } catch {
    return 0;
  }
}

export function getBestGameHighScore(mode: GameMode): number {
  return Math.max(...GAME_LEVELS.map((l) => getGameHighScore(mode, l.id)), 0);
}

export function saveGameHighScore(mode: GameMode, difficulty: GameDifficulty, score: number): void {
  try {
    const key = getGameHighScoreKey(mode, difficulty);
    const prev = Number(localStorage.getItem(key)) || 0;
    if (score > prev) {
      localStorage.setItem(key, String(score));
    }
  } catch {
    // ignore storage errors
  }
}
