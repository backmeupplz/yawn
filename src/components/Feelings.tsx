import { t } from '../lib/i18n';
import { useProgress } from '../state/ProgressContext';
import type { Feeling, HistoryEntry } from '../types';

export const FEELINGS: Record<Feeling, string> = { bad: t('feel.bad'), ok: t('feel.ok'), great: t('feel.great') };

/** Asks how a session felt. Pressing the same answer again takes it back. */
export function Feelings({ entry }: { entry: HistoryEntry }) {
  const { rateSession } = useProgress();
  return (
    <div className="feelings" role="group" aria-label={t('feel.ask')}>
      {(Object.keys(FEELINGS) as Feeling[]).map((id) => (
        <button key={id} type="button" aria-pressed={entry.feeling === id} onClick={() => rateSession(entry.id, entry.feeling === id ? undefined : id)}>
          {FEELINGS[id]}
        </button>
      ))}
    </div>
  );
}
