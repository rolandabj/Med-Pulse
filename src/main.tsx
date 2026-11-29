import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { DataProvider } from './providers/DataProvider';
import { NotificationProvider } from './providers/NotificationProvider';

// Service Worker unregistration removed to prevent reload loops

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <NotificationProvider>
        <DataProvider>
          <App />
        </DataProvider>
      </NotificationProvider>
    </ErrorBoundary>
  </StrictMode>,
);
