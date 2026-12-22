import { createRoute } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { CariAyatPage } from '@/features/surah/CariAyatPage';

export const cariAyatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cari-ayat',
  component: CariAyatPage,
});
