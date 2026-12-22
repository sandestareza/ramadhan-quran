import { quranApi } from '@/services/api';
import { GAME_LEVELS, GAME_LEVEL_MAP } from '@/lib/game';
import type { GameDifficulty } from '@/types';

export const AR_GAME_KEY = 'ar-tebak-surah';
export const AR_QUESTIONS_PER_ROUND = 10;
export const AR_MEDIAPIPE_POSE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose';

export type ArSide = 'left' | 'right';

export interface ArQuestion {
  teksArab: string;
  nomorAyat: number;
  leftSurah: string;
  rightSurah: string;
  correctSide: ArSide;
  correctSurah: string;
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

// High score helpers scoped per difficulty
export function getArHighScoreKey(difficulty: GameDifficulty): string {
  return `game-highscore-${AR_GAME_KEY}-${difficulty}`;
}

export function getArHighScore(difficulty: GameDifficulty): number {
  try {
    return Number(localStorage.getItem(getArHighScoreKey(difficulty))) || 0;
  } catch {
    return 0;
  }
}

export function getBestArHighScore(): number {
  return Math.max(...GAME_LEVELS.map((l) => getArHighScore(l.id)), 0);
}

export function saveArHighScore(difficulty: GameDifficulty, score: number): void {
  try {
    const key = getArHighScoreKey(difficulty);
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

export async function fetchArQuestion(difficulty: GameDifficulty): Promise<ArQuestion> {
  const { start, end } = GAME_LEVEL_MAP[difficulty].surahRange;
  const correctSurahId = randomInt(start, end);
  let wrongSurahId = randomInt(start, end);
  while (wrongSurahId === correctSurahId) {
    wrongSurahId = randomInt(start, end);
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
    nomorAyat: ayat.nomorAyat,
    leftSurah: isCorrectLeft ? correctDetail.namaLatin : wrongDetail.namaLatin,
    rightSurah: isCorrectLeft ? wrongDetail.namaLatin : correctDetail.namaLatin,
    correctSide: isCorrectLeft ? 'left' : 'right',
    correctSurah: correctDetail.namaLatin,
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
