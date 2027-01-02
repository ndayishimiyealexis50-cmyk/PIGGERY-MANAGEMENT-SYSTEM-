// src/main.jsx
// Replaces: §28 APP RENDER  (root.render / requestAnimationFrame splash dismiss)
// in index.html.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { LanguageProvider } from './lib/i18n';
import './lib/rw-all';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider><App /></LanguageProvider>
  </StrictMode>
);
