import { Route, Routes, useSearchParams } from 'react-router-dom';
import { Layout } from './components/Layout';
import type { Platform } from './engine/types';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { LeadsPage } from './pages/LeadsPage';
import { LibraryPage } from './pages/LibraryPage';
import { SettingsPage } from './pages/SettingsPage';
import { StrategyPage } from './pages/StrategyPage';
import { StudioPage } from './pages/StudioPage';
import { VoicePage } from './pages/VoicePage';
import { EmptyState } from './components/ui';

/** The key resets the editor whenever a link opens another template or draft. */
function Studio({ platform }: { platform: Platform }) {
  const [params] = useSearchParams();
  return <StudioPage key={`${platform}?${params}`} platform={platform} />;
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/strategy" element={<StrategyPage />} />
        <Route path="/linkedin" element={<Studio platform="linkedin" />} />
        <Route path="/x" element={<Studio platform="x" />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/voice" element={<VoicePage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<EmptyState title="This page does not exist">Choose a section from the menu.</EmptyState>} />
      </Routes>
    </Layout>
  );
}
