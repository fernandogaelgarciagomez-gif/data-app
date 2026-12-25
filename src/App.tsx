import { lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router';
import { startSoundRouting } from './audio/output';
import { startUiSounds } from './audio/ui';
import { startPcKeyboard } from './midi/pcKeyboard';
import { whenIdle } from './ui/whenIdle';
import { AppShell } from './ui/AppShell';
import { HomeScreen } from './screens/home/HomeScreen';
import { oldToolsTarget } from './ui/sections';
import { NotFoundScreen } from './screens/not-found/NotFoundScreen';
import { startProgress } from './progress/start';

/** Herramientas ya no es una pestaña: sus vistas se repartieron entre Ejercicios y Canciones. */
function OldToolsRedirect() {
  const [params] = useSearchParams();
  return <Navigate to={oldToolsTarget(params.get('vista'))} replace />;
}

// Inicio abre solo con lo suyo; las demás secciones se descargan aparte y, en cuanto hay un respiro, por adelantado.
const SECTIONS = {
  ConnectionScreen: () => import('./screens/connection/ConnectionScreen').then((m) => ({ default: m.ConnectionScreen })),
  LibraryScreen: () => import('./screens/library/LibraryScreen').then((m) => ({ default: m.LibraryScreen })),
  SettingsScreen: () => import('./screens/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
  ExercisesScreen: () => import('./screens/tools/ExercisesScreen').then((m) => ({ default: m.ExercisesScreen })),
  MetronomeScreen: () => import('./screens/metronome/MetronomeScreen').then((m) => ({ default: m.MetronomeScreen })),
  PdfImportScreen: () => import('./screens/editor/PdfImportScreen').then((m) => ({ default: m.PdfImportScreen })),
  RouteScreen: () => import('./screens/lessons/RouteScreen').then((m) => ({ default: m.RouteScreen })),
  ProgressScreen: () => import('./screens/progress/ProgressScreen').then((m) => ({ default: m.ProgressScreen })),
};
const ConnectionScreen = lazy(SECTIONS.ConnectionScreen);
const LibraryScreen = lazy(SECTIONS.LibraryScreen);
const SettingsScreen = lazy(SECTIONS.SettingsScreen);
const ExercisesScreen = lazy(SECTIONS.ExercisesScreen);
const MetronomeScreen = lazy(SECTIONS.MetronomeScreen);
const PdfImportScreen = lazy(SECTIONS.PdfImportScreen);
const RouteScreen = lazy(SECTIONS.RouteScreen);
const ProgressScreen = lazy(SECTIONS.ProgressScreen);

/** Descarga las secciones una por una, sin estorbar. */
function preloadSections(): () => void {
  const pending = Object.values(SECTIONS);
  let cancel = () => {};
  const next = () => {
    const load = pending.shift();
    if (load) cancel = whenIdle(() => void load().then(next, () => {}));
  };
  const timer = window.setTimeout(next, 3000);
  return () => {
    window.clearTimeout(timer);
    pending.length = 0;
    cancel();
  };
}

// VexFlow y OpenSheetMusicDisplay pesan: se descargan solo al abrir esas pantallas.
const ScoreScreen = lazy(() => import('./screens/score/ScoreScreen').then((m) => ({ default: m.ScoreScreen })));
const AutoLessonScreen = lazy(() => import('./screens/score/AutoLessonScreen').then((m) => ({ default: m.AutoLessonScreen })));
const ReviewScreen = lazy(() => import('./screens/score/ReviewScreen').then((m) => ({ default: m.ReviewScreen })));
const HardSpotsScreen = lazy(() => import('./screens/score/HardSpotsScreen').then((m) => ({ default: m.HardSpotsScreen })));
const EditorScreen = lazy(() => import('./screens/editor/EditorScreen').then((m) => ({ default: m.EditorScreen })));
const ImagesScreen = lazy(() => import('./screens/images/ImagesScreen').then((m) => ({ default: m.ImagesScreen })));
const ExpoScreen = lazy(() => import('./screens/expo/ExpoScreen').then((m) => ({ default: m.ExpoScreen })));
const LessonScreen = lazy(() => import('./screens/lesson/LessonScreen').then((m) => ({ default: m.LessonScreen })));

export function App() {
  useEffect(() => startPcKeyboard(), []);
  useEffect(() => startSoundRouting(), []);
  useEffect(() => startUiSounds(), []);
  useEffect(() => startProgress(), []);
  useEffect(() => preloadSections(), []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="lecciones" element={<RouteScreen />} />
          <Route path="lecciones/:id" element={<LessonScreen />} />
          <Route path="progreso" element={<ProgressScreen />} />
          <Route path="conexion" element={<ConnectionScreen />} />
          <Route path="libre" element={<Navigate to="/ejercicios?vista=libre" replace />} />
          <Route path="partituras" element={<LibraryScreen />} />
          <Route path="partituras/mias/:id" element={<ScoreScreen imported />} />
          <Route path="partituras/mias/:id/editar" element={<EditorScreen />} />
          <Route path="partituras/mias/:id/leccion" element={<AutoLessonScreen imported />} />
          <Route path="partituras/mias/:id/repaso" element={<ReviewScreen imported />} />
          <Route path="partituras/mias/:id/dificiles" element={<HardSpotsScreen imported />} />
          <Route path="partituras/importar-pdf" element={<PdfImportScreen />} />
          <Route path="partituras/:id" element={<ScoreScreen />} />
          <Route path="partituras/:id/leccion" element={<AutoLessonScreen />} />
          <Route path="partituras/:id/repaso" element={<ReviewScreen />} />
          <Route path="partituras/:id/dificiles" element={<HardSpotsScreen />} />
          <Route path="ejercicios" element={<ExercisesScreen />} />
          <Route path="herramientas" element={<OldToolsRedirect />} />
          <Route path="metronomo" element={<MetronomeScreen />} />
          <Route path="ajustes" element={<SettingsScreen />} />
          <Route path="exposicion" element={<ExpoScreen />} />
          <Route path="imagenes" element={<ImagesScreen />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
