import { letters } from '../bed/letters';
import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import type { Theme } from '../hooks/useTheme';
import type { Page, Pillar } from '../types';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './Icon';

const LINKS = [...PILLAR_ORDER.map((id) => [id, PILLARS[id].short]), ['timer', 'Timer'], ['you', 'You']];

export function Top({ page, pillar, theme, toggleTheme }: { page: Page; pillar: Pillar; theme: Theme; toggleTheme: () => void }) {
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
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#/${id}`} aria-current={(page === 'rest' ? pillar : page) === id ? 'page' : undefined}>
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
