import { AuthGate } from './components/auth/AuthGate';
import { DayStoreProvider } from './store/DayStore';
import { AppShell } from './components/AppShell';

export default function App() {
  return (
    <AuthGate>
      <DayStoreProvider>
        <AppShell />
      </DayStoreProvider>
    </AuthGate>
  );
}
