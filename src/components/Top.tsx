import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import { follow } from '../hooks/useRoute';
import type { Theme } from '../hooks/useTheme';
import type { Page, Pillar } from '../types';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './Icon';
import { Stores } from './Stores';

/** The kinds of rest, and at the other end what belongs to the app. */
const LINKS = [...PILLAR_ORDER.map((id) => [id, PILLARS[id].short]), ['timer', 'Timer'], ['you', 'You']];

export function Top({ page, pillar, theme, toggleTheme }: { page: Page; pillar: Pillar; theme: Theme; toggleTheme: () => void }) {
  return (
    <header className="top">
      <nav aria-label="Main">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`/${id}`} onClick={follow} aria-current={(page === 'rest' ? pillar : page) === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <FeedbackButton />
      <Stores />
      <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </header>
  );
}
