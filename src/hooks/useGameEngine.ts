import { useState, useCallback } from 'react';
import { quranApi } from '@/services/api';
import { JUZ_MAPPING, getSurahNumbersInJuz } from '@/data/juz-mapping';
import { GAME_LEVEL_MAP } from '@/lib/game';
import type { GameDifficulty, GameMode, GameQuestion, GameState, Ayat } from '@/types';

const QUESTIONS_PER_ROUND = 10;

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom<T>(arr: T[], count: number): T[] {
  return shuffleArray(arr).slice(0, count);
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

interface SurahData {
  nomor: number;
  namaLatin: string;
  ayat: Ayat[];
}

async function fetchRandomSurahs(
  count: number,
  difficulty: GameDifficulty,
  selectedJuz?: number | null,
  minRequiredForDistractors = 1
): Promise<SurahData[]> {
  let pool: number[];
  if (selectedJuz) {
    const juzInfo = JUZ_MAPPING.find((j) => j.juz === selectedJuz);
    pool = juzInfo ? getSurahNumbersInJuz(juzInfo) : [];
  } else {
    const { start, end } = GAME_LEVEL_MAP[difficulty].surahRange;
    pool = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }

  const chosen = pickRandom(pool, Math.min(count, pool.length));
  const ids = new Set<number>(chosen);

  // Guard: if a specific Juz only has 1-3 surahs, pad distractors from 1..114
  while (ids.size < minRequiredForDistractors) {
    ids.add(randomInt(1, 114));
  }

  const results = await Promise.all(
    Array.from(ids).map(async (id) => {
      const detail = await quranApi.getSurahDetail(id);
      return {
        nomor: detail.nomor,
        namaLatin: detail.namaLatin,
        ayat: detail.ayat,
      };
    })
  );

  return results;
}

// Generate questions for "Tebak Surah" mode
async function generateTebakSurah(difficulty: GameDifficulty, selectedJuz?: number | null): Promise<GameQuestion[]> {
  const surahs = await fetchRandomSurahs(8, difficulty, selectedJuz, 4);
  const questions: GameQuestion[] = [];
  const primaryPool = selectedJuz
    ? surahs.filter((s) => {
        const info = JUZ_MAPPING.find((j) => j.juz === selectedJuz);
        return info ? getSurahNumbersInJuz(info).includes(s.nomor) : true;
      })
    : surahs;
  const sourceSurahs = primaryPool.length > 0 ? primaryPool : surahs;

  for (let i = 0; i < QUESTIONS_PER_ROUND; i++) {
    const correct = sourceSurahs[i % sourceSurahs.length];
    const ayat = correct.ayat[randomInt(0, correct.ayat.length - 1)];

    // Pick 3 wrong answers
    const wrongSurahs = pickRandom(
      surahs.filter(s => s.nomor !== correct.nomor),
      3
    );

    const choices = shuffleArray([
      correct.namaLatin,
      ...wrongSurahs.map(s => s.namaLatin),
    ]);

    questions.push({
      id: i,
      questionText: ayat.teksArab,
      questionSubText: `Ayat ${ayat.nomorAyat}`,
      choices,
      correctIndex: choices.indexOf(correct.namaLatin),
      surahName: correct.namaLatin,
      audioUrl: ayat.audio['05'],
    });
  }

  return questions;
}

// Generate questions for "Sambung Ayat" mode
async function generateSambungAyat(difficulty: GameDifficulty, selectedJuz?: number | null): Promise<GameQuestion[]> {
  const surahs = await fetchRandomSurahs(6, difficulty, selectedJuz, 1);
  const questions: GameQuestion[] = [];

  for (let i = 0; i < QUESTIONS_PER_ROUND; i++) {
    const surah = surahs[i % surahs.length];
    if (surah.ayat.length < 2) continue;

    const ayatIdx = randomInt(0, surah.ayat.length - 2);
    const currentAyat = surah.ayat[ayatIdx];
    const nextAyat = surah.ayat[ayatIdx + 1];

    // Get wrong options from other ayat in same or different surah
    const allOtherAyat = surahs
      .flatMap(s => s.ayat)
      .filter(a => a.teksArab !== nextAyat.teksArab);

    const wrongAyat = pickRandom(allOtherAyat, 3);

    // Truncate for display — show first ~60 chars
    const truncate = (t: string) => t.length > 60 ? t.slice(0, 60) + '...' : t;
    const correctText = truncate(nextAyat.teksArab);

    const choices = shuffleArray([
      { text: correctText, isCorrect: true },
      ...wrongAyat.map(a => ({ text: truncate(a.teksArab), isCorrect: false })),
    ]);

    questions.push({
      id: i,
      questionText: currentAyat.teksArab,
      questionSubText: `${surah.namaLatin} : ${currentAyat.nomorAyat} — Ayat selanjutnya?`,
      choices: choices.map(c => c.text),
      correctIndex: choices.findIndex(c => c.isCorrect),
      surahName: surah.namaLatin,
      audioUrl: currentAyat.audio['05'],
    });
  }

  return questions.slice(0, QUESTIONS_PER_ROUND);
}

// Generate questions for "Tebak Arti" mode
async function generateTebakArti(difficulty: GameDifficulty, selectedJuz?: number | null): Promise<GameQuestion[]> {
  const surahs = await fetchRandomSurahs(6, difficulty, selectedJuz, 1);
  const questions: GameQuestion[] = [];

  const allAyat = surahs.flatMap(s =>
    s.ayat.map(a => ({ ...a, surahName: s.namaLatin }))
  );

  const selected = pickRandom(allAyat, QUESTIONS_PER_ROUND);

  for (let i = 0; i < selected.length; i++) {
    const correct = selected[i];

    const wrongAyat = pickRandom(
      allAyat.filter(a => a.teksArab !== correct.teksArab),
      3
    );

    const truncate = (t: string) => t.length > 80 ? t.slice(0, 80) + '...' : t;

    const choices = shuffleArray([
      truncate(correct.teksIndonesia),
      ...wrongAyat.map(a => truncate(a.teksIndonesia)),
    ]);

    questions.push({
      id: i,
      questionText: correct.teksArab,
      questionSubText: correct.surahName,
      choices,
      correctIndex: choices.indexOf(truncate(correct.teksIndonesia)),
      surahName: correct.surahName,
      audioUrl: correct.audio['05'],
    });
  }

  return questions;
}

const INITIAL_STATE: GameState = {
  mode: 'tebak-surah',
  difficulty: 'mudah',
  questions: [],
  currentIndex: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  answers: [],
  status: 'playing',
  selectedAnswer: null,
};

export function useGameEngine() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startGame = useCallback(async (mode: GameMode, difficulty: GameDifficulty, selectedJuz?: number | null) => {
    setLoading(true);
    setError(null);
    try {
      let questions: GameQuestion[];
      switch (mode) {
        case 'tebak-surah':
          questions = await generateTebakSurah(difficulty, selectedJuz);
          break;
        case 'sambung-ayat':
          questions = await generateSambungAyat(difficulty, selectedJuz);
          break;
        case 'tebak-arti':
          questions = await generateTebakArti(difficulty, selectedJuz);
          break;
      }

      setState({
        mode,
        difficulty,
        questions,
        currentIndex: 0,
        score: 0,
        streak: 0,
        bestStreak: 0,
        answers: new Array(questions.length).fill(null),
        status: 'playing',
        selectedAnswer: null,
      });
    } catch {
      setError('Gagal memuat soal dari server. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  const submitAnswer = useCallback((choiceIndex: number) => {
    setState(prev => {
      if (prev.status !== 'playing') return prev;

      const question = prev.questions[prev.currentIndex];
      const isCorrect = choiceIndex === question.correctIndex;
      const newStreak = isCorrect ? prev.streak + 1 : 0;
      const streakBonus = isCorrect && newStreak >= 3 ? 5 : 0;
      const newScore = prev.score + (isCorrect ? 10 + streakBonus : 0);
      const newAnswers = [...prev.answers];
      newAnswers[prev.currentIndex] = isCorrect;

      return {
        ...prev,
        score: newScore,
        streak: newStreak,
        bestStreak: Math.max(prev.bestStreak, newStreak),
        answers: newAnswers,
        status: 'answered',
        selectedAnswer: choiceIndex,
      };
    });
  }, []);

  const nextQuestion = useCallback(() => {
    setState(prev => {
      const nextIdx = prev.currentIndex + 1;
      if (nextIdx >= prev.questions.length) {
        return { ...prev, status: 'finished' };
      }
      return {
        ...prev,
        currentIndex: nextIdx,
        status: 'playing',
        selectedAnswer: null,
      };
    });
  }, []);

  const resetGame = useCallback(() => {
    setState(INITIAL_STATE);
    setError(null);
  }, []);

  return {
    state,
    loading,
    error,
    startGame,
    submitAnswer,
    nextQuestion,
    resetGame,
  };
}
