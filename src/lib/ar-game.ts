import { quranApi } from '@/services/api';
import { JUZ_MAPPING, getSurahNumbersInJuz } from '@/data/juz-mapping';
import { GAME_LEVELS, GAME_LEVEL_MAP } from '@/lib/game';
import type { GameDifficulty } from '@/types';

export type ArGameMode = 'tebak-surah' | 'sambung-ayat';
export type ArTarget =
  | { type: 'level'; difficulty: GameDifficulty }
  | { type: 'juz'; juz: number };

export const AR_GAME_KEY = 'ar-tebak-surah';
export const AR_QUESTIONS_PER_ROUND = 10;
export const AR_MEDIAPIPE_POSE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose';

export type ArSide = 'left' | 'right';

export interface ArQuestion {
  teksArab: string;
  subText: string;
  leftText: string;
  rightText: string;
  isRtlChoices: boolean;
  correctSide: ArSide;
  correctLabel: string;
}

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PoseResults {
  poseLandmarks?: PoseLandmark[];
}

interface MediaPipePoseInstance {
  setOptions: (options: {
    modelComplexity: number;
    smoothLandmarks: boolean;
    minDetectionConfidence: number;
    minTrackingConfidence: number;
  }) => void;
  onResults: (callback: (results: PoseResults) => void) => void;
  send: (input: { image: HTMLVideoElement }) => Promise<void>;
  close?: () => Promise<void> | void;
}

type PoseConstructor = new (config: { locateFile: (file: string) => string }) => MediaPipePoseInstance;

declare global {
  interface Window {
    Pose?: PoseConstructor;
  }
}

let poseScriptPromise: Promise<void> | null = null;

/** Load MediaPipe Pose script once from jsDelivr CDN when AR game opens. */
export function loadMediaPipePoseScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required'));
  }
  if (window.Pose) return Promise.resolve();
  if (poseScriptPromise) return poseScriptPromise;

  poseScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-mediapipe-pose]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        poseScriptPromise = null;
        reject(new Error('Failed to load MediaPipe Pose'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = `${AR_MEDIAPIPE_POSE_CDN}/pose.js`;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.mediapipePose = 'true';
    script.onload = () => {
      if (window.Pose) resolve();
      else {
        poseScriptPromise = null;
        reject(new Error('MediaPipe Pose did not initialize'));
      }
    };
    script.onerror = () => {
      poseScriptPromise = null;
      reject(new Error('Failed to load MediaPipe Pose CDN'));
    };
    document.head.appendChild(script);
  });

  return poseScriptPromise;
}

export async function createMediaPipePose(
  onResults: (results: PoseResults) => void
): Promise<MediaPipePoseInstance> {
  await loadMediaPipePoseScript();
  if (!window.Pose) {
    throw new Error('MediaPipe Pose unavailable');
  }
  const pose = new window.Pose({
    locateFile: (file: string) => `${AR_MEDIAPIPE_POSE_CDN}/${file}`,
  });
  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  pose.onResults(onResults);
  return pose;
}

// High score helpers scoped per mode + target (level or specific juz)
export function getArHighScoreKey(mode: ArGameMode, target: ArTarget): string {
  const suffix = target.type === 'juz' ? `juz-${target.juz}` : target.difficulty;
  return `game-highscore-ar-${mode}-${suffix}`;
}

export function getArHighScore(mode: ArGameMode, target: ArTarget): number {
  try {
    return Number(localStorage.getItem(getArHighScoreKey(mode, target))) || 0;
  } catch {
    return 0;
  }
}

export function getBestArHighScore(mode: ArGameMode): number {
  const levelMax = Math.max(
    ...GAME_LEVELS.map((l) => getArHighScore(mode, { type: 'level', difficulty: l.id })),
    0
  );
  // Also preserve legacy tebak-surah key if present
  const legacyMax =
    mode === 'tebak-surah'
      ? Math.max(
          ...GAME_LEVELS.map((l) => {
            try {
              return Number(localStorage.getItem(`game-highscore-${AR_GAME_KEY}-${l.id}`)) || 0;
            } catch {
              return 0;
            }
          }),
          0
        )
      : 0;
  return Math.max(levelMax, legacyMax);
}

export function saveArHighScore(mode: ArGameMode, target: ArTarget, score: number): void {
  try {
    const key = getArHighScoreKey(mode, target);
    const prev = Number(localStorage.getItem(key)) || 0;
    if (score > prev) {
      localStorage.setItem(key, String(score));
    }
  } catch {
    // ignore storage errors
  }
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function truncateText(text: string, maxLen = 58): string {
  return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text;
}

function getSurahPoolForTarget(target: ArTarget): number[] {
  if (target.type === 'juz') {
    const info = JUZ_MAPPING.find((j) => j.juz === target.juz);
    if (info) return getSurahNumbersInJuz(info);
  }
  const { start, end } =
    target.type === 'level' ? GAME_LEVEL_MAP[target.difficulty].surahRange : { start: 78, end: 114 };
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export async function fetchArQuestion(mode: ArGameMode, target: ArTarget): Promise<ArQuestion> {
  const pool = getSurahPoolForTarget(target);
  const correctSurahId = pool[randomInt(0, pool.length - 1)];

  if (mode === 'sambung-ayat') {
    const detail = await quranApi.getSurahDetail(correctSurahId);
    const ayatList = detail.ayat;
    const ayatIdx = randomInt(0, Math.max(0, ayatList.length - 2));
    const currentAyat = ayatList[ayatIdx];
    const nextAyat = ayatList[ayatIdx + 1] ?? ayatList[ayatIdx];

    // Pick wrong continuation from same surah (or another surah if short)
    let candidates = ayatList.filter((a) => a.teksArab !== nextAyat.teksArab);
    if (candidates.length === 0) {
      const otherId = correctSurahId === 114 ? 113 : correctSurahId + 1;
      const otherDetail = await quranApi.getSurahDetail(otherId);
      candidates = otherDetail.ayat;
    }
    const wrongAyat = candidates[randomInt(0, candidates.length - 1)];

    const isCorrectLeft = Math.random() < 0.5;
    const correctChoice = truncateText(nextAyat.teksArab);
    const wrongChoice = truncateText(wrongAyat.teksArab);

    return {
      teksArab: currentAyat.teksArab,
      subText: `${detail.namaLatin} : ${currentAyat.nomorAyat} — Lanjutan ayat?`,
      leftText: isCorrectLeft ? correctChoice : wrongChoice,
      rightText: isCorrectLeft ? wrongChoice : correctChoice,
      isRtlChoices: true,
      correctSide: isCorrectLeft ? 'left' : 'right',
      correctLabel: correctChoice,
    };
  }

  // mode === 'tebak-surah' (guard single-surah Juz so we never infinite loop)
  let wrongSurahId: number;
  if (pool.length > 1) {
    const others = pool.filter((id) => id !== correctSurahId);
    wrongSurahId = others[randomInt(0, others.length - 1)];
  } else {
    wrongSurahId = randomInt(1, 114);
    while (wrongSurahId === correctSurahId) {
      wrongSurahId = randomInt(1, 114);
    }
  }

  const [correctDetail, wrongDetail] = await Promise.all([
    quranApi.getSurahDetail(correctSurahId),
    quranApi.getSurahDetail(wrongSurahId),
  ]);

  const ayatList = correctDetail.ayat;
  const ayat = ayatList[randomInt(0, ayatList.length - 1)];
  const isCorrectLeft = Math.random() < 0.5;

  return {
    teksArab: ayat.teksArab,
    subText: 'Tebak Surat Apa Ini?',
    leftText: isCorrectLeft ? correctDetail.namaLatin : wrongDetail.namaLatin,
    rightText: isCorrectLeft ? wrongDetail.namaLatin : correctDetail.namaLatin,
    isRtlChoices: false,
    correctSide: isCorrectLeft ? 'left' : 'right',
    correctLabel: correctDetail.namaLatin,
  };
}

/** Check whether a mirrored screen point (px) hits a target rect (px). */
export function isPointInRect(
  x: number,
  y: number,
  rect: { left: number; top: number; right: number; bottom: number }
): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/** Clamp floating ayat card coordinates so it never clips outside viewport. */
export function clampCardPosition(
  screenX: number,
  screenY: number,
  width: number,
  height: number
): { left: number; top: number } {
  const marginX = Math.min(180, width * 0.42);
  const minTop = 96;
  const maxTop = Math.max(minTop, height * 0.58);
  return {
    left: Math.min(Math.max(screenX, marginX), Math.max(marginX, width - marginX)),
    top: Math.min(Math.max(screenY, minTop), maxTop),
  };
}

// Synthesized Web Audio API sound effects (offline-safe, zero external files)
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playCorrectSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 chime
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    gain.gain.setValueAtTime(0.001, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.28);
  });
}

export function playWrongSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.linearRampToValueAtTime(140, now + 0.28);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.35);
}
