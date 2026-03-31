import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ReactKeycloakProvider } from '@react-keycloak/web';
import { Toaster } from 'sonner';
import keycloak from './keycloak';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <ReactKeycloakProvider authClient={keycloak} initOptions={{ onLoad: 'check-sso', checkLoginIframe: false }}>
    <StrictMode>
      <BrowserRouter>
        <App />
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </StrictMode>
  </ReactKeycloakProvider>
);
