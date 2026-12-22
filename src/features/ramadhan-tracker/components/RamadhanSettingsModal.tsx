import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings, Calendar, RotateCcw, Download, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useRamadhanTracker } from '@/hooks/useRamadhanTracker';
import {
  DEFAULT_RAMADHAN_START_DATE,
  RAMADHAN_HIJRI_YEAR,
  RAMADHAN_YEAR,
  isValidDateString,
  parseLocalDate,
} from '@/lib/ramadhan';

interface RamadhanSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RamadhanSettingsModal({ isOpen, onClose }: RamadhanSettingsModalProps) {
  const { ramadhanStartDate, setRamadhanStartDate, resetRamadhanStartDate, exportData, importData } = useRamadhanTracker();
  const [localStartDate, setLocalStartDate] = useState(ramadhanStartDate);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLocalStartDate(ramadhanStartDate);
      setBackupMessage(null);
    }
  }, [isOpen, ramadhanStartDate]);

  const handleExport = () => {
    try {
      const json = exportData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ramadhan-tracker-${RAMADHAN_YEAR}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMessage({ ok: true, text: 'File backup JSON berhasil diunduh.' });
    } catch {
      setBackupMessage({ ok: false, text: 'Gagal mengekspor data backup.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importData(text);
      setBackupMessage({ ok: result.ok, text: result.message });
    } catch {
      setBackupMessage({ ok: false, text: 'Gagal membaca file backup.' });
    } finally {
      e.target.value = '';
    }
  };

  const isValid = isValidDateString(localStartDate);
  const isCustom = localStartDate !== DEFAULT_RAMADHAN_START_DATE;

  const formattedPreview = isValid
    ? format(parseLocalDate(localStartDate), 'EEEE, d MMMM yyyy', { locale: id })
    : 'Tanggal tidak valid';

  const handleSave = () => {
    if (!isValid) return;
    setRamadhanStartDate(localStartDate);
    onClose();
  };

  const handleReset = () => {
    setLocalStartDate(DEFAULT_RAMADHAN_START_DATE);
    resetRamadhanStartDate();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-[20%] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-96 bg-white dark:bg-gray-900 rounded-3xl p-6 z-50 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Settings className="w-6 h-6 text-teal-600" />
                Pengaturan Ramadhan
              </h2>
              <button
                onClick={onClose}
                className="p-2 -mr-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tanggal 1 Ramadhan {RAMADHAN_HIJRI_YEAR} H / {RAMADHAN_YEAR}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    value={localStartDate}
                    onChange={(e) => setLocalStartDate(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800 border-none rounded-xl text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <p className="text-xs font-medium text-teal-600 dark:text-teal-400 mt-1.5">
                  {formattedPreview}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Default: 8 Februari 2027 (Muhammadiyah KHGT &amp; Kalender Hijriah Kemenag). Sesuaikan bila hasil Sidang Isbat berbeda.
                </p>
              </div>

              {isCustom && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset ke Default (8 Feb 2027)
                </button>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={!isValid}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold shadow-lg shadow-teal-500/30 transition-all"
              >
                Simpan Pengaturan
              </button>

              {/* Backup & Restore JSON */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Backup &amp; Pulihkan Data {RAMADHAN_YEAR}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="py-2.5 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
                {backupMessage && (
                  <p className={`text-xs ${backupMessage.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                    {backupMessage.text}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
