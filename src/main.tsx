import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/500.css';
import './index.css';
import { App } from './App';
import { connectKeysToBus } from './state/keysStore';
import { startMidiIfAllowed } from './midi/connection';
import { startPwa } from './pwa/register';

connectKeysToBus();
void startMidiIfAllowed();
startPwa();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
