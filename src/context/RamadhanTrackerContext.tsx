import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  DEFAULT_RAMADHAN_START_DATE,
  RAMADHAN_TRACKER_STORAGE_KEY,
  isValidDateString,
  loadRamadhanStartDate,
  saveRamadhanStartDate,
} from '@/lib/ramadhan';

export interface DailyIbadah {
  date: string; // YYYY-MM-DD
  fasting: 'pending' | 'yes' | 'no' | 'uzhur';
  prayers: {
    subuh: boolean;
    dzuhur: boolean;
    ashar: boolean;
    maghrib: boolean;
    isya: boolean;
  };
  sunnah: {
    tarawih: boolean;
    witir: boolean;
    dhuha: boolean;
    tahajud: boolean;
    rawatib: boolean;
  };
  quran: number; // Halaman hari ini
  sadaqah: boolean;
  sahur?: boolean;
  dzikirPagiPetang?: boolean;
  notes: string;
}

interface RamadhanState {
  logs: Record<string, DailyIbadah>;
  targetKhatam: number;
  startPage: number; // Halaman mulai (offset)
}

const DEFAULT_IBADAH: DailyIbadah = {
  date: '',
  fasting: 'pending',
  prayers: {
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
  },
  sunnah: {
    tarawih: false,
    witir: false,
    dhuha: false,
    tahajud: false,
    rawatib: false,
  },
  quran: 0,
  sadaqah: false,
  notes: '',
};

const DEFAULT_STATE: RamadhanState = {
  logs: {},
  targetKhatam: 1,
  startPage: 0,
};

interface RamadhanTrackerContextType {
  getDailyLog: (date: string) => DailyIbadah;
  updateDailyLog: (date: string, data: Partial<DailyIbadah>) => void;
  setTargetKhatam: (target: number) => void;
  setStartPage: (page: number) => void;
  getSummary: () => {
    totalFasting: number;
    totalQuranPages: number;
    totalTarawih: number;
    totalQadha: number;
    totalSadaqah: number;
  };
  getDailyProgress: (date: string) => number;
  calculateDailyTarget: (remainingDays: number, currentTotalRead: number) => number;
  exportData: () => string;
  importData: (jsonStr: string) => { ok: boolean; message: string };
  targetKhatam: number;
  startPage: number;
  ramadhanStartDate: string;
  setRamadhanStartDate: (dateStr: string) => void;
  resetRamadhanStartDate: () => void;
  logs: Record<string, DailyIbadah>;
}

export const RamadhanTrackerContext = createContext<RamadhanTrackerContextType | null>(null);

function loadState(): RamadhanState {
  try {
    const raw = localStorage.getItem(RAMADHAN_TRACKER_STORAGE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : DEFAULT_STATE;
  } catch { return DEFAULT_STATE; }
}

function saveState(state: RamadhanState) {
  localStorage.setItem(RAMADHAN_TRACKER_STORAGE_KEY, JSON.stringify(state));
}

export function RamadhanTrackerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RamadhanState>(loadState);
  const [ramadhanStartDate, setRamadhanStartDateState] = useState<string>(loadRamadhanStartDate);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const setRamadhanStartDate = useCallback((dateStr: string) => {
    if (!isValidDateString(dateStr)) return;
    setRamadhanStartDateState(dateStr);
    saveRamadhanStartDate(dateStr);
  }, []);

  const resetRamadhanStartDate = useCallback(() => {
    setRamadhanStartDateState(DEFAULT_RAMADHAN_START_DATE);
    saveRamadhanStartDate(DEFAULT_RAMADHAN_START_DATE);
  }, []);

  const getDailyLog = useCallback((date: string): DailyIbadah => {
    return state.logs[date] || { ...DEFAULT_IBADAH, date };
  }, [state.logs]);

  const updateDailyLog = useCallback((date: string, data: Partial<DailyIbadah>) => {
    setState(prev => {
      const currentConfig = prev.logs[date] || { ...DEFAULT_IBADAH, date };
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [date]: { ...currentConfig, ...data },
        },
      };
    });
  }, []);

  const setTargetKhatam = useCallback((target: number) => {
    setState(prev => ({ ...prev, targetKhatam: target }));
  }, []);

  const setStartPage = useCallback((page: number) => {
    setState(prev => ({ ...prev, startPage: page }));
  }, []);

  const calculateDailyTarget = useCallback((remainingDays: number, currentTotalRead: number) => {
    const TOTAL_PAGES = 604;
    const totalTargetPages = (TOTAL_PAGES * state.targetKhatam) - state.startPage;
    const remainingPages = Math.max(0, totalTargetPages - currentTotalRead);
    
    if (remainingDays <= 0) return remainingPages;
    return Math.ceil(remainingPages / remainingDays);
  }, [state.targetKhatam, state.startPage]);

  const getSummary = useCallback(() => {
    const logs = Object.values(state.logs);
    return {
      totalFasting: logs.filter(l => l.fasting === 'yes').length,
      totalQuranPages: logs.reduce((acc, curr) => acc + curr.quran, 0),
      totalTarawih: logs.filter(l => l.sunnah.tarawih).length,
      totalQadha: logs.filter(l => l.fasting === 'no' || l.fasting === 'uzhur').length,
      totalSadaqah: logs.filter(l => l.sadaqah).length,
    };
  }, [state.logs]);

  const getDailyProgress = useCallback((date: string) => {
    const log = state.logs[date] || DEFAULT_IBADAH;
    const isUzhur = log.fasting === 'uzhur';
    let total = 0;
    let completed = 0;

    // Fasting & obligatory prayers excluded from denominator during uzhur
    if (!isUzhur) {
      total++;
      if (log.fasting === 'yes') completed++;

      Object.values(log.prayers).forEach(p => {
        total++;
        if (p) completed++;
      });
    }

    // Sunnah (5 points)
    Object.values(log.sunnah).forEach(s => {
      total++;
      if (s) completed++;
    });

    // Quran (1 point if > 0)
    total++;
    if (log.quran > 0) completed++;

    // Sadaqah (1 point)
    total++;
    if (log.sadaqah) completed++;

    // Extra amalan (only count when enabled or always count cleanly)
    if (log.sahur) { total++; completed++; }
    if (log.dzikirPagiPetang) { total++; completed++; }

    return total === 0 ? 0 : Math.round((completed / total) * 100);
  }, [state.logs]);

  const exportData = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        ramadhanStartDate,
        state,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }, [ramadhanStartDate, state]);

  const importData = useCallback((jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      const nextState = parsed?.state ?? parsed;
      if (!nextState || typeof nextState !== 'object' || typeof nextState.logs !== 'object') {
        return { ok: false, message: 'Format file backup tidak valid.' };
      }
      setState({
        logs: nextState.logs,
        targetKhatam: Number(nextState.targetKhatam) || 1,
        startPage: Number(nextState.startPage) || 0,
      });
      if (parsed?.ramadhanStartDate && isValidDateString(parsed.ramadhanStartDate)) {
        setRamadhanStartDateState(parsed.ramadhanStartDate);
        saveRamadhanStartDate(parsed.ramadhanStartDate);
      }
      return { ok: true, message: 'Backup berhasil dipulihkan!' };
    } catch {
      return { ok: false, message: 'File JSON rusak atau tidak bisa dibaca.' };
    }
  }, []);

  return (
    <RamadhanTrackerContext.Provider value={{
      getDailyLog,
      updateDailyLog,
      setTargetKhatam,
      setStartPage,
      getSummary,
      getDailyProgress,
      calculateDailyTarget,
      exportData,
      importData,
      targetKhatam: state.targetKhatam,
      startPage: state.startPage,
      ramadhanStartDate,
      setRamadhanStartDate,
      resetRamadhanStartDate,
      logs: state.logs,
    }}>
      {children}
    </RamadhanTrackerContext.Provider>
  );
}
