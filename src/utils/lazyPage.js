import { lazy } from 'react';

const KEY = 'page-reload-at';

/**
 * lazy() for pages. After a new version goes live, a tab that was already open
 * still asks for the old version's files, which no longer exist, and the import
 * fails. Loading the page again gets the new version, so do that once by itself
 * instead of showing an error. If it fails again within a minute (for example,
 * no internet), the error screen is shown as usual.
 */
const lazyPage = (load) => lazy(() => load().catch((error) => {
    let last = 0;
    try { last = Number(sessionStorage.getItem(KEY)) || 0; } catch { throw error; }
    if (!navigator.onLine || Date.now() - last < 60_000) throw error;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch { throw error; }
    window.location.reload();
    return new Promise(() => {}); // keep the loading screen until the reload happens
}));

export default lazyPage;
