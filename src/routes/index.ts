import { createRouter } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { homeRoute } from './home';
import { surahListRoute, surahDetailRoute } from './surah';
import { juzRoute, juzDetailRoute } from './juz';
import { bookmarkRoute } from './bookmark';
import { settingsRoute } from './settings';
import { doaRoute } from './doa';
import { jadwalSholatRoute } from './jadwal-sholat';
import { gameHubRoute, gameArRoute, gamePlayRoute } from './game';
import { kiblatRoute } from './kiblat';
import { hafalanRoute } from './hafalan';
import { hafalanSessionRoute } from './hafalan.$surahId';
import { dzikirRoute } from './dzikir';
import { ramadhanTrackerRoute } from './ramadhan-tracker';
import { zakatRoute } from './zakat';
import { cariAyatRoute } from './cari-ayat';

const routeTree = rootRoute.addChildren([
  homeRoute,
  surahListRoute,
  surahDetailRoute,
  juzRoute,
  juzDetailRoute,
  doaRoute,
  jadwalSholatRoute,
  gameHubRoute,
  gameArRoute,
  gamePlayRoute,
  kiblatRoute,
  hafalanRoute,
  hafalanSessionRoute,
  dzikirRoute,
  bookmarkRoute,
  settingsRoute,
  ramadhanTrackerRoute,
  zakatRoute,
  cariAyatRoute,
]);

export const router = createRouter({ routeTree });

// Type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
