import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';

const CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

export function UpdatePrompt() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const showPrompt = (worker: ServiceWorker | null) => {
      if (!worker) return;
      waitingWorkerRef.current = worker;
      setNeedRefresh(true);
    };

    const watchRegistration = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting) {
        showPrompt(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            showPrompt(newWorker);
          }
        });
      });
    };

    const onControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    let registration: ServiceWorkerRegistration | undefined;
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      registration = reg;
      watchRegistration(reg);
      if (navigator.onLine) {
        void reg.update().catch(() => {});
      }
    });

    const checkForUpdate = () => {
      if (navigator.onLine && registration) {
        void registration.update().catch(() => {});
      }
    };

    const intervalId = window.setInterval(checkForUpdate, CHECK_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };
    const onManualCheck = () => checkForUpdate();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pwa-check-update', onManualCheck);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pwa-check-update', onManualCheck);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const handleUpdate = () => {
    const waiting = waitingWorkerRef.current;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  return (
    <AnimatePresence>
      {needRefresh && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-20 inset-x-4 z-[70] max-w-md mx-auto"
        >
          <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl p-3.5 shadow-2xl border border-white/10 dark:border-gray-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 dark:text-teal-600 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold leading-tight">Versi baru tersedia</p>
              <p className="text-[11px] opacity-75 leading-snug">
                Perbarui untuk fitur &amp; perbaikan terbaru.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUpdate}
              className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold shrink-0 active:scale-95 transition-all"
            >
              Perbarui
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="Tutup pemberitahuan pembaruan"
              className="p-1 opacity-60 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
