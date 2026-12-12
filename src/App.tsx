import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router';
import { startSoundRouting } from './audio/output';
import { startUiSounds } from './audio/ui';
import { startPcKeyboard } from './midi/pcKeyboard';
import { AppShell } from './ui/AppShell';
import { HomeScreen } from './screens/home/HomeScreen';
import { ConnectionScreen } from './screens/connection/ConnectionScreen';
import { LibraryScreen } from './screens/library/LibraryScreen';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { ExercisesScreen } from './screens/tools/ExercisesScreen';
import { oldToolsTarget } from './ui/sections';
import { MetronomeScreen } from './screens/metronome/MetronomeScreen';
import { NotFoundScreen } from './screens/not-found/NotFoundScreen';
import { PdfImportScreen } from './screens/editor/PdfImportScreen';
import { RouteScreen } from './screens/lessons/RouteScreen';
import { ProgressScreen } from './screens/progress/ProgressScreen';
import { startProgress } from './progress/start';

/** Herramientas ya no es una pestaña: sus vistas se repartieron entre Ejercicios y Canciones. */
function OldToolsRedirect() {
  const [params] = useSearchParams();
  return <Navigate to={oldToolsTarget(params.get('vista'))} replace />;
}

// VexFlow y OpenSheetMusicDisplay pesan: se descargan solo al abrir esas pantallas.
const ScoreScreen = lazy(() => import('./screens/score/ScoreScreen').then((m) => ({ default: m.ScoreScreen })));
const AutoLessonScreen = lazy(() => import('./screens/score/AutoLessonScreen').then((m) => ({ default: m.AutoLessonScreen })));
const EditorScreen = lazy(() => import('./screens/editor/EditorScreen').then((m) => ({ default: m.EditorScreen })));
const ImagesScreen = lazy(() => import('./screens/images/ImagesScreen').then((m) => ({ default: m.ImagesScreen })));
const ExpoScreen = lazy(() => import('./screens/expo/ExpoScreen').then((m) => ({ default: m.ExpoScreen })));
const LessonScreen = lazy(() => import('./screens/lesson/LessonScreen').then((m) => ({ default: m.LessonScreen })));

const loading = <p className="font-datos text-sm text-texto-2">Cargando…</p>;

export function App() {
  useEffect(() => startPcKeyboard(), []);
  useEffect(() => startSoundRouting(), []);
  useEffect(() => startUiSounds(), []);
  useEffect(() => startProgress(), []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="lecciones" element={<RouteScreen />} />
          <Route path="lecciones/:id" element={<Suspense fallback={loading}><LessonScreen /></Suspense>} />
          <Route path="progreso" element={<ProgressScreen />} />
          <Route path="conexion" element={<ConnectionScreen />} />
          <Route path="libre" element={<Navigate to="/ejercicios?vista=libre" replace />} />
          <Route path="partituras" element={<LibraryScreen />} />
          <Route path="partituras/mias/:id" element={<Suspense fallback={loading}><ScoreScreen imported /></Suspense>} />
          <Route path="partituras/mias/:id/editar" element={<Suspense fallback={loading}><EditorScreen /></Suspense>} />
          <Route path="partituras/mias/:id/leccion" element={<Suspense fallback={loading}><AutoLessonScreen imported /></Suspense>} />
          <Route path="partituras/importar-pdf" element={<PdfImportScreen />} />
          <Route path="partituras/:id" element={<Suspense fallback={loading}><ScoreScreen /></Suspense>} />
          <Route path="partituras/:id/leccion" element={<Suspense fallback={loading}><AutoLessonScreen /></Suspense>} />
          <Route path="ejercicios" element={<ExercisesScreen />} />
          <Route path="herramientas" element={<OldToolsRedirect />} />
          <Route path="metronomo" element={<MetronomeScreen />} />
          <Route path="ajustes" element={<SettingsScreen />} />
          <Route path="exposicion" element={<Suspense fallback={loading}><ExpoScreen /></Suspense>} />
          <Route path="imagenes" element={<Suspense fallback={loading}><ImagesScreen /></Suspense>} />
          <Route path="*" element={<NotFoundScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
