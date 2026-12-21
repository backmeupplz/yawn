import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Flame,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Timer as TimerIcon,
  Trash2,
} from 'lucide-react';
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
      <header className="pillar-head">
        <p className="eyebrow">Your practice</p>
        <h1 className="display">
          Small pauses, <em>quietly counted</em>.
        </h1>
        <p className="lede">
          Your sessions and streak live only on this device — no account, no cloud, no tracking. A
          session counts when a recording or timer runs to the end.
        </p>
      </header>

      <section className="stat-grid" aria-label="Practice totals">
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true"><Clock3 size={19} /></span>
          <span className="stat-value">{formatMinutes(total)}</span>
          <span className="stat-label">practiced all time</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true"><Flame size={19} /></span>
          <span className="stat-value">
            {streak} <small>{streak === 1 ? 'day' : 'days'}</small>
          </span>
          <span className="stat-label">current streak</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true"><CheckCircle2 size={19} /></span>
          <span className="stat-value">{history.length}</span>
          <span className="stat-label">{history.length === 1 ? 'session completed' : 'sessions completed'}</span>
        </div>
      </section>

      <div className="you-grid">
        <section className="panel week-panel" aria-labelledby="week-heading">
          <div className="panel-head">
            <div>
              <p className="eyebrow">This week</p>
              <h2 id="week-heading" className="display-2">
                Your <em>week</em>
              </h2>
            </div>
            <span className="panel-aside">{formatMinutes(weekMinutes)}</span>
          </div>
          <div className="week-chart" role="img" aria-label={`Minutes practiced each day this week: ${buckets.map((b) => `${new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(b.date)} ${Math.round(b.minutes)} minutes`).join(', ')}`}>
            {buckets.map((b) => (
              <div key={b.key} className={`week-col ${b.isToday ? 'is-today' : ''}`}>
                <div className="week-bar-track">
                  {b.minutes > 0 && (
                    <span
                      className="week-bar"
                      style={{ height: `${Math.max(9, Math.round((b.minutes / maxMinutes) * 100))}%` }}
                    />
                  )}
                </div>
                <span className="week-day">{b.label}</span>
                <span className="week-value">{b.minutes > 0 ? `${Math.round(b.minutes)}m` : '·'}</span>
              </div>
            ))}
          </div>
          <p className="week-note">A session is a full recording or a completed timer — not minutes opened and closed.</p>
        </section>

        <section className="panel settings-panel" aria-labelledby="settings-heading">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Settings</p>
              <h2 id="settings-heading" className="display-2">
                Make it <em>yours</em>.
              </h2>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <span className="setting-title">Appearance</span>
              <span className="setting-desc">Dusk is easier on the eyes at night.</span>
            </div>
            <div className="theme-seg" role="group" aria-label="Appearance">
              <button
                type="button"
                className={`theme-seg-btn ${theme === 'light' ? 'is-active' : ''}`}
                onClick={() => theme !== 'light' && toggleTheme()}
                aria-pressed={theme === 'light'}
              >
                <Sun size={15} /> Light
              </button>
              <button
                type="button"
                className={`theme-seg-btn ${theme === 'dark' ? 'is-active' : ''}`}
                onClick={() => theme !== 'dark' && toggleTheme()}
                aria-pressed={theme === 'dark'}
              >
                <Moon size={15} /> Dusk
              </button>
            </div>
          </div>

          <button type="button" className="setting-link" onClick={() => navigate('credits')}>
            <span className="setting-icon" aria-hidden="true"><ShieldCheck size={18} /></span>
            <span className="setting-link-copy">
              <span className="setting-title">Credits &amp; licenses</span>
              <span className="setting-desc">Every voice, script, sound, and font behind Yawn.</span>
            </span>
            <ArrowUpRight size={17} />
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
                <Trash2 size={15} /> Reset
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
                  <RotateCcw size={15} /> Reset everything
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="panel recent-panel" aria-labelledby="recent-heading">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Recent sessions</p>
            <h2 id="recent-heading" className="display-2">
              Recently <em>rested</em>
            </h2>
          </div>
          {recent.length > 0 && <span className="panel-aside">{recent.length} shown</span>}
        </div>

        {recent.length === 0 ? (
          <div className="empty-state">
            <span className="empty-mark" aria-hidden="true">
              <Moon size={24} strokeWidth={1.7} />
            </span>
            <div>
              <h3>Your first pause will appear here.</h3>
              <p>Finish any recording or timer and it will be added to this list, privately, on this device.</p>
            </div>
            <button type="button" className="btn btn--accent" onClick={() => navigate('meditation')}>
              Find a practice <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <ul className="session-list">
            {recent.map((entry) => {
              const pillar = entry.pillar as Pillar;
              const meta = PILLARS[pillar];
              return (
                <li key={entry.id} className={`session-row pillar-${pillar}`}>
                  <span className="session-dot" aria-hidden="true" />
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
