import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register service worker for background timer notifications & offline caching
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Ignore registration failures in restricted sandbox iframes
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
