import { useProgress } from '../state/ProgressContext';
import type { Feeling, HistoryEntry } from '../types';

export const FEELINGS: Record<Feeling, string> = { bad: 'Bad', ok: 'OK', great: 'Great' };

/** Asks how a session felt. Pressing the same answer again takes it back. */
export function Feelings({ entry }: { entry: HistoryEntry }) {
  const { rateSession } = useProgress();
  return (
    <div className="feelings" role="group" aria-label="How did it feel?">
      {(Object.keys(FEELINGS) as Feeling[]).map((id) => (
        <button key={id} type="button" aria-pressed={entry.feeling === id} onClick={() => rateSession(entry.id, entry.feeling === id ? undefined : id)}>
          {FEELINGS[id]}
        </button>
      ))}
    </div>
  );
}
