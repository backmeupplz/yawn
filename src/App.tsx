import { useCallback, useEffect, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { PlayerOverlay } from './components/PlayerOverlay';
import { BottomNav, Sidebar, TopBar } from './components/Shell';
import { useHashRoute } from './hooks/useHashRoute';
import { useTheme } from './hooks/useTheme';
import { CreditsPage } from './pages/CreditsPage';
import { HypnosisPage } from './pages/HypnosisPage';
import { MeditationPage, type MeditationTab } from './pages/MeditationPage';
import { NsdrPage } from './pages/NsdrPage';
import { TodayPage } from './pages/TodayPage';
import { YouPage } from './pages/YouPage';
import { PlayerProvider, usePlayer } from './state/PlayerContext';
import { ProgressProvider } from './state/ProgressContext';
import { TimerProvider } from './state/TimerContext';

function AppInner() {
  const [view, navigate] = useHashRoute();
  const [theme, toggleTheme] = useTheme();
  const [medTab, setMedTab] = useState<MeditationTab>('guided');
  const { track } = usePlayer();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  const handleNavigate = useCallback(
    (next: Parameters<typeof navigate>[0]) => {
      navigate(next);
    },
    [navigate],
  );

  const openTimer = useCallback(() => {
    setMedTab('timer');
    navigate('meditation');
  }, [navigate]);

  const handleMedTab = useCallback((tab: MeditationTab) => {
    setMedTab(tab);
  }, []);

  return (
    <div className={`app ${track ? 'has-player' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Sidebar view={view} navigate={handleNavigate} />

      <div className="app-main">
        <TopBar view={view} theme={theme} toggleTheme={toggleTheme} navigate={handleNavigate} />
        <main id="main-content" className="main" tabIndex={-1}>
          <div className="page-wrap" key={view}>
            {view === 'today' && <TodayPage navigate={handleNavigate} />}
            {view === 'nsdr' && <NsdrPage />}
            {view === 'meditation' && <MeditationPage tab={medTab} onTabChange={handleMedTab} />}
            {view === 'hypnosis' && <HypnosisPage />}
            {view === 'you' && <YouPage navigate={handleNavigate} theme={theme} toggleTheme={toggleTheme} />}
            {view === 'credits' && <CreditsPage navigate={handleNavigate} />}
          </div>
        </main>
      </div>

      <BottomNav view={view} navigate={handleNavigate} />
      <BottomDock view={view} medTab={medTab} onOpenTimer={openTimer} />
      <PlayerOverlay />
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <PlayerProvider>
        <TimerProvider>
          <AppInner />
        </TimerProvider>
      </PlayerProvider>
    </ProgressProvider>
  );
}
