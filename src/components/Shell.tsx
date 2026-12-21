import {
  Eye,
  Flower2,
  House,
  Moon,
  MoonStar,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Theme } from '../hooks/useTheme';
import type { View } from '../types';
import { FeedbackButton } from './FeedbackButton';
import { Wordmark } from './Logo';

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'nsdr', label: 'NSDR', icon: MoonStar },
  { id: 'meditation', label: 'Meditate', icon: Flower2 },
  { id: 'hypnosis', label: 'Hypnosis', icon: Eye },
  { id: 'you', label: 'You', icon: UserRound },
];

const VIEW_TITLES: Record<View, string> = {
  today: 'Today',
  nsdr: 'NSDR',
  meditation: 'Meditation',
  hypnosis: 'Hypnosis',
  you: 'You',
  credits: 'Credits & licenses',
};

export function Sidebar({ view, navigate }: { view: View; navigate: (v: View) => void }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Wordmark onClick={() => navigate('today')} />
      </div>

      <nav className="side-nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`side-nav-item ${active ? 'is-active' : ''}`}
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <button type="button" className="side-text-link" onClick={() => navigate('credits')}>
          Credits &amp; licenses
        </button>
        <a
          className="side-text-link"
          href="https://github.com/backmeupplz/yawn"
          target="_blank"
          rel="noreferrer"
        >
          Open source ↗
        </a>
        <FeedbackButton className="side-feedback" />
      </div>
    </aside>
  );
}

export function BottomNav({ view, navigate }: { view: View; navigate: (v: View) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`bottom-nav-item ${active ? 'is-active' : ''}`}
            onClick={() => navigate(item.id)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={21} strokeWidth={active ? 2.1 : 1.7} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function TopBar({
  view,
  theme,
  toggleTheme,
  navigate,
}: {
  view: View;
  theme: Theme;
  toggleTheme: () => void;
  navigate: (v: View) => void;
}) {
  return (
    <header className="topbar">
      <div className="topbar-mobile-brand">
        <Wordmark onClick={() => navigate('today')} />
      </div>
      <span className="topbar-crumb" aria-hidden={view === 'today' ? true : undefined}>
        {view === 'today' ? '' : VIEW_TITLES[view]}
      </span>
      <button
        type="button"
        className="theme-toggle"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      >
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
      </button>
    </header>
  );
}
