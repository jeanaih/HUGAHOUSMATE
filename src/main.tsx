import './index.css';
import { Analytics } from '@vercel/analytics/react';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

const QaAdminPanel = lazy(() => import('./components/QaAdminPanel.tsx'));
const isQaAdminRoute =
  typeof window !== 'undefined' &&
  (window.location.pathname === '/qa-admin' || window.location.pathname === '/qa-admin/');

function showBootError(message: string): void {
  const rootEl = document.getElementById('root');
  if (!rootEl || rootEl.childElementCount > 0) return;

  const wrapper = document.createElement('div');
  wrapper.style.cssText =
    'position:fixed;inset:0;background:#221710;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;border-radius:24px;background:#FFF9EE;border:3px solid #2B1B12;box-shadow:0 8px 0 #2B1B12;padding:24px;text-align:center;';

  const title = document.createElement('h1');
  title.textContent = 'Oops! Kuya Hit a Snag';
  title.style.cssText = 'margin:0;font-size:22px;font-weight:800;color:#D92654;';

  const body = document.createElement('p');
  body.textContent = message || 'Something went wrong while loading The Housemates.';
  body.style.cssText =
    'margin:10px 0 0;font-size:13px;font-weight:700;color:#4A3222;word-break:break-word;';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Reload App';
  btn.style.cssText =
    'margin-top:18px;padding:10px 20px;border-radius:16px;background:#D92654;color:#fff;font-weight:800;border:2px solid #2B1B12;box-shadow:0 3px 0 #2B1B12;cursor:pointer;';
  btn.addEventListener('click', () => {
    try {
      window.sessionStorage.removeItem('hah-dev-sw-reset');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  });

  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(btn);
  wrapper.appendChild(card);
  rootEl.appendChild(wrapper);
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    const msg = event.error instanceof Error ? event.error.message : event.message;
    showBootError(msg);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason ?? '');
    if (msg) showBootError(msg);
  });
}

if (import.meta.env.PROD) {
  try {
    registerSW({ immediate: true });
  } catch (err) {
    console.warn('PWA registration skipped:', err);
  }
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // Automatically remove stale dev service workers and caches left from earlier builds
  void navigator.serviceWorker
    .getRegistrations()
    .then(async (regs) => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      if (regs.length === 0 && !hadController) return;
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      if ('caches' in window) {
        const keys = await window.caches.keys().catch(() => [] as string[]);
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
      }
      if (hadController) {
        try {
          if (!window.sessionStorage.getItem('hah-dev-sw-reset')) {
            window.sessionStorage.setItem('hah-dev-sw-reset', '1');
            window.location.reload();
          }
        } catch {
          // ignore storage errors
        }
      }
    })
    .catch(() => { });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        {isQaAdminRoute ? (
          <Suspense
            fallback={
              <div className="fixed inset-0 bg-slate-50 flex items-center justify-center text-sm text-slate-600 font-sans">
                Loading QA console…
              </div>
            }
          >
            <QaAdminPanel />
          </Suspense>
        ) : (
          <>
            <App />
            <Analytics />
          </>
        )}
      </ErrorBoundary>,
    );
  } catch (err) {
    showBootError(err instanceof Error ? err.message : String(err));
  }
}
