import { useRef, type RefObject } from 'react';
import { FEELINGS } from '../components/Feelings';
import { Felt } from '../components/Felt';
import { FeedbackButton } from '../components/FeedbackButton';
import { Icon } from '../components/Icon';
import { Sessions } from '../components/Sessions';
import { getTrack } from '../data/catalog';
import { useOnline } from '../hooks/useOnline';
import { follow } from '../hooks/useRoute';
import { canDownload, remove, useDownloads } from '../lib/downloads';
import { formatBytes, formatMinutes, spoken } from '../lib/format';
import { lang, LANGUAGES, locale, speak, t, to } from '../lib/i18n';
import { computeStreak, formatSessionTime, minutesThisWeek, recentSessions, titleOf, totalMinutes, weekBuckets } from '../lib/progress';
import { minutesOf } from '../lib/tracks';
import { useProgress } from '../state/ProgressContext';
import type { Feeling, Track } from '../types';

/** Portugal's short names are whole words ("domingo"): too wide for a seventh of a phone, and "dom" is what people write. */
const short = (day: Date) => (lang === 'pt-PT' ? weekday('short').format(day).slice(0, 3) : weekday('short').format(day));
const weekday = (length: 'short' | 'long') => new Intl.DateTimeFormat(locale, { weekday: length });
/** A language in its own words. */
const nameOf = (tag: string) => {
  const name = new Intl.DisplayNames([tag], { type: 'language' }).of(tag) ?? tag;
  return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
};
const known = (ids: string[]) => ids.map(getTrack).filter((track) => track !== undefined);

export function YouPage({ begin }: { begin: (track: Track) => void }) {
  const { history, favorites, rateSession, resetHistory } = useProgress();
  const downloads = useDownloads(), online = useOnline();
  const askHistory = useRef<HTMLDialogElement>(null), askDownloads = useRef<HTMLDialogElement>(null);
  const now = new Date();
  const week = minutesThisWeek(history, now);
  const streak = computeStreak(history, now);
  const loved = known(favorites), kept = known(Object.keys(downloads));
  const bytes = Object.values(downloads).reduce((sum, { file }) => sum + (file?.bytes ?? 0), 0);

  return (
    <>
      <section className="you">
        <h1 tabIndex={-1}>{week ? t('you.week', { time: formatMinutes(week) }) : t('you.week_none')}</h1>
        <p>
          {history.length ? t('you.total', { time: formatMinutes(totalMinutes(history)), sessions: t('unit.sessions', { n: history.length }) }) : t('you.none')}
          {streak > 1 && ` ${t('unit.days_in_a_row', { n: streak })}`}
        </p>
        <ol className="days" aria-label={t('you.days_label')}>
          {weekBuckets(history, now).map((day) => {
            const minutes = day.minutes > 0 ? Math.max(1, Math.round(day.minutes)) : 0;
            return (
              <li key={day.key} aria-current={day.isToday ? 'date' : undefined}>
                <b aria-hidden="true">{minutes || ' '}</b>
                <span aria-hidden="true">{short(day.date)}</span>
                <span className="sr">
                  {weekday('long').format(day.date)}: {spoken(minutes)}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="pair kept">
        <section aria-labelledby="favorites-title">
          <h2 id="favorites-title">{t('favorites.title')}</h2>
          {loved.length ? <Sessions tracks={loved} play={begin} /> : <p>{t('favorites.empty')}</p>}
        </section>
        {canDownload && (
          <section aria-labelledby="downloads-title">
            <h2 id="downloads-title">{t('downloads.title')}</h2>
            {!online && <p>{t('offline.now')}</p>}
            {kept.length ? (
              <Sessions
                tracks={kept}
                play={begin}
                note={({ id }) => {
                  const { file, percent, status } = downloads[id];
                  if (file) return formatBytes(file.bytes);
                  return status === 'loading' ? t('download.progress', { n: percent }) : t(status === 'waiting' ? 'download.waiting' : status === 'full' ? 'download.no_space' : 'download.failed');
                }}
                tools={({ id, title }) => (
                  <button type="button" className="keep" onClick={() => void remove([id])} aria-label={`${t('download.remove')}: ${title}`} title={t('download.remove')}>
                    <Icon name="close" />
                  </button>
                )}
              />
            ) : (
              <p>{t('downloads.empty')}</p>
            )}
            {bytes > 0 && (
              <p className="links">
                {t('downloads.size', { size: formatBytes(bytes) })}
                <button type="button" className="quiet" onClick={() => askDownloads.current?.showModal()}>
                  {t('downloads.remove_all')}
                </button>
              </p>
            )}
          </section>
        )}
      </div>

      <Felt />

      <div className="pair">
        <section className="recent" aria-labelledby="recent-title">
          <h2 id="recent-title">{t('you.recent')}</h2>
          {history.length ? (
            <ul>
              {recentSessions(history, 10).map((entry) => (
                <li key={entry.id}>
                  <b className="session-title">{titleOf(entry)}</b>
                  <span>{formatMinutes(minutesOf(entry.durationSec))}</span>
                  <span>{formatSessionTime(entry.completedAt, now)}</span>
                  <select aria-label={`${titleOf(entry)}: ${t('feel.ask')}`} value={entry.feeling ?? ''} onChange={(e) => rateSession(entry.id, (e.target.value || undefined) as Feeling | undefined)}>
                    <option value="">{t('feel.none')}</option>
                    {Object.entries(FEELINGS).map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p>{t('you.recent_none')}</p>
              <p>
                <a href={to('/')} onClick={follow}>{t('you.find')}</a>
              </p>
            </>
          )}
        </section>

        <section className="settings" aria-labelledby="settings-title">
          <h2 id="settings-title">{t('you.settings')}</h2>
          {LANGUAGES.length > 1 && (
            <p>
              <label>
                {t('you.language')}{' '}
                <select value={lang} onChange={(e) => speak(e.target.value)}>
                  {LANGUAGES.map((tag) => (
                    <option key={tag} value={tag} lang={tag}>
                      {nameOf(tag)}
                    </option>
                  ))}
                </select>
              </label>
            </p>
          )}
          <p>{t('you.stored')}</p>
          <p>{t('you.write')}</p>
          <p className="links">
            <FeedbackButton />
            <a href={to('/credits')} onClick={follow}>{t('you.credits')}</a>
            <a href="/privacy.html">{t('you.privacy')}</a>
            <a href="/support.html">{t('you.support')}</a>
            {history.length > 0 && (
              <button type="button" className="quiet reset" onClick={() => askHistory.current?.showModal()}>
                {t('you.clear')}
              </button>
            )}
          </p>
        </section>
      </div>

      <Ask dialog={askHistory} question={t('you.clear_ask')} warning={t('you.clear_warning')} no={t('you.clear_keep')} yes={t('you.clear_yes')} onYes={resetHistory} />
      <Ask dialog={askDownloads} question={t('downloads.remove_all_ask')} no={t('common.cancel')} yes={t('downloads.remove_all')} onYes={() => void remove(Object.keys(downloads))} />
    </>
  );
}

function Ask({ dialog, question, warning, no, yes, onYes }: { dialog: RefObject<HTMLDialogElement | null>; question: string; warning?: string; no: string; yes: string; onYes: () => void }) {
  return (
    <dialog
      ref={dialog}
      className="ask"
      aria-label={question}
      onClose={(e) => {
        if (e.currentTarget.returnValue === 'yes') onYes();
        e.currentTarget.returnValue = '';
      }}
    >
      <form method="dialog">
        <h2>{question}</h2>
        {warning && <p>{warning}</p>}
        <button className="start" value="no">
          {no}
        </button>
        <button className="quiet" value="yes">
          {yes}
        </button>
      </form>
    </dialog>
  );
}
