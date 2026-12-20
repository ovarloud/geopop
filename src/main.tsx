import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Register lightweight offline service worker cleanly in web production (skip inside native Capacitor shell)
const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
if ('serviceWorker' in navigator && import.meta.env.PROD && isHttp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration failures gracefully in restricted environments
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
