import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { startSoundRouting } from './audio/output';
import { startPcKeyboard } from './midi/pcKeyboard';
import { AppShell } from './ui/AppShell';
import { HomeScreen } from './screens/home/HomeScreen';
import { ConnectionScreen } from './screens/connection/ConnectionScreen';
import { LibraryScreen } from './screens/library/LibraryScreen';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { ToolsScreen } from './screens/tools/ToolsScreen';
import { NotFoundScreen } from './screens/not-found/NotFoundScreen';

// VexFlow y OpenSheetMusicDisplay pesan: se descargan solo al abrir esas pantallas.
const FreePlayScreen = lazy(() => import('./screens/free-play/FreePlayScreen').then((m) => ({ default: m.FreePlayScreen })));
const ScoreScreen = lazy(() => import('./screens/score/ScoreScreen').then((m) => ({ default: m.ScoreScreen })));

const loading = <p className="font-datos text-sm text-texto-2">Cargando…</p>;

export function App() {
  useEffect(() => startPcKeyboard(), []);
  useEffect(() => startSoundRouting(), []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="conexion" element={<ConnectionScreen />} />
          <Route path="libre" element={<Suspense fallback={loading}><FreePlayScreen /></Suspense>} />
          <Route path="partituras" element={<LibraryScreen />} />
          <Route path="partituras/:id" element={<Suspense fallback={loading}><ScoreScreen /></Suspense>} />
          <Route path="herramientas" element={<ToolsScreen />} />
          <Route path="ajustes" element={<SettingsScreen />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
