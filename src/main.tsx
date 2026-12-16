import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { portfolioData } from './data/portfolio';
import { PreferencesProvider, applyInitialTheme } from './context/preferences';
import './index.css';

applyInitialTheme();

const AdminApp = lazy(() => import('./admin/AdminApp'));

const root = createRoot(document.getElementById('root')!);

/**
 * Load the latest content from the CMS API and merge it into `portfolioData`,
 * so every section that imports it shows the edited content.
 * If the API is unreachable, the site falls back to src/data/portfolio.ts.
 */
async function fetchContentOnce(timeoutMs: number) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/content', { signal: controller.signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Retries briefly so a restarting API (e.g. during development) doesn't leave the page on stale defaults. */
async function loadContent() {
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await fetchContentOnce(3000);
    if (remote) {
      Object.assign(portfolioData, remote);
      return;
    }
    await new Promise((r) => window.setTimeout(r, 600 * (attempt + 1)));
  }
  // keep bundled defaults
}

if (window.location.pathname.startsWith('/admin')) {
  root.render(
    <Suspense fallback={null}>
      <AdminApp />
    </Suspense>,
  );
} else {
  loadContent().then(() =>
    root.render(
      <PreferencesProvider>
        <App />
      </PreferencesProvider>,
    ),
  );
}
