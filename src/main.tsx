import {createRoot} from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import './index.css';

// Register PWA service worker for installability and offline shell caching
registerSW({ immediate: true });

// Suppress Vite HMR websocket closure errors in preview mode
window.addEventListener('error', (e) => {
  if (e.message && e.message.includes('WebSocket')) {
    e.preventDefault();
  }
});

window.addEventListener('unhandledrejection', (e) => {
  if (e.reason && e.reason.message && e.reason.message.includes('WebSocket')) {
    e.preventDefault();
  }
});

import { AuthProvider } from './contexts/AuthContext.tsx';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <App />
      <OfflineIndicator />
    </AuthProvider>
  </ErrorBoundary>
);

