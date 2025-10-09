import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@ui/App'; // Correct path to App.tsx in the same directory
import { initObservability } from '@services/observability';

initObservability();

const rootElement = document.getElementById('root');
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(<App />);
}