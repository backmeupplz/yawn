import type { ReactNode } from 'react';
import { useOnline } from '../hooks/useOnline';
import { useDownloads } from '../lib/downloads';
import { t } from '../lib/i18n';
import { factsOf, minutesOf, rulerName, voiceOf } from '../lib/tracks';
import type { Track } from '../types';
import { Heart, Save } from './Keep';

interface Props {
  tracks: Track[];
  play: (track: Track) => void;
  /** Instead of who reads it, and instead of the heart and the download. */
  note?: (track: Track) => string;
  tools?: (track: Track) => ReactNode;
}

/** Recordings as lines on the sheet: press one to hear it. */
export function Sessions({ tracks, play, note = voiceOf, tools }: Props) {
  const online = useOnline(), downloads = useDownloads();
  return (
    <ul className="list">
      {tracks.map((track) => (
        <li key={track.id}>
          <button type="button" className={online || downloads[track.id]?.file ? undefined : 'away'} onClick={() => play(track)} aria-label={`${t('session.play', { title: track.title })}, ${factsOf(track)}`}>
            <span>{minutesOf(track.duration)}</span>
            <b>{rulerName(track)}</b>
            <small>{note(track)}</small>
          </button>
          {tools ? (
            tools(track)
          ) : (
            <>
              <Heart track={track} />
              <Save track={track} />
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
