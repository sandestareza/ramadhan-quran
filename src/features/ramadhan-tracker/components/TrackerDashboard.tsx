import { useRamadhanTracker } from '@/hooks/useRamadhanTracker';
import { motion } from 'framer-motion';
import { Trophy, Book, Moon } from 'lucide-react';

export function TrackerDashboard() {
  const { getSummary, targetKhatam, startPage } = useRamadhanTracker();
  const summary = getSummary();

  const TOTAL_PAGES = 604;
  const totalTargetPages = Math.max(1, TOTAL_PAGES * targetKhatam - startPage);
  const khatamPct = Math.min(100, Math.round((summary.totalQuranPages / totalTargetPages) * 100));
  const remainingPages = Math.max(0, totalTargetPages - summary.totalQuranPages);

  return (
    <div className="mb-6 space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10 shadow-lg"
        >
          <Moon className="w-5 h-5 text-teal-200 mx-auto mb-1 drop-shadow-sm" />
          <p className="text-lg font-bold text-white">{summary.totalFasting}</p>
          <p className="text-[10px] uppercase tracking-wide text-teal-100/70 font-medium">Hari Puasa</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10 shadow-lg"
        >
          <Book className="w-5 h-5 text-blue-200 mx-auto mb-1 drop-shadow-sm" />
          <p className="text-lg font-bold text-white">{summary.totalQuranPages}</p>
          <p className="text-[10px] uppercase tracking-wide text-blue-100/70 font-medium">Halaman</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10 shadow-lg"
        >
          <Trophy className="w-5 h-5 text-purple-200 mx-auto mb-1 drop-shadow-sm" />
          <p className="text-lg font-bold text-white">{summary.totalTarawih}</p>
          <p className="text-[10px] uppercase tracking-wide text-purple-100/70 font-medium">Tarawih</p>
        </motion.div>
      </div>

      {/* Khatam Progress Bar */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 shadow-lg"
      >
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-white">Target Khatam ({targetKhatam}x)</span>
          <span className="font-bold text-yellow-200 tabular-nums">
            {summary.totalQuranPages}/{totalTargetPages} hal ({khatamPct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-black/20 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${khatamPct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`h-full rounded-full ${khatamPct >= 100 ? 'bg-green-400' : 'bg-yellow-300'}`}
          />
        </div>
        <p className="text-[10px] text-teal-100/80 mt-1.5 text-right">
          {remainingPages <= 0
            ? 'Alhamdulillah, target khatam tercapai! 🎉'
            : `${remainingPages} halaman lagi menuju khatam`}
        </p>
      </motion.div>

      {/* Compact Qadha & Sedekah Summary */}
      {(summary.totalQadha > 0 || summary.totalSadaqah > 0) && (
        <div className="flex items-center gap-2 flex-wrap">
          {summary.totalQadha > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-amber-400/20 backdrop-blur-sm border border-amber-200/30 rounded-full px-3 py-1 text-[11px] font-semibold text-amber-100">
              <span>⏳</span>
              <span>Hutang Qadha: {summary.totalQadha} hari</span>
            </div>
          )}
          {summary.totalSadaqah > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-emerald-400/20 backdrop-blur-sm border border-emerald-200/30 rounded-full px-3 py-1 text-[11px] font-semibold text-emerald-100">
              <span>💚</span>
              <span>Sedekah: {summary.totalSadaqah} hari</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
