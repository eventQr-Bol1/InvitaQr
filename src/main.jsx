import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ClientErrorBoundary } from './ClientErrorBoundary.jsx';
import './index.css';

function showFatalOverlay(title, detail) {
  const root = document.getElementById('root');
  if (!root) return;
  root.innerHTML = `<pre style="padding:16px;margin:0;white-space:pre-wrap;color:#b91c1c;background:#fff;font-size:12px;">${title}\n${detail}</pre>`;
}

window.addEventListener('error', (event) => {
  showFatalOverlay('Window Error', event.error?.stack || event.message || 'Error desconocido');
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  showFatalOverlay('Unhandled Rejection', reason?.stack || reason?.message || String(reason));
});

document.title = 'BOOT_OK';
console.info('BOOT_OK');
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ClientErrorBoundary>
      <App />
    </ClientErrorBoundary>
  </React.StrictMode>
);
