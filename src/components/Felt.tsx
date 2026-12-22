import { formatSessionTime } from '../lib/progress';
import { useProgress } from '../state/ProgressContext';
import type { Feeling } from '../types';
import { FEELINGS } from './Feelings';

const ROWS: Feeling[] = ['great', 'ok', 'bad'];
const SHOWN = 20;

/** How the latest sessions felt: one dot each, oldest first, higher for better. */
export function Felt() {
  const { history } = useProgress();
  const rated = history.filter((entry) => entry.feeling).slice(0, SHOWN).reverse();

  return (
    <section className="felt" aria-labelledby="felt-title">
      <h2 id="felt-title">How it felt</h2>
      {rated.length ? (
        <>
          <p>{rated.length === 1 ? 'Your latest answer.' : `Your latest ${rated.length} answers, oldest first.`}</p>
          <div className="felt-chart" style={{ gridTemplateColumns: `auto repeat(${SHOWN}, minmax(0, 1fr)) auto` }}>
            {ROWS.map((row, y) => (
              <div key={row} className="felt-row" style={{ gridRow: y + 1 }}>
                <span>{FEELINGS[row]}</span>
                <b>{rated.filter((entry) => entry.feeling === row).length}</b>
              </div>
            ))}
            <ol>
              {rated.map((entry, x) => {
                const what = `${FEELINGS[entry.feeling!]}: ${entry.title}, ${formatSessionTime(entry.completedAt)}`;
                return (
                  <li key={entry.id} title={what} style={{ gridRow: ROWS.indexOf(entry.feeling!) + 1, gridColumn: x + 2 }}>
                    <span className="sr">{what}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      ) : (
        <p>When a session ends, say whether it was bad, OK, or great. Your answers are charted here.</p>
      )}
    </section>
  );
}
