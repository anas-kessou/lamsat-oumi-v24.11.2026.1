import { registerSW } from 'virtual:pwa-register';

let initialized = false;
let pendingApplyUpdate: (() => void) | null = null;
const listeners = new Set<(applyUpdate: () => void) => void>();

export function subscribeToPwaUpdate(listener: (applyUpdate: () => void) => void): () => void {
  listeners.add(listener);
  if (pendingApplyUpdate) {
    listener(pendingApplyUpdate);
  }
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Registers the PWA Service Worker safely without breaking active sessions.
 * When a new version finishes waiting, surfaces an update prompt via React.
 */
export function initPwaRegistration(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      const apply = () => {
        void updateSW(true);
      };
      pendingApplyUpdate = apply;
      listeners.forEach((cb) => cb(apply));
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkUpdate = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      };

      window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkUpdate();
        }
      });

      window.setInterval(checkUpdate, 60 * 60 * 1000);
    },
    onRegisterError() {
      // Service worker registration failed silently in unsupported contexts
    },
  });
}
