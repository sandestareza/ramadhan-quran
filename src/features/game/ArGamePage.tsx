import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Home, Layers, RotateCcw, Star, Trophy, XCircle } from 'lucide-react';
import { GAME_LEVELS, GAME_LEVEL_MAP } from '@/lib/game';
import {
  AR_QUESTIONS_PER_ROUND,
  clampCardPosition,
  createMediaPipePose,
  fetchArQuestion,
  getArHighScore,
  isPointInRect,
  playCorrectSound,
  playWrongSound,
  saveArHighScore,
  type ArQuestion,
  type ArSide,
  type PoseResults,
} from '@/lib/ar-game';
import type { GameDifficulty } from '@/types';

type ArPhase = 'select-level' | 'starting-camera' | 'playing' | 'feedback' | 'finished' | 'error';

const ANSWER_COOLDOWN_MS = 1800;
const FEEDBACK_DELAY_MS = 2000;

function StarRating({ score, total }: { score: number; total: number }) {
  const pct = score / (total * 10);
  const stars = pct >= 0.9 ? 3 : pct >= 0.6 ? 2 : pct >= 0.3 ? 1 : 0;
  return (
    <div className="flex items-center justify-center gap-1">
      {[1, 2, 3].map((i) => (
        <motion.div
          key={i}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.25 + i * 0.18, type: 'spring', stiffness: 300 }}
        >
          <Star
            className={`w-10 h-10 ${i <= stars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function ArGamePage() {
  const navigate = useNavigate();

  const [phase, setPhase] = useState<ArPhase>('select-level');
  const [selectedLevel, setSelectedLevel] = useState<GameDifficulty | null>(null);
  const [question, setQuestion] = useState<ArQuestion | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [feedbackSide, setFeedbackSide] = useState<ArSide | null>(null);
  const [feedbackCorrect, setFeedbackCorrect] = useState<boolean | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Menyiapkan kamera...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cardPos, setCardPos] = useState<{ left: number; top: number } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftBtnRef = useRef<HTMLButtonElement | null>(null);
  const rightBtnRef = useRef<HTMLButtonElement | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const poseRef = useRef<Awaited<ReturnType<typeof createMediaPipePose>> | null>(null);
  const processingFrameRef = useRef(false);
  const nextTimerRef = useRef<number | null>(null);
  const lastActionRef = useRef<number>(0);

  // Refs synced with latest state for pose callback
  const phaseRef = useRef<ArPhase>(phase);
  const questionRef = useRef<ArQuestion | null>(question);
  const questionIndexRef = useRef<number>(questionIndex);
  const levelRef = useRef<GameDifficulty | null>(selectedLevel);
  const loadingQuestionRef = useRef<boolean>(loadingQuestion);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { questionRef.current = question; }, [question]);
  useEffect(() => { questionIndexRef.current = questionIndex; }, [questionIndex]);
  useEffect(() => { levelRef.current = selectedLevel; }, [selectedLevel]);
  useEffect(() => { loadingQuestionRef.current = loadingQuestion; }, [loadingQuestion]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (poseRef.current?.close) {
      try {
        void poseRef.current.close();
      } catch {
        // ignore close errors
      }
      poseRef.current = null;
    }
    processingFrameRef.current = false;
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const loadNextQuestion = useCallback(async (level: GameDifficulty) => {
    setLoadingQuestion(true);
    setQuestion(null);
    setFeedbackSide(null);
    setFeedbackCorrect(null);
    setStatusMessage('Mengambil ayat...');
    try {
      const next = await fetchArQuestion(level);
      setQuestion(next);
      setPhase('playing');
      lastActionRef.current = Date.now();
      setStatusMessage('Arahkan tangan ke kotak jawaban!');
    } catch {
      setErrorMessage('Gagal memuat ayat dari server. Periksa koneksi internet lalu coba lagi.');
      stopCamera();
      setPhase('error');
    } finally {
      setLoadingQuestion(false);
    }
  }, [stopCamera]);

  const handleAnswer = useCallback((side: ArSide) => {
    const activeQ = questionRef.current;
    const activeLevel = levelRef.current;
    if (!activeQ || !activeLevel || phaseRef.current !== 'playing' || loadingQuestionRef.current) return;

    const now = Date.now();
    if (now - lastActionRef.current < 400) return;
    lastActionRef.current = now;

    const isCorrect = side === activeQ.correctSide;
    setFeedbackSide(side);
    setFeedbackCorrect(isCorrect);
    setPhase('feedback');
    setAnswers((prev) => [...prev, isCorrect]);

    if (isCorrect) {
      setScore((prev) => prev + 10);
      setStatusMessage('BENAR! Masya Allah ✨');
      playCorrectSound();
    } else {
      setStatusMessage(`Kurang tepat. Jawaban: ${activeQ.correctSurah}`);
      playWrongSound();
    }

    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
    }

    nextTimerRef.current = window.setTimeout(() => {
      const nextIdx = questionIndexRef.current + 1;
      if (nextIdx >= AR_QUESTIONS_PER_ROUND) {
        stopCamera();
        setPhase('finished');
      } else {
        setQuestionIndex(nextIdx);
        void loadNextQuestion(activeLevel);
      }
    }, FEEDBACK_DELAY_MS);
  }, [loadNextQuestion, stopCamera]);

  // Save high score when round finishes
  useEffect(() => {
    if (phase === 'finished' && selectedLevel) {
      saveArHighScore(selectedLevel, score);
    }
  }, [phase, selectedLevel, score]);

  const handlePoseResults = useCallback((results: PoseResults) => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
      canvas.width = Math.max(1, Math.round(rect.width));
      canvas.height = Math.max(1, Math.round(rect.height));
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const landmarks = results.poseLandmarks;
    if (!landmarks) return;

    // 1. Update floating ayat card position above player's head (nose landmark 0)
    const nose = landmarks[0];
    if (nose && (nose.visibility ?? 0) > 0.45) {
      const screenX = (1 - nose.x) * rect.width;
      const screenY = nose.y * rect.height - Math.min(130, rect.height * 0.16);
      setCardPos(clampCardPosition(screenX, screenY, rect.width, rect.height));
    }

    // 2. Draw wrist dots and check hit against Left/Right answer buttons
    const wrists = [landmarks[15], landmarks[16]].filter(
      (w): w is NonNullable<typeof w> => Boolean(w) && (w.visibility ?? 0) > 0.5
    );

    const leftRect = leftBtnRef.current?.getBoundingClientRect();
    const rightRect = rightBtnRef.current?.getBoundingClientRect();
    const canAnswer =
      phaseRef.current === 'playing' &&
      !loadingQuestionRef.current &&
      Boolean(questionRef.current) &&
      Date.now() - lastActionRef.current > ANSWER_COOLDOWN_MS;

    for (const wrist of wrists) {
      const screenX = (1 - wrist.x) * rect.width;
      const screenY = wrist.y * rect.height;

      if (ctx) {
        ctx.beginPath();
        ctx.arc(screenX, screenY, 13, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.85)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'white';
        ctx.stroke();
      }

      if (canAnswer && leftRect && rightRect) {
        const clientX = rect.left + screenX;
        const clientY = rect.top + screenY;
        if (isPointInRect(clientX, clientY, leftRect)) {
          handleAnswer('left');
          break;
        }
        if (isPointInRect(clientX, clientY, rightRect)) {
          handleAnswer('right');
          break;
        }
      }
    }
  }, [handleAnswer]);

  const startSession = useCallback(async (level: GameDifficulty) => {
    stopCamera();
    setSelectedLevel(level);
    setScore(0);
    setAnswers([]);
    setQuestionIndex(0);
    setQuestion(null);
    setCardPos(null);
    setErrorMessage(null);
    setFeedbackSide(null);
    setFeedbackCorrect(null);
    setPhase('starting-camera');
    setStatusMessage('Meminta izin kamera depan...');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Perangkat/browser tidak mendukung akses kamera.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setStatusMessage('Memuat model deteksi pose...');
      const pose = await createMediaPipePose(handlePoseResults);
      poseRef.current = pose;

      const loop = async () => {
        if (!streamRef.current || !poseRef.current || !videoRef.current) return;
        const vid = videoRef.current;
        if (vid.readyState >= 2 && !processingFrameRef.current) {
          processingFrameRef.current = true;
          try {
            await poseRef.current.send({ image: vid });
          } catch {
            // skip transient frame errors
          } finally {
            processingFrameRef.current = false;
          }
        }
        rafRef.current = requestAnimationFrame(() => {
          void loop();
        });
      };

      rafRef.current = requestAnimationFrame(() => {
        void loop();
      });

      await loadNextQuestion(level);
    } catch (err) {
      stopCamera();
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan izin kamera di browser untuk bermain Game AR.'
          : err instanceof Error
            ? err.message
            : 'Tidak dapat memulai kamera atau MediaPipe Pose.';
      setErrorMessage(message);
      setPhase('error');
    }
  }, [handlePoseResults, loadNextQuestion, stopCamera]);

  const handleBackToLevels = useCallback(() => {
    stopCamera();
    setPhase('select-level');
    setSelectedLevel(null);
    setQuestion(null);
    setErrorMessage(null);
  }, [stopCamera]);

  const handleExitToHub = useCallback(() => {
    stopCamera();
    navigate({ to: '/game' });
  }, [navigate, stopCamera]);

  // Level selector view
  if (phase === 'select-level') {
    return (
      <div className="min-h-screen pb-safe">
        <div className="relative overflow-hidden bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-600 dark:from-cyan-700 dark:via-teal-800 dark:to-emerald-900 rounded-b-[2rem] px-6 pt-8 pb-10">
          <div className="absolute top-4 right-5 text-6xl opacity-15 pointer-events-none select-none">📸</div>

          <button
            onClick={handleExitToHub}
            className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white mb-5 active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">Kamera AR • Tebak Surah</p>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Camera className="w-6 h-6" />
              <span>Game AR Tebak Surah</span>
            </h1>
            <p className="text-white/85 text-sm mt-1">
              Lambaikan tangan ke jawaban Kiri/Kanan atau sentuh langsung! ({AR_QUESTIONS_PER_ROUND} soal/ronde)
            </p>
          </motion.div>
        </div>

        <div className="px-5 mt-6 space-y-4 pb-8">
          {GAME_LEVELS.map((level, idx) => {
            const highScore = getArHighScore(level.id);
            const surahCount = level.surahRange.end - level.surahRange.start + 1;
            return (
              <motion.button
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => void startSession(level.id)}
                className="w-full text-left"
              >
                <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${level.cardClass} p-5 shadow-lg`}>
                  <div className="absolute -right-2 -bottom-2 text-6xl opacity-15 pointer-events-none select-none">
                    {level.emoji}
                  </div>
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-3xl shrink-0">
                      {level.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold text-white">{level.label}</h3>
                        <span className="text-[11px] font-semibold bg-white/25 text-white px-2 py-0.5 rounded-full">
                          {level.juzLabel}
                        </span>
                      </div>
                      <p className="text-white/85 text-xs mt-1">{level.description}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-[11px] text-white/90 font-medium bg-black/15 rounded-full px-2.5 py-0.5">
                          {surahCount} Surah
                        </span>
                        {highScore > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-yellow-100 bg-white/20 rounded-full px-2.5 py-0.5">
                            <Trophy className="w-3 h-3 text-yellow-200" />
                            {highScore} pts
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <ArrowRight className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}

          <div className="bg-cyan-50 dark:bg-cyan-950/30 rounded-2xl p-4 border border-cyan-200 dark:border-cyan-800/50">
            <p className="text-sm text-cyan-800 dark:text-cyan-300 font-medium">💡 Tips Bermain AR</p>
            <p className="text-xs text-cyan-700 dark:text-cyan-400 mt-1">
              Pastikan pencahayaan ruangan cukup terang dan posisi wajah + tangan terlihat di kamera depan. Kotak jawaban juga bisa disentuh/diklik langsung.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Error view
  if (phase === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="text-5xl">📷</div>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-100">Kamera AR Tidak Siap</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">{errorMessage}</p>
        <div className="flex items-center gap-3 mt-2 w-full max-w-xs">
          <button
            onClick={handleBackToLevels}
            className="flex-1 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-sm"
          >
            Pilih Level
          </button>
          {selectedLevel && (
            <button
              onClick={() => void startSession(selectedLevel)}
              className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-600 text-white font-semibold text-sm shadow-lg"
            >
              Coba Lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  // Finished view
  if (phase === 'finished' && selectedLevel) {
    const activeLevel = GAME_LEVEL_MAP[selectedLevel];
    const correctCount = answers.filter(Boolean).length;
    const pct = Math.round((correctCount / AR_QUESTIONS_PER_ROUND) * 100);

    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
          <div className="text-6xl mb-4">{pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '💪'}</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            {pct >= 80 ? 'Luar Biasa!' : pct >= 50 ? 'Bagus Sekali!' : 'Terus Belajar!'}
          </h2>
          <StarRating score={score} total={AR_QUESTIONS_PER_ROUND} />

          <div className="mt-3 flex justify-center">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${activeLevel.badgeClass}`}>
              {activeLevel.emoji} {activeLevel.label} • {activeLevel.juzLabel}
            </span>
          </div>

          <div className="mt-5 bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-xl w-full max-w-xs mx-auto">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-3xl font-bold text-teal-600 dark:text-teal-400">{score}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Skor</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {correctCount}/{AR_QUESTIONS_PER_ROUND}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">Benar</p>
              </div>
            </div>
            <div className="flex items-center justify-center gap-1 flex-wrap">
              {answers.map((ok, i) => (
                <div
                  key={i}
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
                    ok
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-600'
                      : 'bg-red-100 dark:bg-red-900/30 text-red-600'
                  }`}
                >
                  {ok ? '✓' : '✗'}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 w-full max-w-xs mx-auto">
            <button
              onClick={handleExitToHub}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-sm"
            >
              <Home className="w-4 h-4" />
              Menu
            </button>
            <button
              onClick={() => void startSession(selectedLevel)}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-600 text-white font-semibold text-sm shadow-lg"
            >
              <RotateCcw className="w-4 h-4" />
              Main Lagi
            </button>
          </div>
          <button
            onClick={handleBackToLevels}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            <Layers className="w-4 h-4" />
            Ganti Level
          </button>
        </motion.div>
      </div>
    );
  }

  // Fullscreen AR Camera Viewport (starting-camera / playing / feedback)
  const activeLevel = selectedLevel ? GAME_LEVEL_MAP[selectedLevel] : null;
  const isFeedback = phase === 'feedback';

  const getButtonStyle = (side: ArSide) => {
    const base = side === 'left'
      ? 'from-sky-500/90 to-blue-600/90 border-sky-200/60'
      : 'from-amber-500/90 to-orange-600/90 border-amber-200/60';
    if (!isFeedback || !question) return `bg-gradient-to-br ${base}`;
    if (side === question.correctSide) {
      return 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-200 ring-4 ring-green-300/60';
    }
    if (side === feedbackSide && side !== question.correctSide) {
      return 'bg-gradient-to-br from-red-500 to-rose-600 border-red-200 ring-4 ring-red-300/60';
    }
    return `bg-gradient-to-br ${base} opacity-50`;
  };

  return (
    <div ref={containerRef} className="fixed inset-0 z-[60] bg-black overflow-hidden select-none">
      {/* Mirrored front camera video */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="w-full h-full object-cover scale-x-[-1]"
      />

      {/* Transparent hand tracking dot canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Top HUD */}
      <div className="absolute top-0 inset-x-0 z-20 p-4 flex items-start justify-between gap-3 bg-gradient-to-b from-black/70 via-black/30 to-transparent">
        <button
          onClick={handleBackToLevels}
          aria-label="Berhenti dan pilih level"
          className="w-10 h-10 rounded-xl bg-black/50 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-95"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center flex-1">
          <div className="inline-flex items-center gap-2 bg-black/50 backdrop-blur-md border border-white/20 rounded-full px-3 py-1">
            {activeLevel && (
              <span className="text-[11px] font-semibold text-white">
                {activeLevel.emoji} {activeLevel.label}
              </span>
            )}
            <span className="text-[11px] text-white/60">•</span>
            <span className="text-[11px] font-semibold text-white">
              {Math.min(questionIndex + 1, AR_QUESTIONS_PER_ROUND)}/{AR_QUESTIONS_PER_ROUND}
            </span>
          </div>
          <p className="text-xs font-medium text-white/95 drop-shadow mt-1">{statusMessage}</p>
        </div>

        <div className="bg-black/50 backdrop-blur-md border border-white/20 rounded-full px-3 py-1.5 text-center shrink-0">
          <span className="text-sm font-bold text-emerald-300">{score}</span>
          <span className="text-[10px] text-white/70 ml-1">pts</span>
        </div>
      </div>

      {/* Floating Arabic Ayat Card */}
      {question && (
        <motion.div
          animate={
            isFeedback && feedbackCorrect === false
              ? { x: [0, -10, 10, -8, 8, 0] }
              : isFeedback && feedbackCorrect === true
                ? { scale: [1, 1.06, 1] }
                : {}
          }
          transition={{ duration: 0.45 }}
          style={
            cardPos
              ? { left: cardPos.left, top: cardPos.top, transform: 'translate(-50%, 0)' }
              : { left: '50%', top: '16%', transform: 'translate(-50%, 0)' }
          }
          className={`absolute z-20 w-[86%] max-w-sm rounded-2xl p-4 shadow-2xl border transition-colors pointer-events-none ${
            isFeedback && feedbackCorrect === true
              ? 'bg-green-100/95 border-green-400'
              : isFeedback && feedbackCorrect === false
                ? 'bg-red-100/95 border-red-400'
                : 'bg-white/95 border-white/80'
          }`}
        >
          <p className="text-[11px] font-semibold text-gray-500 text-center mb-1">
            Tebak Surat Apa Ini?
          </p>
          <p
            className="arabic-text text-xl sm:text-2xl text-gray-900 leading-loose text-center max-h-36 overflow-hidden"
            dir="rtl"
          >
            {question.teksArab}
          </p>
        </motion.div>
      )}

      {/* Starting camera / loading overlay */}
      {(phase === 'starting-camera' || loadingQuestion) && (
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex justify-center px-6 pointer-events-none">
          <div className="bg-black/70 backdrop-blur-md border border-white/20 rounded-2xl px-5 py-3 text-white text-sm font-medium">
            {statusMessage}
          </div>
        </div>
      )}

      {/* Left & Right Answer Buttons (AR wrist hit + touch/click fallback) */}
      {question && (
        <div className="absolute bottom-8 inset-x-4 z-20 grid grid-cols-2 gap-4 max-w-xl mx-auto">
          <button
            ref={leftBtnRef}
            type="button"
            disabled={isFeedback}
            onClick={() => handleAnswer('left')}
            className={`min-h-20 rounded-2xl border-2 px-3 py-4 text-white font-bold shadow-2xl backdrop-blur-md flex flex-col items-center justify-center gap-1 active:scale-95 transition-all ${getButtonStyle('left')}`}
          >
            {isFeedback && question.correctSide === 'left' && <CheckCircle2 className="w-5 h-5" />}
            {isFeedback && feedbackSide === 'left' && question.correctSide !== 'left' && <XCircle className="w-5 h-5" />}
            <span className="text-base sm:text-lg leading-tight text-center">{question.leftSurah}</span>
          </button>

          <button
            ref={rightBtnRef}
            type="button"
            disabled={isFeedback}
            onClick={() => handleAnswer('right')}
            className={`min-h-20 rounded-2xl border-2 px-3 py-4 text-white font-bold shadow-2xl backdrop-blur-md flex flex-col items-center justify-center gap-1 active:scale-95 transition-all ${getButtonStyle('right')}`}
          >
            {isFeedback && question.correctSide === 'right' && <CheckCircle2 className="w-5 h-5" />}
            {isFeedback && feedbackSide === 'right' && question.correctSide !== 'right' && <XCircle className="w-5 h-5" />}
            <span className="text-base sm:text-lg leading-tight text-center">{question.rightSurah}</span>
          </button>
        </div>
      )}
    </div>
  );
}
