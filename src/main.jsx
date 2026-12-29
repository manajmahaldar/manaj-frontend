import React from 'react'
import ReactDOM from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
import { getInitialLanguage, loadLanguage } from './context/LanguageContext'
import './styles/global.css'

// Error reporting is loaded only when it is configured, so it never weighs
// down the first screen.
if (import.meta.env.VITE_SENTRY_DSN) {
  import('@sentry/react').then((Sentry) => Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration(),
    ],
    tracesSampleRate: 1.0,
    tracePropagationTargets: ['localhost', /^https:\/\/yourserver\.io\/api/],
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  }));
}

// Fetch the opened page's code together with the language file, not after it
const { pathname } = window.location;
if (pathname === '/') import('./pages/public/Home').catch(() => {});
else if (pathname.startsWith('/product/')) import('./features/product/pages/ProductDetails').catch(() => {});

const lang = getInitialLanguage();
document.documentElement.lang = lang;
loadLanguage(lang).finally(() => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>,
))
