import {
  ArrowUpRight,
  Eye,
  Flower2,
  House,
  Moon,
  MoonStar,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { OPEN_TRACK_COUNT } from '../data/catalog';
import type { Theme } from '../hooks/useTheme';
import type { View } from '../types';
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
        <p className="sidebar-tag">Deep rest, on demand.</p>
      </div>

      <nav className="side-nav" aria-label="Primary">
        <span className="side-nav-label">Your space</span>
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
              <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="sidebar-card">
          <span className="sidebar-card-eyebrow">Open by default</span>
          <p>
            <strong>{OPEN_TRACK_COUNT} human-voiced recordings</strong> in the library are CC0 or public
            domain.
          </p>
          <button type="button" className="text-link" onClick={() => navigate('credits')}>
            Credits &amp; licenses <ArrowUpRight size={14} />
          </button>
        </div>
        <p className="sidebar-fineprint">No account. No ads. Everything stays on this device.</p>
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
            <span className="bottom-nav-icon">
              <Icon size={22} strokeWidth={active ? 2.2 : 1.75} />
            </span>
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
      <div className="topbar-crumb">
        <span className="topbar-root">Yawn</span>
        <span className="topbar-slash" aria-hidden="true">/</span>
        <span className="topbar-current">{VIEW_TITLES[view]}</span>
      </div>
      <div className="topbar-actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dusk theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dusk theme'}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          <span>{theme === 'dark' ? 'Light' : 'Dusk'}</span>
        </button>
      </div>
    </header>
  );
}
