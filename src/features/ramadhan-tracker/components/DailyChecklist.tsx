import { useState, useEffect, useMemo } from 'react';
import { Check, X, Circle, Moon, Sun, BookOpen, MessageSquare, Sunrise } from 'lucide-react';
import { DailyIbadah } from '@/hooks/useRamadhanTracker';
import { cn } from '@/lib/utils';
import { useRamadhanTracker } from '@/hooks/useRamadhanTracker';
import { RAMADHAN_DURATION_DAYS } from '@/lib/ramadhan';

interface DailyChecklistProps {
  date: string;
  dayIndex: number;
}

export function DailyChecklist({ date, dayIndex }: DailyChecklistProps) {
  const { getDailyLog, updateDailyLog, calculateDailyTarget, logs } = useRamadhanTracker();
  const [data, setData] = useState<DailyIbadah | null>(null);

  useEffect(() => {
    setData(getDailyLog(date));
  }, [date, getDailyLog]);

  // Dynamic catch-up target: based on pages read strictly before the selected day
  const pagesReadBeforeToday = useMemo(() => {
    return Object.entries(logs).reduce((acc, [logDate, log]) => {
      return logDate < date ? acc + log.quran : acc;
    }, 0);
  }, [logs, date]);

  if (!data) return null;

  const remainingDays = Math.max(1, RAMADHAN_DURATION_DAYS - Math.max(0, dayIndex));
  const dailyTarget = calculateDailyTarget(remainingDays, pagesReadBeforeToday);
  const quranProgressPct = dailyTarget <= 0 ? 100 : Math.round((data.quran / dailyTarget) * 100);
  const isTargetMet = data.quran >= dailyTarget;

  const handleTogglePrayer = (key: keyof DailyIbadah['prayers']) => {
    updateDailyLog(date, {
      prayers: { ...data.prayers, [key]: !data.prayers[key] },
    });
    setData(prev => prev ? { ...prev, prayers: { ...prev.prayers, [key]: !prev.prayers[key] } } : null);
  };

  const handleToggleSunnah = (key: keyof DailyIbadah['sunnah']) => {
    updateDailyLog(date, {
      sunnah: { ...data.sunnah, [key]: !data.sunnah[key] },
    });
    setData(prev => prev ? { ...prev, sunnah: { ...prev.sunnah, [key]: !prev.sunnah[key] } } : null);
  };

  const dayNumber = dayIndex + 1;
  const isLastTenNights = dayNumber >= 21 && dayNumber <= 30;
  const isOddNight = isLastTenNights && dayNumber % 2 === 1;

  return (
    <div className="space-y-6">
      {/* 10 Malam Terakhir Banner */}
      {isLastTenNights && (
        <div className={cn(
          'rounded-2xl p-4 border flex items-start gap-3',
          isOddNight
            ? 'bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/40 dark:to-yellow-950/30 border-amber-300 dark:border-amber-700/60'
            : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60'
        )}>
          <span className="text-2xl shrink-0">{isOddNight ? '🌟' : '🌙'}</span>
          <div>
            <p className={cn(
              'text-sm font-bold',
              isOddNight ? 'text-amber-800 dark:text-amber-300' : 'text-indigo-800 dark:text-indigo-300'
            )}>
              {isOddNight ? `Malam Ganjil ke-${dayNumber} — Peluang Lailatul Qadar!` : `10 Malam Terakhir (Hari ke-${dayNumber})`}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 leading-relaxed">
              Perbanyak doa: <em>Allāhumma innaka &lsquo;afuwwun tuhibbul &lsquo;afwa fa&rsquo;fu &lsquo;annī</em>.
            </p>
          </div>
        </div>
      )}

      {/* Status Puasa */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <Moon className="w-5 h-5 text-teal-600" />
          Status Puasa
        </h3>
        <div className="flex gap-2">
          {[
            { value: 'yes', label: 'Berpuasa', icon: Check, color: 'bg-teal-100 text-teal-700 border-teal-200' },
            { value: 'no', label: 'Tidak', icon: X, color: 'bg-red-100 text-red-700 border-red-200' },
            { value: 'uzhur', label: 'Uzhur', icon: Circle, color: 'bg-orange-100 text-orange-700 border-orange-200' }
          ].map((option) => (
             <button
              key={option.value}
              onClick={() => {
                updateDailyLog(date, { fasting: option.value as any });
                setData({ ...data, fasting: option.value as any });
              }}
              className={cn(
                "flex-1 py-2 px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-all",
                data.fasting === option.value
                  ? option.color
                  : "bg-gray-50 dark:bg-gray-800 text-gray-500 border-transparent hover:bg-gray-100"
              )}
            >
              <option.icon className="w-4 h-4" />
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sholat Wajib */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <Sunrise className="w-5 h-5 text-teal-600" />
          Sholat Wajib
        </h3>
        <div className="grid grid-cols-5 gap-2">
          {Object.entries(data.prayers).map(([key, value]) => (
            <button
              key={key}
              onClick={() => handleTogglePrayer(key as any)}
              className={cn(
                "flex flex-col items-center justify-center py-3 rounded-xl border transition-all",
                value
                  ? "bg-teal-50 border-teal-200 text-teal-700 dark:bg-teal-900/20 dark:border-teal-800 dark:text-teal-400"
                  : "bg-gray-50 border-transparent text-gray-400 dark:bg-gray-800 dark:text-gray-500"
              )}
            >
              <div className={cn(
                "w-6 h-6 rounded-full border-2 flex items-center justify-center mb-1 transition-colors",
                value ? "border-teal-500 bg-teal-500 text-white" : "border-gray-300"
              )}>
                {value && <Check className="w-4 h-4" />}
              </div>
              <span className="text-xs font-medium capitalize">{key}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Amalan Sunnah */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <Sun className="w-5 h-5 text-orange-500" />
          Amalan Sunnah
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(data.sunnah).map(([key, value]) => (
            <button
              key={key}
              onClick={() => handleToggleSunnah(key as any)}
              className={cn(
                "flex items-center justify-between p-3 rounded-xl border transition-all text-left",
                value
                  ? "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400"
                  : "bg-gray-50 border-transparent text-gray-500 dark:bg-gray-800 dark:text-gray-400"
              )}
            >
              <span className="text-sm font-medium capitalize">{key}</span>
              <div className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                value ? "border-orange-500 bg-orange-500 text-white" : "border-gray-300"
              )}>
                {value && <Check className="w-3 h-3" />}
              </div>
            </button>
          ))}
          {[
            {
              key: 'sahur',
              label: 'Sahur',
              value: Boolean(data.sahur),
              toggle: () => {
                const next = !data.sahur;
                updateDailyLog(date, { sahur: next });
                setData({ ...data, sahur: next });
              },
            },
            {
              key: 'dzikir',
              label: 'Dzikir',
              value: Boolean(data.dzikirPagiPetang),
              toggle: () => {
                const next = !data.dzikirPagiPetang;
                updateDailyLog(date, { dzikirPagiPetang: next });
                setData({ ...data, dzikirPagiPetang: next });
              },
            },
            {
              key: 'sadaqah',
              label: 'Sedekah',
              value: data.sadaqah,
              toggle: () => {
                const next = !data.sadaqah;
                updateDailyLog(date, { sadaqah: next });
                setData({ ...data, sadaqah: next });
              },
            },
          ].map((extra) => (
            <button
              key={extra.key}
              onClick={extra.toggle}
              className={cn(
                "flex items-center justify-between p-3 rounded-xl border transition-all text-left",
                extra.value
                  ? "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400"
                  : "bg-gray-50 border-transparent text-gray-500 dark:bg-gray-800 dark:text-gray-400"
              )}
            >
              <span className="text-sm font-medium">{extra.label}</span>
              <div className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                extra.value ? "border-orange-500 bg-orange-500 text-white" : "border-gray-300"
              )}>
                {extra.value && <Check className="w-3 h-3" />}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tilawah */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Tilawah Quran
          </h3>
          <div className="text-right">
             <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wide">Target Hari Ini</span>
             <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
               {dailyTarget <= 0 ? 'Target Tercapai!' : `${dailyTarget} Halaman`}
             </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              const newVal = Math.max(0, data.quran - 1);
              updateDailyLog(date, { quran: newVal });
              setData({ ...data, quran: newVal });
            }}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xl font-bold"
          >
            -
          </button>
          <div className="flex-1 text-center">
            <input
              type="number"
              min={0}
              value={data.quran}
              onChange={(e) => {
                const newVal = Math.max(0, Number(e.target.value) || 0);
                updateDailyLog(date, { quran: newVal });
                setData({ ...data, quran: newVal });
              }}
              aria-label="Jumlah halaman tilawah"
              className="w-24 text-center text-3xl font-bold text-gray-900 dark:text-gray-100 bg-transparent border-b-2 border-transparent focus:border-blue-500 focus:outline-none"
            />
            <span className="text-sm text-gray-500 block">Halaman</span>
          </div>
          <button
            onClick={() => {
              updateDailyLog(date, { quran: data.quran + 1 });
              setData({ ...data, quran: data.quran + 1 });
            }}
            className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 flex items-center justify-center text-xl font-bold"
          >
            +
          </button>
        </div>

        {/* Quick Add Tilawah */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          {[
            { label: '+5 hal', add: 5 },
            { label: '+10 hal', add: 10 },
            { label: '+20 (1 Juz)', add: 20 },
          ].map((btn) => (
            <button
              key={btn.add}
              type="button"
              onClick={() => {
                const newVal = data.quran + btn.add;
                updateDailyLog(date, { quran: newVal });
                setData({ ...data, quran: newVal });
              }}
              className="py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors"
            >
              {btn.label}
            </button>
          ))}
        </div>
        
        {/* Progress Indicator */}
        <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800">
           <div className="flex justify-between text-xs mb-1">
             <span className="text-gray-500">Pencapaian</span>
             <span className={cn("font-bold", isTargetMet ? "text-green-500" : "text-gray-600")}>
               {quranProgressPct}%
             </span>
           </div>
           <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
             <div 
               className={cn("h-full rounded-full transition-all", isTargetMet ? "bg-green-500" : "bg-blue-500")}
               style={{ width: `${Math.min(100, quranProgressPct)}%` }}
             />
           </div>
        </div>
      </div>

       {/* Mode Uzhur hint */}
       {data.fasting === 'uzhur' && (
         <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/60 rounded-2xl p-3 text-xs text-orange-800 dark:text-orange-300">
           Mode uzhur aktif: puasa &amp; sholat wajib tidak menurunkan persentase progres hari ini. Tetap semangat jaga tilawah, dzikir &amp; sedekah!
         </div>
       )}

       {/* Catatan */}
       <div className="grid grid-cols-1 gap-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 border border-gray-100 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-2 text-gray-500">
                <MessageSquare className="w-4 h-4" />
                <span className="text-sm font-medium">Catatan / Refleksi</span>
             </div>
             <textarea
                value={data.notes}
                onChange={(e) => {
                    updateDailyLog(date, { notes: e.target.value });
                    setData({ ...data, notes: e.target.value });
                }}
                placeholder="Tulis refleksi hari ini..."
                className="w-full bg-gray-50 dark:text-white dark:bg-gray-800 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none h-24"
             />
        </div>
       </div>

    </div>
  );
}
