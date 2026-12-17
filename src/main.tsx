import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

async function clearStaleServiceWorkersAndCaches(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
    }
  } catch {
    // Ignore cleanup errors
  }
}

// Recover cleanly once if a stale cached chunk fails to load after a redeploy
window.addEventListener('vite:preloadError', async (event) => {
  event.preventDefault();
  const reloadKey = 'dom_preload_recovery_done';
  if (!sessionStorage.getItem(reloadKey)) {
    sessionStorage.setItem(reloadKey, '1');
    await clearStaleServiceWorkersAndCaches();
    window.location.reload();
  }
});

// In dev/preview, proactively unregister any stale dev service workers that could serve blank/cached modules;
// in production builds, register the PWA service worker cleanly.
if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    clearStaleServiceWorkersAndCaches();
  } else {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          registration.update().catch(() => {});
        }
      },
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
