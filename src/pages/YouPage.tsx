import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Moon, Sun, Timer as TimerIcon, Trash2 } from 'lucide-react';
import { FeedbackButton } from '../components/FeedbackButton';
import { PILLARS } from '../data/pillars';
import type { Theme } from '../hooks/useTheme';
import { formatDurationLabel, formatMinutes } from '../lib/format';
import {
  computeStreak,
  formatSessionTime,
  minutesThisWeek,
  recentSessions,
  totalMinutes,
  weekBuckets,
} from '../lib/progress';
import { useProgress } from '../state/ProgressContext';
import type { Pillar, View } from '../types';

export function YouPage({
  navigate,
  theme,
  toggleTheme,
}: {
  navigate: (view: View) => void;
  theme: Theme;
  toggleTheme: () => void;
}) {
  const { history, resetHistory } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const now = new Date();

  const total = totalMinutes(history);
  const streak = computeStreak(history, now);
  const weekMinutes = minutesThisWeek(history, now);
  const buckets = weekBuckets(history, now);
  const maxMinutes = Math.max(1, ...buckets.map((b) => b.minutes));
  const recent = recentSessions(history, 10);

  return (
    <div className="page page--you">
      <header className="page-head">
        <h1 className="display">Your practice</h1>
        <p className="lede">
          Stored only on this device. No account, no cloud, no analytics. A session counts when a recording
          or timer runs to the end.
        </p>
      </header>

      <section className="practice-summary" aria-label="Practice totals">
        <div className="summary-item">
          <span className="stat-value">{formatMinutes(total)}</span>
          <span className="summary-label">practiced all time</span>
        </div>
        <div className="summary-item">
          <span className="stat-value">
            {streak} <small>{streak === 1 ? 'day' : 'days'}</small>
          </span>
          <span className="summary-label">current streak</span>
        </div>
        <div className="summary-item">
          <span className="stat-value">{history.length}</span>
          <span className="summary-label">{history.length === 1 ? 'session completed' : 'sessions completed'}</span>
        </div>
      </section>

      <div className="you-grid">
        <section className="block week-block" aria-labelledby="week-heading">
          <div className="block-head">
            <h2 id="week-heading" className="section-title">This week</h2>
            <span className="section-count">{formatMinutes(weekMinutes)}</span>
          </div>
          <div
            className="week-chart"
            role="img"
            aria-label={`Minutes practiced each day this week: ${buckets
              .map((b) => `${new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(b.date)} ${Math.round(b.minutes)} minutes`)
              .join(', ')}`}
          >
            {buckets.map((b) => (
              <div key={b.key} className={`week-col ${b.isToday ? 'is-today' : ''}`}>
                <div className="week-bar-track">
                  {b.minutes > 0 && (
                    <span className="week-bar" style={{ height: `${Math.max(6, Math.round((b.minutes / maxMinutes) * 100))}%` }} />
                  )}
                </div>
                <span className="week-day">{b.label}</span>
                <span className="week-value">{b.minutes > 0 ? `${Math.round(b.minutes)}m` : '–'}</span>
              </div>
            ))}
          </div>
          <p className="week-note">A session is a full recording or a completed timer.</p>
        </section>

        <section className="block settings-block" aria-labelledby="settings-heading">
          <div className="block-head">
            <h2 id="settings-heading" className="section-title">Settings</h2>
          </div>

          <div className="setting-row">
            <div>
              <span className="setting-title">Send feedback</span>
              <span className="setting-desc">Questions, bugs, or a voice you’d like added.</span>
            </div>
            <FeedbackButton />
          </div>

          <div className="setting-row">
            <div>
              <span className="setting-title">Appearance</span>
              <span className="setting-desc">Dark is easier on the eyes at night.</span>
            </div>
            <div className="theme-seg" role="group" aria-label="Appearance">
              <button
                type="button"
                className={`theme-seg-btn ${theme === 'light' ? 'is-active' : ''}`}
                onClick={() => theme !== 'light' && toggleTheme()}
                aria-pressed={theme === 'light'}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                className={`theme-seg-btn ${theme === 'dark' ? 'is-active' : ''}`}
                onClick={() => theme !== 'dark' && toggleTheme()}
                aria-pressed={theme === 'dark'}
              >
                <Moon size={14} /> Dark
              </button>
            </div>
          </div>

          <button type="button" className="setting-link" onClick={() => navigate('credits')}>
            <span className="setting-link-copy">
              <span className="setting-title">Credits &amp; licenses</span>
              <span className="setting-desc">Every recording, voice, script, sound, and font behind Yawn.</span>
            </span>
            <ArrowUpRight size={16} />
          </button>

          <div className="setting-row setting-row--reset">
            <div>
              <span className="setting-title">Practice history</span>
              <span className="setting-desc">
                {history.length
                  ? `${history.length} ${history.length === 1 ? 'session' : 'sessions'} stored on this device.`
                  : 'Nothing stored yet.'}
              </span>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => setConfirmReset(true)}
                disabled={!history.length}
              >
                <Trash2 size={14} /> Reset
              </button>
            ) : null}
          </div>
          {confirmReset && (
            <div className="reset-confirm" role="alertdialog" aria-label="Confirm resetting history">
              <p>Clear all sessions, minutes, and your streak? This cannot be undone.</p>
              <div className="reset-confirm-actions">
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmReset(false)}>
                  Keep my data
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={() => {
                    resetHistory();
                    setConfirmReset(false);
                  }}
                >
                  Reset everything
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="block recent-block" aria-labelledby="recent-heading">
        <div className="block-head">
          <h2 id="recent-heading" className="section-title">Recent sessions</h2>
          {recent.length > 0 && <span className="section-count">{recent.length} shown</span>}
        </div>

        {recent.length === 0 ? (
          <div className="empty-state">
            <div>
              <h3>No sessions yet.</h3>
              <p>Finish a recording or timer and it will be listed here, privately, on this device.</p>
            </div>
            <button type="button" className="btn btn--accent" onClick={() => navigate('meditation')}>
              Find a practice <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <ul className="session-list">
            {recent.map((entry) => {
              const pillar = entry.pillar as Pillar;
              const meta = PILLARS[pillar];
              return (
                <li key={entry.id} className={`session-row pillar-${pillar}`}>
                  <span className="session-main">
                    <span className="session-title">{entry.title}</span>
                    <span className="session-sub">
                      {entry.kind === 'timer' && <TimerIcon size={12} />}
                      {meta.name} · {formatSessionTime(entry.completedAt, now)}
                    </span>
                  </span>
                  <span className="session-duration">{formatDurationLabel(entry.durationSec)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
