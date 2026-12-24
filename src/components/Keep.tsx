import type { CSSProperties } from 'react';
import { t } from '../lib/i18n';
import { cancel, canDownload, download, useDownloads } from '../lib/downloads';
import { useProgress } from '../state/ProgressContext';
import type { Track } from '../types';
import { Icon } from './Icon';

interface Props {
  track: Track;
  /** Says what it does next to the icon. */
  words?: boolean;
}

export function Heart({ track, words }: Props) {
  const { favorites, toggleFavorite } = useProgress();
  const on = favorites.includes(track.id), label = t(on ? 'favorite.remove' : 'favorite.add');
  return (
    <button type="button" className="keep heart" onClick={() => toggleFavorite(track.id)} aria-label={words ? undefined : label} title={words ? undefined : label}>
      <Icon name={on ? 'loved' : 'heart'} />
      {words && <span>{label}</span>}
    </button>
  );
}

/** Downloads a recording, shows how far it is, and says when it is here. */
export function Save({ track, words }: Props) {
  const { status, percent = 0 } = useDownloads()[track.id] ?? {};
  if (!canDownload) return null;
  const coming = status === 'waiting' || status === 'loading';
  const label =
    status === 'done' ? t('download.done')
    : status === 'waiting' ? t('download.waiting')
    : status === 'loading' ? t('download.progress', { n: percent })
    : status === 'failed' ? t('download.failed')
    : status === 'full' ? t('download.no_space')
    : t('download.start');
  const inside = (
    <>
      {coming ? (
        <svg className="icon ring" viewBox="0 0 24 24" aria-hidden="true" style={{ '--at': percent } as CSSProperties}>
          <circle cx="12" cy="12" r="9.4" />
          <circle cx="12" cy="12" r="9.4" pathLength="100" />
          <path d="M9.6 9.6h4.8v4.8H9.6z" />
        </svg>
      ) : (
        <Icon name={status === 'done' ? 'saved' : 'save'} />
      )}
      {words && <span>{label}</span>}
    </>
  );
  if (status === 'done')
    return (
      <span className="keep" role={words ? undefined : 'img'} aria-label={words ? undefined : label} title={words ? undefined : label}>
        {inside}
      </span>
    );
  return (
    <button
      type="button"
      className={`keep ${status === 'failed' || status === 'full' ? 'failed' : ''}`}
      onClick={() => (coming ? cancel(track.id) : download(track))}
      aria-label={coming ? `${label}. ${t('download.cancel')}` : words ? undefined : label}
      title={words ? undefined : label}
    >
      {inside}
    </button>
  );
}
