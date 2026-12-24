import { PILLARS } from '../data/pillars';
import { follow } from '../hooks/useRoute';
import type { Theme } from '../hooks/useTheme';
import { t, to } from '../lib/i18n';
import type { Page, Pillar } from '../types';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './Icon';
import { Stores } from './Stores';

/** The kinds of rest, and at the other end what belongs to the app. */
const LINKS = [...PILLARS, 'timer', 'you'] as const;

export function Top({ page, pillar, theme, toggleTheme }: { page: Page; pillar: Pillar; theme: Theme; toggleTheme: () => void }) {
  return (
    <header className="top">
      <nav aria-label={t('nav.main')}>
        {LINKS.map((id) => (
          <a key={id} href={to(`/${id}`)} onClick={follow} aria-current={(page === 'rest' ? pillar : page) === id ? 'page' : undefined}>
            {t(`nav.${id}`)}
          </a>
        ))}
      </nav>
      <FeedbackButton />
      <Stores />
      <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={t(theme === 'dark' ? 'theme.to_light' : 'theme.to_dark')}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </header>
  );
}
