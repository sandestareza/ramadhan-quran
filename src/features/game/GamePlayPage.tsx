import { useEffect, useRef, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, CheckCircle2, XCircle, Star, Trophy, RotateCcw, Home, Zap, Volume2, VolumeX, ArrowRight, Layers, Camera, Smartphone } from 'lucide-react';
import { useGameEngine } from '@/hooks/useGameEngine';
import { GAME_LEVELS, GAME_LEVEL_MAP, getGameHighScore, saveGameHighScore } from '@/lib/game';
import { getArHighScore, type ArGameMode } from '@/lib/ar-game';
import { JUZ_MAPPING } from '@/data/juz-mapping';
import type { GameDifficulty, GameMode } from '@/types';

const MODE_CONFIG: Record<GameMode, { title: string; emoji: string; color: string }> = {
  'tebak-surah': { title: 'Tebak Surah', emoji: '🎯', color: 'from-amber-400 to-orange-500' },
  'sambung-ayat': { title: 'Sambung Ayat', emoji: '📝', color: 'from-pink-400 to-rose-500' },
  'tebak-arti': { title: 'Tebak Arti', emoji: '🌍', color: 'from-violet-400 to-purple-500' },
};

function ConfettiBurst() {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.3,
    size: Math.random() * 8 + 4,
    color: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#F7DC6F', '#BB8FCE'][i % 6],
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {particles.map(p => (
        <motion.div
          key={p.id}
          initial={{ y: '100vh', x: `${p.x}vw`, opacity: 1, scale: 1 }}
          animate={{ y: '-20vh', opacity: 0, scale: 0, rotate: 720 }}
          transition={{ duration: 1.5, delay: p.delay, ease: 'easeOut' }}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}

function StarRating({ score, total }: { score: number; total: number }) {
  const pct = score / (total * 10);
  const stars = pct >= 0.9 ? 3 : pct >= 0.6 ? 2 : pct >= 0.3 ? 1 : 0;
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3].map(i => (
        <motion.div
          key={i}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.3 + i * 0.2, type: 'spring', stiffness: 300 }}
        >
          <Star
            className={`w-10 h-10 ${i <= stars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function GamePlayPage() {
  const navigate = useNavigate();
  const { mode } = useParams({ from: '/game/$mode' });
  const gameMode = (mode in MODE_CONFIG ? mode : 'tebak-surah') as GameMode;
  const supportsAr = gameMode === 'tebak-surah' || gameMode === 'sambung-ayat';
  const { state, loading, error, startGame, submitAnswer, nextQuestion, resetGame } = useGameEngine();
  const [selectedLevel, setSelectedLevel] = useState<GameDifficulty | null>(null);
  const [selectedJuz, setSelectedJuz] = useState<number | null>(null);
  const [juzPickerValue, setJuzPickerValue] = useState<number>(30);
  const [playStyle, setPlayStyle] = useState<'biasa' | 'ar'>('biasa');

  const config = MODE_CONFIG[gameMode];

  const handleSelectLevel = useCallback((level: GameDifficulty) => {
    if (supportsAr && playStyle === 'ar') {
      navigate({
        to: '/game/ar',
        search: { mode: gameMode as ArGameMode, level, juz: undefined },
      });
      return;
    }
    setSelectedJuz(null);
    setSelectedLevel(level);
    startGame(gameMode, level, null);
  }, [gameMode, navigate, playStyle, startGame, supportsAr]);

  const handleStartJuz = useCallback((juz: number) => {
    if (supportsAr && playStyle === 'ar') {
      navigate({
        to: '/game/ar',
        search: { mode: gameMode as ArGameMode, level: undefined, juz },
      });
      return;
    }
    setSelectedJuz(juz);
    setSelectedLevel('sulit');
    startGame(gameMode, 'sulit', juz);
  }, [gameMode, navigate, playStyle, startGame, supportsAr]);

  const handleChangeLevel = useCallback(() => {
    resetGame();
    setSelectedLevel(null);
    setSelectedJuz(null);
  }, [resetGame]);

  // Audio management
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  }, []);

  const playAudio = useCallback((url?: string) => {
    if (!url) return;
    stopAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => setIsPlaying(false);
    audio.onpause = () => setIsPlaying(false);
    audio.onerror = () => setIsPlaying(false);
    audio.play().catch(() => setIsPlaying(false));
  }, [stopAudio]);

  // Auto-play audio when new question appears
  useEffect(() => {
    if (selectedLevel && state.status === 'playing' && state.questions.length > 0) {
      const q = state.questions[state.currentIndex];
      if (q.audioUrl) {
        // Small delay so the slide animation finishes first
        const timer = setTimeout(() => playAudio(q.audioUrl), 400);
        return () => clearTimeout(timer);
      }
    }
  }, [selectedLevel, state.currentIndex, state.status, state.questions, playAudio]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  // Save high score when game finishes
  useEffect(() => {
    if (state.status === 'finished' && !selectedJuz) {
      saveGameHighScore(state.mode, state.difficulty, state.score);
    }
  }, [state.status, state.score, state.mode, state.difficulty, selectedJuz]);

  // Level selector screen
  if (!selectedLevel) {
    return (
      <div className="min-h-screen pb-safe">
        <div className={`relative overflow-hidden bg-gradient-to-br ${config.color} rounded-b-[2rem] px-6 pt-8 pb-10`}>
          <div className="absolute top-4 right-5 text-6xl opacity-15 pointer-events-none select-none">{config.emoji}</div>

          <button
            onClick={() => navigate({ to: '/game' })}
            className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white mb-5 active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">Pilih Mode &amp; Level</p>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <span>{config.emoji}</span>
              <span>{config.title}</span>
            </h1>
            <p className="text-white/85 text-sm mt-1">
              {supportsAr && playStyle === 'ar'
                ? 'Mode AR aktif: pakai kamera depan & lambaikan tangan!'
                : 'Tentukan cakupan surah atau pilih Juz spesifik.'}
            </p>
          </motion.div>
        </div>

        <div className="px-5 -mt-5 space-y-5 pb-24 relative z-10">
          {/* Rich Card Picker: Mode Biasa vs Mode AR */}
          {supportsAr && (
            <div className="bg-white dark:bg-gray-900 rounded-3xl p-2 shadow-lg border border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setPlayStyle('biasa')}
                className={`relative rounded-2xl p-3.5 text-left transition-all border-2 ${
                  playStyle === 'biasa'
                    ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-500 shadow-sm'
                    : 'bg-gray-50/70 dark:bg-gray-800/40 border-transparent hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      playStyle === 'biasa'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'bg-gray-200/80 dark:bg-gray-700 text-gray-500 dark:text-gray-300'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                  </div>
                  {playStyle === 'biasa' && (
                    <CheckCircle2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  )}
                </div>
                <p
                  className={`text-sm font-bold leading-tight ${
                    playStyle === 'biasa'
                      ? 'text-primary-900 dark:text-primary-100'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Mode Biasa
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                  Sentuh pilihan &amp; audio ayat
                </p>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setPlayStyle('ar')}
                className={`relative rounded-2xl p-3.5 text-left transition-all border-2 ${
                  playStyle === 'ar'
                    ? 'bg-gradient-to-br from-cyan-50 to-emerald-50 dark:from-cyan-950/50 dark:to-emerald-950/40 border-cyan-500 shadow-sm'
                    : 'bg-gray-50/70 dark:bg-gray-800/40 border-transparent hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      playStyle === 'ar'
                        ? 'bg-gradient-to-br from-cyan-500 to-emerald-600 text-white shadow-sm'
                        : 'bg-gray-200/80 dark:bg-gray-700 text-gray-500 dark:text-gray-300'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                  </div>
                  {playStyle === 'ar' && (
                    <CheckCircle2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  )}
                </div>
                <p
                  className={`text-sm font-bold leading-tight ${
                    playStyle === 'ar'
                      ? 'text-cyan-900 dark:text-cyan-100'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Mode AR
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                  Kamera &amp; gerakan tangan
                </p>
              </motion.button>
            </div>
          )}

          {/* Section label: Level */}
          <div className="flex items-center gap-3 px-1 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Pilih Level Cepat
            </span>
            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
          </div>

          <div className="space-y-3">
          {GAME_LEVELS.map((level, idx) => {
            const highScore =
              supportsAr && playStyle === 'ar'
                ? getArHighScore(gameMode as ArGameMode, { type: 'level', difficulty: level.id })
                : getGameHighScore(gameMode, level.id);
            const surahCount = level.surahRange.end - level.surahRange.start + 1;
            return (
              <motion.button
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleSelectLevel(level.id)}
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
          </div>

          {/* Section label: Juz Spesifik */}
          <div className="flex items-center gap-3 px-1 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Atau Fokus 1 Juz
            </span>
            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
          </div>

          {/* Pilih Juz Spesifik - Polished Grid Picker */}
          {(() => {
            const activeJuzInfo = JUZ_MAPPING.find((j) => j.juz === juzPickerValue) ?? JUZ_MAPPING[29];
            const isAr = supportsAr && playStyle === 'ar';
            return (
              <div className="bg-white dark:bg-gray-900 rounded-3xl p-5 border border-gray-100 dark:border-gray-800 shadow-lg space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 ${
                        isAr
                          ? 'bg-gradient-to-br from-cyan-500 to-emerald-600'
                          : `bg-gradient-to-br ${config.color}`
                      }`}
                    >
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm">
                        Pilih Juz Spesifik
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Juz {activeJuzInfo.juz} • Surah {activeJuzInfo.start.surah}–{activeJuzInfo.end.surah}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${
                      isAr
                        ? 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {isAr ? 'Kamera AR' : '1–30'}
                  </span>
                </div>

                {/* 5x6 Compact Juz Chip Grid */}
                <div className="grid grid-cols-6 gap-1.5">
                  {JUZ_MAPPING.map((j) => {
                    const selected = j.juz === juzPickerValue;
                    return (
                      <motion.button
                        key={j.juz}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setJuzPickerValue(j.juz)}
                        aria-label={`Pilih Juz ${j.juz}`}
                        className={`h-10 rounded-xl text-xs font-bold transition-all ${
                          selected
                            ? isAr
                              ? 'bg-gradient-to-br from-cyan-500 to-emerald-600 text-white shadow-md scale-[1.04]'
                              : `bg-gradient-to-br ${config.color} text-white shadow-md scale-[1.04]`
                            : 'bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-100 dark:border-gray-700/60'
                        }`}
                      >
                        {j.juz}
                      </motion.button>
                    );
                  })}
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleStartJuz(juzPickerValue)}
                  className={`w-full py-3.5 rounded-2xl text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all ${
                    isAr
                      ? 'bg-gradient-to-r from-cyan-500 to-emerald-600 shadow-cyan-500/25'
                      : `bg-gradient-to-r ${config.color}`
                  }`}
                >
                  {isAr ? <Camera className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  <span>
                    {isAr ? `Mulai AR Juz ${juzPickerValue}` : `Mulai Juz ${juzPickerValue}`}
                  </span>
                </motion.button>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="text-5xl">📡</div>
        <p className="text-lg font-bold text-gray-800 dark:text-gray-100">Oops, gagal memuat soal</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">{error}</p>
        <div className="flex items-center gap-3 mt-2 w-full max-w-xs">
          <button
            onClick={handleChangeLevel}
            className="flex-1 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-sm"
          >
            Pilih Level
          </button>
          <button
            onClick={() => startGame(gameMode, selectedLevel, selectedJuz)}
            className={`flex-1 py-3 rounded-2xl bg-gradient-to-r ${config.color} text-white font-semibold text-sm shadow-lg`}
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const activeLevel = GAME_LEVEL_MAP[selectedLevel];

  if (loading || state.questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5">
        <motion.div
          className="text-6xl"
          animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          {config.emoji}
        </motion.div>
        <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">Menyiapkan soal...</p>
        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${activeLevel.badgeClass}`}>
          {selectedJuz ? `Juz ${selectedJuz}` : `${activeLevel.emoji} ${activeLevel.label} • ${activeLevel.juzLabel}`}
        </span>
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-3 h-3 rounded-full bg-primary-500"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
            />
          ))}
        </div>
      </div>
    );
  }

  // Result Screen
  if (state.status === 'finished') {
    const correctCount = state.answers.filter(a => a === true).length;
    const totalQ = state.questions.length;
    const pct = Math.round((correctCount / totalQ) * 100);

    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <ConfettiBurst />

        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
          className="text-center"
        >
          <div className="text-6xl mb-4">{pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '💪'}</div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            {pct >= 80 ? 'Luar Biasa!' : pct >= 50 ? 'Bagus Sekali!' : 'Terus Belajar!'}
          </h2>

          <StarRating score={state.score} total={totalQ} />

          <div className="mt-3 flex justify-center">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${activeLevel.badgeClass}`}>
              {activeLevel.emoji} {activeLevel.label} • {activeLevel.juzLabel}
            </span>
          </div>

          <div className="mt-5 bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-xl">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{state.score}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Skor</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">{correctCount}/{totalQ}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Benar</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{state.bestStreak}🔥</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Streak</p>
              </div>
            </div>

            {/* Answer summary */}
            <div className="flex items-center justify-center gap-1 mb-4">
              {state.answers.map((a, i) => (
                <div
                  key={i}
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
                    a ? 'bg-green-100 dark:bg-green-900/30 text-green-600' : 'bg-red-100 dark:bg-red-900/30 text-red-600'
                  }`}
                >
                  {a ? '✓' : '✗'}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => { resetGame(); navigate({ to: '/game' }); }}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-sm"
            >
              <Home className="w-4 h-4" />
              Menu
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => startGame(state.mode, state.difficulty, selectedJuz)}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r ${config.color} text-white font-semibold text-sm shadow-lg`}
            >
              <RotateCcw className="w-4 h-4" />
              Main Lagi
            </motion.button>
          </div>
          <button
            onClick={handleChangeLevel}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            <Layers className="w-4 h-4" />
            Ganti Level
          </button>
        </motion.div>
      </div>
    );
  }

  // Playing Screen
  const question = state.questions[state.currentIndex];
  const progress = ((state.currentIndex + 1) / state.questions.length) * 100;
  const isAnswered = state.status === 'answered';
  const isCorrect = isAnswered && state.selectedAnswer === question.correctIndex;

  return (
    <div className="min-h-screen flex flex-col pb-safe">
      {isAnswered && isCorrect && <ConfettiBurst />}

      {/* Top bar */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={handleChangeLevel}
            className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center"
            aria-label="Kembali ke pilih level"
          >
            <ArrowLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>

          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${activeLevel.badgeClass}`}>
            {activeLevel.emoji} {activeLevel.label}
          </span>

          <div className="flex items-center gap-2">
            {state.streak >= 3 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-1 bg-amber-100 dark:bg-amber-900/50 rounded-full px-2.5 py-1"
              >
                <Zap className="w-3 h-3 text-amber-500" />
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">{state.streak}x</span>
              </motion.div>
            )}
            <div className="bg-primary-50 dark:bg-primary-950/50 rounded-full px-3 py-1.5">
              <span className="text-sm font-bold text-primary-700 dark:text-primary-300">{state.score}</span>
              <span className="text-[10px] text-primary-400 ml-1">pts</span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-gray-400">{state.currentIndex + 1}/{state.questions.length}</span>
          <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full bg-gradient-to-r ${config.color}`}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col px-5 mt-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={state.currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex flex-col"
          >
            {/* Question card */}
            <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${config.color} p-6 mb-5`}>
              <div className="absolute top-2 right-3 text-4xl opacity-15">{config.emoji}</div>

              {question.questionSubText && (
                <p className="text-white/70 text-xs font-medium mb-2">{question.questionSubText}</p>
              )}
              <p className="arabic-text text-2xl text-white leading-relaxed text-right" dir="rtl">
                {question.questionText}
              </p>

              {/* Audio play button */}
              {question.audioUrl && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isPlaying) stopAudio();
                    else playAudio(question.audioUrl);
                  }}
                  className={`mt-3 flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                    isPlaying
                      ? 'bg-white/30 ring-2 ring-white/50'
                      : 'bg-white/15 hover:bg-white/25'
                  }`}
                >
                  {isPlaying ? (
                    <VolumeX className="w-4 h-4 text-white" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-white" />
                  )}
                  <span className="text-white text-xs font-semibold">
                    {isPlaying ? 'Berhenti' : 'Dengarkan Ayat 🔊'}
                  </span>
                  {isPlaying && (
                    <span className="flex gap-0.5 ml-1">
                      {[0, 1, 2].map(i => (
                        <motion.span
                          key={i}
                          className="w-1 bg-white rounded-full"
                          animate={{ height: [4, 12, 4] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                        />
                      ))}
                    </span>
                  )}
                </motion.button>
              )}
            </div>

            {/* Answer choices */}
            <div className="space-y-3 mb-4">
              {question.choices.map((choice, idx) => {
                const isSelected = state.selectedAnswer === idx;
                const isCorrectChoice = idx === question.correctIndex;

                let bgClass = 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800';
                let textClass = 'text-gray-800 dark:text-gray-200';

                if (isAnswered) {
                  if (isCorrectChoice) {
                    bgClass = 'bg-green-50 dark:bg-green-950/30 border-green-300 dark:border-green-700 ring-2 ring-green-200 dark:ring-green-800';
                    textClass = 'text-green-800 dark:text-green-300';
                  } else if (isSelected && !isCorrectChoice) {
                    bgClass = 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700 ring-2 ring-red-200 dark:ring-red-800';
                    textClass = 'text-red-800 dark:text-red-300';
                  } else {
                    bgClass = 'bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800 opacity-50';
                  }
                }

                return (
                  <motion.button
                    key={idx}
                    whileTap={!isAnswered ? { scale: 0.97 } : undefined}
                    onClick={() => !isAnswered && submitAnswer(idx)}
                    disabled={isAnswered}
                    className={`w-full text-left rounded-2xl border p-4 transition-all flex items-center gap-3 ${bgClass}`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                      isAnswered && isCorrectChoice
                        ? 'bg-green-100 dark:bg-green-900/50 text-green-600'
                        : isAnswered && isSelected && !isCorrectChoice
                          ? 'bg-red-100 dark:bg-red-900/50 text-red-600'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                    }`}>
                      {isAnswered && isCorrectChoice ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isAnswered && isSelected && !isCorrectChoice ? (
                        <XCircle className="w-5 h-5" />
                      ) : (
                        String.fromCharCode(65 + idx)
                      )}
                    </div>
                    <span className={`text-sm font-medium leading-snug ${textClass} ${state.mode === 'sambung-ayat' ? 'arabic-text text-base text-right flex-1' : ''}`} dir={state.mode === 'sambung-ayat' ? 'rtl' : 'ltr'}>
                      {choice}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Feedback + Next */}
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-auto mb-6"
              >
                <div className={`rounded-2xl p-4 mb-3 text-center ${
                  isCorrect
                    ? 'bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800'
                }`}>
                  <p className="text-2xl mb-1">{isCorrect ? '🎉' : '😢'}</p>
                  <p className={`font-bold ${isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                    {isCorrect ? 'Benar! Masya Allah!' : 'Salah, coba lagi nanti!'}
                  </p>
                  {!isCorrect && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Jawaban: <span className="font-semibold">{question.choices[question.correctIndex]}</span>
                    </p>
                  )}
                  {isCorrect && state.streak >= 3 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-semibold">
                      🔥 Streak {state.streak}x — +5 bonus!
                    </p>
                  )}
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={nextQuestion}
                  className={`w-full py-3.5 rounded-2xl bg-gradient-to-r ${config.color} text-white font-semibold text-sm shadow-lg`}
                >
                  {state.currentIndex + 1 >= state.questions.length ? 'Lihat Hasil 🏆' : 'Soal Berikutnya →'}
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
