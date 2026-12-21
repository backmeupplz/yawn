import {
  AudioLines,
  Check,
  CloudRain,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  VolumeX,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { formatDurationLabel } from '../lib/format';
import { useTimer } from '../state/TimerContext';
import type { AmbientKey } from '../types';

const PRESETS = [5, 10, 15, 20, 30, 45];
const INTERVALS = [5, 10, 15, 20, 30];

const AMBIENTS: { key: AmbientKey; label: string; icon: LucideIcon }[] = [
  { key: 'none', label: 'Silence', icon: VolumeX },
  { key: 'rain', label: 'Rain', icon: CloudRain },
  { key: 'ocean', label: 'Ocean', icon: Waves },
  { key: 'hum', label: 'Brown noise', icon: AudioLines },
];

function ambientLabel(key: AmbientKey): string {
  return AMBIENTS.find((a) => a.key === key)?.label ?? 'Silence';
}

function Switch({
  checked,
  onChange,
  labelledBy,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  labelledBy: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-knob" aria-hidden="true" />
    </button>
  );
}

export function TimerPanel() {
  const timer = useTimer();
  const { settings, status, durationSec, displayTime, progress } = timer;

  if (status === 'running' || status === 'paused') {
    const running = status === 'running';
    const metaParts = [
      ambientLabel(timer.settings.ambient),
      settings.intervalBell ? `bell every ${settings.intervalMinutes} min` : 'no interval bells',
      settings.endBell ? 'closing bell on' : 'closing bell off',
    ];
    return (
      <section className={`timer-live ${running ? 'is-running' : 'is-paused'}`} aria-label="Unguided meditation timer">
        <div className="timer-live-head">
          <p className="timer-mode">Unguided meditation · {formatDurationLabel(durationSec)}</p>
          <h2 className="display-2">{running ? 'Sit with the timer.' : 'Timer paused.'}</h2>
        </div>

        <div className="timer-clock">
          <span className="timer-time">{displayTime}</span>
          <span className="timer-caption">{running ? 'remaining' : 'paused'}</span>
        </div>
        <div className="timer-progress" role="progressbar" aria-label="Timer progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }} />
        </div>

        <div className="timer-live-controls">
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => (running ? timer.pause() : timer.resume())}
            aria-label={running ? 'Pause timer' : 'Resume timer'}
          >
            {running ? <Pause size={16} fill="currentColor" strokeWidth={0} /> : <Play size={16} fill="currentColor" strokeWidth={0} />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={timer.addFive}>
            <Plus size={16} /> 5 min
          </button>
          <button type="button" className="btn btn--quiet" onClick={timer.reset}>
            End timer
          </button>
        </div>

        <p className="timer-live-meta">{metaParts.join(' · ')}</p>
        <p className="timer-soft-note">
          Nothing to achieve. When the mind wanders, notice, and come back to the next breath.
        </p>
      </section>
    );
  }

  if (status === 'finished') {
    return (
      <section className="timer-live timer-finished" aria-label="Timer complete">
        <span className="timer-done-mark" aria-hidden="true">
          <Check size={22} strokeWidth={2.2} />
        </span>
        <h2 className="display-2">Session complete</h2>
        <p className="timer-finished-copy">
          {formatDurationLabel(durationSec)} of quiet, saved to your practice. Stay a little longer if you
          like, or carry on with your day.
        </p>
        <div className="timer-live-controls">
          <button type="button" className="btn btn--accent btn--lg" onClick={timer.start}>
            <RotateCcw size={16} /> Sit again
          </button>
          <button type="button" className="btn btn--ghost" onClick={timer.reset}>
            Done
          </button>
        </div>
        <span className="sr-only" role="status">
          Meditation timer complete.
        </span>
      </section>
    );
  }

  const minutes = settings.minutes;
  const bellSummary = [
    'Opening bell',
    settings.intervalBell ? `bell every ${settings.intervalMinutes} min` : null,
    settings.endBell ? 'closing bell' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const dec = () => timer.setMinutes(Math.max(1, minutes - 1));
  const inc = () => timer.setMinutes(Math.min(120, minutes + 1));

  return (
    <section className="timer-idle" aria-label="Set up your unguided meditation">
      <div className="timer-form">
        <h2 className="display-2">Meditation timer</h2>
        <p className="timer-lede">
          No voice and no script. Choose a length, add a soundscape if it helps, and let the bells mark the
          beginning and the end.
        </p>

        <div className="timer-field">
          <div className="timer-field-head">
            <span className="field-label" id="timer-duration-label">Duration</span>
            <span className="field-hint">1–120 minutes</span>
          </div>
          <div className="chip-row" role="group" aria-labelledby="timer-duration-label">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${minutes === m ? 'is-active' : ''}`}
                onClick={() => timer.setMinutes(m)}
                aria-pressed={minutes === m}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className="timer-stepper">
            <button type="button" className="stepper-btn" onClick={dec} aria-label="Decrease minutes" disabled={minutes <= 1}>
              <Minus size={15} />
            </button>
            <span className="timer-stepper-value" aria-live="polite">
              {minutes} <small>min</small>
            </span>
            <button type="button" className="stepper-btn" onClick={inc} aria-label="Increase minutes" disabled={minutes >= 120}>
              <Plus size={15} />
            </button>
          </div>
        </div>

        <div className="timer-field">
          <div className="timer-field-head">
            <span className="field-label" id="timer-sound-label">Soundscape</span>
            <span className="field-hint">Loops under the timer</span>
          </div>
          <div className="ambient-grid" role="group" aria-labelledby="timer-sound-label">
            {AMBIENTS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={`ambient-btn ${settings.ambient === key ? 'is-active' : ''}`}
                onClick={() => timer.setAmbient(key)}
                aria-pressed={settings.ambient === key}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="timer-field timer-field--switches">
          <div className="switch-row">
            <div className="switch-copy">
              <span className="switch-title" id="interval-bell-label">Interval bell</span>
              <span className="switch-desc">A soft chime to mark the passing time.</span>
            </div>
            <div className="switch-controls">
              <label className="select-wrap">
                <span className="sr-only">Interval bell frequency</span>
                <select
                  value={settings.intervalMinutes}
                  onChange={(e) => timer.setIntervalMinutes(Number(e.target.value))}
                  disabled={!settings.intervalBell}
                >
                  {INTERVALS.map((m) => (
                    <option key={m} value={m}>
                      Every {m} min
                    </option>
                  ))}
                </select>
              </label>
              <Switch
                checked={settings.intervalBell}
                onChange={timer.setIntervalBell}
                labelledBy="interval-bell-label"
              />
            </div>
          </div>
          <div className="switch-row">
            <div className="switch-copy">
              <span className="switch-title" id="end-bell-label">Closing bell</span>
              <span className="switch-desc">A gentle double chime when the timer ends.</span>
            </div>
            <div className="switch-controls">
              <Switch checked={settings.endBell} onChange={timer.setEndBell} labelledBy="end-bell-label" />
            </div>
          </div>
        </div>

        <button type="button" className="btn btn--accent btn--lg timer-start" onClick={timer.start}>
          <Play size={16} fill="currentColor" strokeWidth={0} />
          Begin {minutes}-minute sit
        </button>
        <p className="timer-summary-line">
          {minutes} min · {ambientLabel(settings.ambient)} · {bellSummary}
        </p>
      </div>
    </section>
  );
}
