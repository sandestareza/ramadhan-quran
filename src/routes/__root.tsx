import { createRootRoute, Outlet, useLocation } from '@tanstack/react-router';
import { useEffect } from 'react';
import { BottomNav } from '@/components/BottomNav';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { usePrayerNotification } from '@/hooks/usePrayerNotification';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Ramadhan Quran — Al-Qur\'an Digital, Tracker 2027 & Game AR',
  '/surah': 'Daftar 114 Surah — Ramadhan Quran',
  '/juz': 'Daftar 30 Juz — Ramadhan Quran',
  '/cari-ayat': 'Cari Ayat & Terjemahan — Ramadhan Quran',
  '/ramadhan-tracker': 'Ramadhan Tracker 2027 — Ramadhan Quran',
  '/doa': 'Doa Harian & Niat Ramadhan — Ramadhan Quran',
  '/zakat': 'Kalkulator Zakat Fitrah & Mal — Ramadhan Quran',
  '/jadwal-sholat': 'Jadwal Sholat — Ramadhan Quran',
  '/kiblat': 'Arah Kiblat — Ramadhan Quran',
  '/hafalan': 'Tracker Hafalan — Ramadhan Quran',
  '/dzikir': 'Tasbih & Dzikir — Ramadhan Quran',
  '/game': 'Game Belajar & AR Al-Qur\'an — Ramadhan Quran',
  '/game/ar': 'Game AR Al-Qur\'an — Ramadhan Quran',
  '/bookmark': 'Bookmark Ayat — Ramadhan Quran',
  '/settings': 'Pengaturan — Ramadhan Quran',
};

function useRouteSeoTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const exact = ROUTE_TITLES[pathname];
    if (exact) {
      document.title = exact;
      return;
    }
    if (pathname.startsWith('/surah/')) document.title = 'Baca Surah — Ramadhan Quran';
    else if (pathname.startsWith('/juz/')) document.title = 'Baca Juz — Ramadhan Quran';
    else if (pathname.startsWith('/hafalan/')) document.title = 'Sesi Hafalan — Ramadhan Quran';
    else if (pathname.startsWith('/game/')) document.title = 'Main Game Al-Qur\'an — Ramadhan Quran';
    else document.title = ROUTE_TITLES['/'];
  }, [pathname]);
}

function useInitSettings() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem('ramadhan-quran-settings');
      if (raw) {
        const settings = JSON.parse(raw);
        if (settings.darkMode) {
          document.documentElement.classList.add('dark');
        }
      }
    } catch { /* ignore */ }
  }, []);
}

function RootLayout() {
  useInitSettings();
  useRouteSeoTitle();
  // Start prayer notification watcher (runs in background)
  usePrayerNotification();

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-gray-950 transition-colors">
      <div className="max-w-lg mx-auto relative">
        <Outlet />
        <UpdatePrompt />
        <BottomNav />
      </div>
    </div>
  );
}

export const rootRoute = createRootRoute({
  component: RootLayout,
});
