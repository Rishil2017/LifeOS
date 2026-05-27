import { DayStoreProvider } from './store/DayStore';
import { AppShell } from './components/AppShell';

export default function App() {
  return (
    <DayStoreProvider>
      <AppShell />
    </DayStoreProvider>
  );
}
