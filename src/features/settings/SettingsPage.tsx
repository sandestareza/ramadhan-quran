import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun, Eye, Music, Info, ExternalLink, Bell, BellOff, TypeOutline, Download, Trash2, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { usePrayerNotification } from '@/hooks/usePrayerNotification';
import { cn } from '@/lib/utils';
import type { DisplayMode, QariKey, ArabicFont } from '@/types';
import { DISPLAY_MODE_LABELS, QARI_NAMES, ARABIC_FONT_LABELS } from '@/types';
import { quranApi } from '@/services/api';
import {
  JUZ_30_COUNT,
  JUZ_30_RANGE,
  clearOfflineSurahs,
  listOfflineSurahNumbers,
  saveSurahOffline,
} from '@/lib/offline-quran';

export function SettingsPage() {
  const { settings, toggleDarkMode, setDisplayMode, setSelectedQari, setArabicFont } = useSettings();
  const notif = usePrayerNotification();

  // Offline Juz 30 state
  const [offlineCount, setOfflineCount] = useState(0);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [offlineMessage, setOfflineMessage] = useState<string | null>(null);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateCheckStatus(null);
    try {
      if (!('serviceWorker' in navigator)) {
        setUpdateCheckStatus('Browser tidak mendukung pembaruan otomatis.');
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setUpdateCheckStatus('Aplikasi sudah menggunakan versi terbaru.');
        return;
      }
      await reg.update();
      window.dispatchEvent(new Event('pwa-check-update'));
      if (reg.waiting) {
        setUpdateCheckStatus('Versi baru siap! Klik "Perbarui" pada notifikasi di bawah.');
      } else {
        setUpdateCheckStatus('Aplikasi sudah menggunakan versi terbaru.');
      }
    } catch {
      setUpdateCheckStatus('Gagal memeriksa pembaruan. Periksa koneksi internet.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    listOfflineSurahNumbers().then((nums) => {
      const juz30Saved = nums.filter((n) => n >= JUZ_30_RANGE.start && n <= JUZ_30_RANGE.end).length;
      setOfflineCount(juz30Saved);
    });
  }, []);

  const handleDownloadJuz30 = async () => {
    if (downloadingOffline) return;
    setDownloadingOffline(true);
    setDownloadProgress(0);
    setOfflineMessage(null);
    let saved = 0;
    try {
      for (let nomor = JUZ_30_RANGE.start; nomor <= JUZ_30_RANGE.end; nomor++) {
        const detail = await quranApi.getSurahDetail(nomor);
        await saveSurahOffline(detail);
        saved++;
        setDownloadProgress(Math.round((saved / JUZ_30_COUNT) * 100));
        setOfflineCount(saved);
      }
      setOfflineMessage('Juz 30 tersimpan! Bisa dibaca & dimainkan di game tanpa internet.');
    } catch {
      setOfflineMessage(`Sebagian tersimpan (${saved}/${JUZ_30_COUNT}). Periksa koneksi lalu coba lagi.`);
    } finally {
      setDownloadingOffline(false);
    }
  };

  const handleClearOffline = async () => {
    try {
      await clearOfflineSurahs();
      setOfflineCount(0);
      setDownloadProgress(0);
      setOfflineMessage('Cache offline dibersihkan.');
    } catch {
      setOfflineMessage('Gagal menghapus cache offline.');
    }
  };
  
  const displayModes: DisplayMode[] = ['arabic', 'arabic-latin', 'arabic-translation', 'full'];
  const qariKeys: QariKey[] = ['01', '02', '03', '04', '05', '06'];
  const minuteOptions = [0, 5, 10, 15, 30];

  return (
    <div className="pb-safe">
      <div className="px-5 pt-6 pb-4">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1"
        >
          Pengaturan
        </motion.h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Sesuaikan pengalaman membaca</p>
      </div>

      <div className="px-5 space-y-6">
        {/* Dark Mode */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {settings.darkMode ? (
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center">
                  <Moon className="w-5 h-5 text-indigo-500" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center">
                  <Sun className="w-5 h-5 text-amber-500" />
                </div>
              )}
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Mode Gelap</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {settings.darkMode ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={toggleDarkMode}
              className={cn(
                'relative w-14 h-8 rounded-full transition-colors',
                settings.darkMode ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-700'
              )}
            >
              <motion.div
                animate={{ x: settings.darkMode ? 24 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-6 h-6 rounded-full bg-white shadow-md"
              />
            </motion.button>
          </div>
        </motion.div>

        {/* Prayer Notifications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center',
                notif.enabled
                  ? 'bg-green-50 dark:bg-green-950/30'
                  : 'bg-gray-100 dark:bg-gray-800'
              )}>
                {notif.enabled ? (
                  <Bell className="w-5 h-5 text-green-600 dark:text-green-400" />
                ) : (
                  <BellOff className="w-5 h-5 text-gray-400" />
                )}
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Pengingat Sholat</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {notif.enabled ? 'Aktif — notifikasi sebelum adzan' : 'Nonaktif'}
                </p>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={notif.toggleNotifications}
              className={cn(
                'relative w-14 h-8 rounded-full transition-colors',
                notif.enabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-700'
              )}
            >
              <motion.div
                animate={{ x: notif.enabled ? 24 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-6 h-6 rounded-full bg-white shadow-md"
              />
            </motion.button>
          </div>

          {notif.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800"
            >
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Ingatkan sebelum waktu sholat:</p>
              <div className="flex items-center gap-2">
                {minuteOptions.map(min => (
                  <button
                    key={min}
                    onClick={() => notif.setMinutesBefore(min)}
                    className={cn(
                      'flex-1 py-2 rounded-xl text-xs font-medium transition-colors',
                      notif.minutesBefore === min
                        ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 ring-1 ring-green-200 dark:ring-green-800'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                    )}
                  >
                    {min === 0 ? 'Tepat' : `${min} mnt`}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {notif.permissionState === 'denied' && (
            <p className="mt-3 text-xs text-red-500 dark:text-red-400">
              ⚠️ Izin notifikasi ditolak. Aktifkan di pengaturan browser.
            </p>
          )}
        </motion.div>

        {/* Font Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/30 flex items-center justify-center">
              <TypeOutline className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Font Arab</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Pilih jenis tulisan ayat</p>
            </div>
          </div>

          <div className="space-y-1.5">
            {(Object.keys(ARABIC_FONT_LABELS) as ArabicFont[]).map(font => (
              <button
                key={font}
                onClick={() => setArabicFont(font)}
                className={cn(
                  'w-full text-left px-4 py-3 rounded-xl text-sm transition-colors',
                  settings.arabicFont === font
                    ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                {ARABIC_FONT_LABELS[font]}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Display Mode */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/30 flex items-center justify-center">
              <Eye className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Mode Tampilan</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Pilih tampilan ayat</p>
            </div>
          </div>

          <div className="space-y-1.5">
            {displayModes.map(mode => (
              <button
                key={mode}
                onClick={() => setDisplayMode(mode)}
                className={cn(
                  'w-full text-left px-4 py-3 rounded-xl text-sm transition-colors',
                  settings.displayMode === mode
                    ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                {DISPLAY_MODE_LABELS[mode]}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Qari Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
              <Music className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Qari</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Pilih qari favorit</p>
            </div>
          </div>

          <div className="space-y-1.5">
            {qariKeys.map(key => (
              <button
                key={key}
                onClick={() => setSelectedQari(key)}
                className={cn(
                  'w-full text-left px-4 py-3 rounded-xl text-sm transition-colors',
                  settings.selectedQari === key
                    ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                {QARI_NAMES[key]}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Mode Offline Juz 30 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4"
        >
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center',
                offlineCount >= JUZ_30_COUNT
                  ? 'bg-emerald-50 dark:bg-emerald-950/30'
                  : 'bg-cyan-50 dark:bg-cyan-950/30'
              )}>
                {offlineCount >= JUZ_30_COUNT ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Download className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                )}
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Mode Offline Juz 30</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {offlineCount}/{JUZ_30_COUNT} surah tersimpan di perangkat
                </p>
              </div>
            </div>
          </div>

          {downloadingOffline && (
            <div className="mb-3">
              <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-500 rounded-full transition-all duration-200"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1 text-right">{downloadProgress}%</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJuz30}
              disabled={downloadingOffline}
              className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {downloadingOffline ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengunduh...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {offlineCount >= JUZ_30_COUNT ? 'Perbarui Juz 30' : 'Unduh Juz 30 Offline'}
                </>
              )}
            </button>
            {offlineCount > 0 && !downloadingOffline && (
              <button
                type="button"
                onClick={handleClearOffline}
                aria-label="Hapus cache offline"
                className="p-2.5 rounded-xl bg-gray-100 hover:bg-red-50 dark:bg-gray-800 dark:hover:bg-red-950/30 text-gray-500 hover:text-red-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {offlineMessage && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2.5">{offlineMessage}</p>
          )}
        </motion.div>

        {/* About */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <Info className="w-5 h-5 text-gray-500" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Ramadhan Quran</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">v2.0.0 • Ramadhan 1448 H / 2027</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 leading-relaxed">
            Aplikasi Al-Qur&apos;an &amp; pendamping ibadah Ramadhan (Surah, Juz, Cari Ayat, Doa, Zakat, Tracker, Game &amp; Mode AR).
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
            Data disediakan oleh{' '}
            <a href="https://equran.id" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 inline-flex items-center gap-0.5">
              equran.id <ExternalLink className="w-3 h-3" />
            </a>
            {' '}dan{' '}
            <a href="https://alquran.cloud" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 inline-flex items-center gap-0.5">
              alquran.cloud <ExternalLink className="w-3 h-3" />
            </a>
            . Deteksi pose AR didukung{' '}
            <a href="https://developers.google.com/mediapipe" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 inline-flex items-center gap-0.5">
              MediaPipe <ExternalLink className="w-3 h-3" />
            </a>.
          </p>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className="w-full py-2.5 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', checkingUpdate && 'animate-spin')} />
              {checkingUpdate ? 'Memeriksa pembaruan...' : 'Cek Pembaruan Aplikasi'}
            </button>
            {updateCheckStatus && (
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 text-center">
                {updateCheckStatus}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
