import { letters } from '../bed/letters';
import type { Theme } from '../hooks/useTheme';
import type { Page } from '../types';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './Icon';

const LINKS: [Page, string, string][] = [
  ['rest', '#/today', 'Recordings'],
  ['timer', '#/timer', 'Timer'],
  ['you', '#/you', 'You'],
];

export function Top({ page, theme, toggleTheme }: { page: Page; theme: Theme; toggleTheme: () => void }) {
  return (
    <header className="top">
      {page === 'rest' || page === 'timer' ? (
        <p className="hint">Pull the sheet up to rest longer.</p>
      ) : (
        <a className="home" href="#/today" aria-label="Yawn, home">
          <svg viewBox="0 0 31.5 19.5" aria-hidden="true">
            <path d={letters(19.5)} />
          </svg>
        </a>
      )}
      <nav aria-label="Main">
        {LINKS.map(([id, href, label]) => (
          <a key={id} href={href} aria-current={page === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <FeedbackButton />
      <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </header>
  );
}
