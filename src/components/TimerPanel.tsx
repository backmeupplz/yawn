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

function TimerRing({ progress, time, caption }: { progress: number; time: string; caption: string }) {
  const r = 138;
  const c = 2 * Math.PI * r;
  return (
    <div className="timer-stage">
      <span className="timer-halo timer-halo--one" aria-hidden="true" />
      <span className="timer-halo timer-halo--two" aria-hidden="true" />
      <svg className="timer-ring" viewBox="0 0 320 320" role="img" aria-label={`${time} remaining. ${caption}`}>
        <circle cx="160" cy="160" r={r} className="timer-ring-track" />
        <circle
          cx="160"
          cy="160"
          r={r}
          className="timer-ring-progress"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, progress)))}
          strokeLinecap="round"
          transform="rotate(-90 160 160)"
        />
      </svg>
      <div className="timer-center">
        <span className="timer-time">{time}</span>
        <span className="timer-caption">{caption}</span>
      </div>
    </div>
  );
}

export function TimerPanel() {
  const timer = useTimer();
  const { settings, status, durationSec, displayTime, progress } = timer;

  if (status === 'running' || status === 'paused') {
    const running = status === 'running';
    const caption = running ? 'remaining' : 'paused';
    return (
      <section className={`timer-live ${running ? 'is-running' : 'is-paused'}`} aria-label="Unguided meditation timer">
        <div className="timer-live-head">
          <p className="eyebrow">Unguided meditation</p>
          <h2 className="display-2">
            {running ? (
              <>Let the timer <em>hold the space</em>.</>
            ) : (
              <>Paused. <em>Take your time.</em></>
            )}
          </h2>
        </div>

        <TimerRing progress={progress} time={displayTime} caption={caption} />

        <div className="timer-live-controls">
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => (running ? timer.pause() : timer.resume())}
            aria-label={running ? 'Pause timer' : 'Resume timer'}
          >
            {running ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={timer.addFive}>
            <Plus size={17} /> 5 min
          </button>
          <button type="button" className="btn btn--quiet" onClick={timer.reset}>
            End timer
          </button>
        </div>

        <ul className="timer-live-meta" aria-label="Timer settings">
          <li>{ambientLabel(timer.settings.ambient)}</li>
          <li>{settings.intervalBell ? `Bell every ${settings.intervalMinutes} min` : 'No interval bells'}</li>
          <li>{settings.endBell ? 'Closing bell on' : 'Closing bell off'}</li>
        </ul>
        <p className="timer-soft-note">
          Nothing to achieve. When the mind wanders, notice, and come back to the next breath.
        </p>
      </section>
    );
  }

  if (status === 'finished') {
    return (
      <section className="timer-live timer-finished" aria-label="Timer complete">
        <div className="timer-done-mark" aria-hidden="true">
          <Check size={30} strokeWidth={2.2} />
        </div>
        <p className="eyebrow">Timer complete</p>
        <h2 className="display-2">
          That was <em>yours</em>.
        </h2>
        <p className="timer-finished-copy">
          {formatDurationLabel(durationSec)} of quiet, logged to your practice. Stay a little longer if
          you like, or carry on with your day.
        </p>
        <div className="timer-live-controls">
          <button type="button" className="btn btn--accent btn--lg" onClick={timer.start}>
            <RotateCcw size={18} /> Sit again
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
        <p className="eyebrow">Unguided timer</p>
        <h2 className="display-2">
          Sit for <em>as long as you like</em>.
        </h2>
        <p className="timer-lede">
          No voice, no script. Choose a length, add a little sound if it helps, and let the bells mark
          the beginning and the end.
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
              <Minus size={16} />
            </button>
            <span className="timer-stepper-value" aria-live="polite">
              {minutes} <small>min</small>
            </span>
            <button type="button" className="stepper-btn" onClick={inc} aria-label="Increase minutes" disabled={minutes >= 120}>
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="timer-field">
          <div className="timer-field-head">
            <span className="field-label" id="timer-sound-label">Soundscape</span>
            <span className="field-hint">Loops gently under the timer</span>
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
                <Icon size={19} strokeWidth={1.9} />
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
          <Play size={18} fill="currentColor" strokeWidth={0} />
          Begin {minutes}-minute sit
        </button>
      </div>

      <aside className="timer-preview" aria-label="Timer summary">
        <span className="eyebrow">Your sit</span>
        <div className="timer-preview-ring">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            <circle cx="120" cy="120" r="100" className="timer-ring-track" />
            <circle cx="120" cy="120" r="116" className="timer-preview-dash" />
          </svg>
          <div className="timer-preview-center">
            <span className="timer-preview-time">{displayTime}</span>
            <span className="timer-preview-unit">minutes of quiet</span>
          </div>
        </div>
        <dl className="timer-summary">
          <div>
            <dt>Guidance</dt>
            <dd>Just you</dd>
          </div>
          <div>
            <dt>Sound</dt>
            <dd>{ambientLabel(settings.ambient)}</dd>
          </div>
          <div>
            <dt>Bells</dt>
            <dd>{bellSummary}</dd>
          </div>
        </dl>
        <p className="timer-preview-note">
          Sit or lie down. Keep the screen on if you want the ring; lock it if you don’t.
        </p>
      </aside>
    </section>
  );
}
