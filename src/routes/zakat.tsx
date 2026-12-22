import { createRoute } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { ZakatPage } from '@/features/zakat/ZakatPage';

export const zakatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/zakat',
  component: ZakatPage,
});
