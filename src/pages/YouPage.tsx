import { useRef } from 'react';
import { FEELINGS } from '../components/Feelings';
import { Felt } from '../components/Felt';
import { FeedbackButton } from '../components/FeedbackButton';
import { follow } from '../hooks/useRoute';
import { formatMinutes } from '../lib/format';
import { computeStreak, formatSessionTime, minutesThisWeek, recentSessions, totalMinutes, weekBuckets } from '../lib/progress';
import { minutesOf } from '../lib/tracks';
import { useProgress } from '../state/ProgressContext';
import type { Feeling } from '../types';

const weekday = (length: 'short' | 'long') => new Intl.DateTimeFormat('en-US', { weekday: length });

export function YouPage() {
  const { history, rateSession, resetHistory } = useProgress();
  const ask = useRef<HTMLDialogElement>(null);
  const now = new Date();
  const week = minutesThisWeek(history, now);
  const streak = computeStreak(history, now);

  return (
    <>
      <section className="you">
        <h1 tabIndex={-1}>{week ? `${formatMinutes(week)} this week` : 'Nothing yet this week'}</h1>
        <p>
          {history.length
            ? `${formatMinutes(totalMinutes(history))} in all, over ${history.length} ${history.length === 1 ? 'session' : 'sessions'}.${streak > 1 ? ` ${streak}\u00a0days in a row.` : ''}`
            : 'The sheet rises over the days you rest.'}
        </p>
        <ol className="days" aria-label="Minutes on each day of this week">
          {weekBuckets(history, now).map((day) => (
            <li key={day.key} aria-current={day.isToday ? 'date' : undefined}>
              <b>{day.minutes > 0 ? Math.max(1, Math.round(day.minutes)) : ' '}</b>
              <span aria-hidden="true">{weekday('short').format(day.date)}</span>
              <span className="sr">
                {day.minutes > 0 ? 'minutes on ' : 'Nothing on '}
                {weekday('long').format(day.date)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Felt />

      <div className="pair">
        <section className="recent" aria-labelledby="recent-title">
          <h2 id="recent-title">Recent</h2>
          {history.length ? (
            <ul>
              {recentSessions(history, 10).map((entry) => (
                <li key={entry.id}>
                  <b className="session-title">{entry.title.replace(/ · \d+ min$/, '')}</b>
                  <span>{formatMinutes(minutesOf(entry.durationSec))}</span>
                  <span>{formatSessionTime(entry.completedAt, now)}</span>
                  <select aria-label={`How ${entry.title} felt`} value={entry.feeling ?? ''} onChange={(e) => rateSession(entry.id, (e.target.value || undefined) as Feeling | undefined)}>
                    <option value="">How was it?</option>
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
              <p>Your first rest will appear here. Finish a recording or a timer and it is added to this list, privately, on this device.</p>
              <p>
                <a href="/" onClick={follow}>Find something to listen to</a>
              </p>
            </>
          )}
        </section>

        <section className="settings" aria-labelledby="settings-title">
          <h2 id="settings-title">Settings</h2>
          <p>
            Stored only on this device. No account, no cloud, no analytics. A session counts when a recording or a timer runs to the end.
          </p>
          <p>Questions, bugs, or a voice you’d like added? Write to us.</p>
          <p className="links">
            <FeedbackButton />
            <a href="/credits" onClick={follow}>Credits &amp; licenses</a>
            <a href="/privacy.html">Privacy policy</a>
            <a href="/support.html">Support</a>
            {history.length > 0 && (
              <button type="button" className="quiet reset" onClick={() => ask.current?.showModal()}>
                Clear my history
              </button>
            )}
          </p>
        </section>
      </div>

      <dialog
        ref={ask}
        className="ask"
        aria-labelledby="ask-title"
        onClose={(e) => {
          if (e.currentTarget.returnValue === 'clear') resetHistory();
          e.currentTarget.returnValue = '';
        }}
      >
        <form method="dialog">
          <h2 id="ask-title">Clear all sessions, minutes, and your streak?</h2>
          <p>This cannot be undone.</p>
          <button className="start" value="keep">
            Keep them
          </button>
          <button className="quiet" value="clear">
            Clear everything
          </button>
        </form>
      </dialog>
    </>
  );
}
