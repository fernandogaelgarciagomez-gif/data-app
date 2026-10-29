import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { startPcKeyboard } from './midi/pcKeyboard';
import { AppShell } from './ui/AppShell';
import { HomeScreen } from './screens/home/HomeScreen';
import { ConnectionScreen } from './screens/connection/ConnectionScreen';
import { NotFoundScreen } from './screens/not-found/NotFoundScreen';

export function App() {
  useEffect(() => startPcKeyboard(), []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="conexion" element={<ConnectionScreen />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
