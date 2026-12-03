import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { AgpApp } from './App.jsx';
import { AgpI18nProvider } from './i18n/AgpI18n.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AgpI18nProvider>
      <AgpApp />
    </AgpI18nProvider>
  </StrictMode>,
);
