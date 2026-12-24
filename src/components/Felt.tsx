import { t } from '../lib/i18n';
import { formatSessionTime, titleOf } from '../lib/progress';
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
      <h2 id="felt-title">{t('you.felt')}</h2>
      {rated.length ? (
        <>
          <p>{t('you.felt_latest', { n: rated.length })}</p>
          <div className="felt-chart" style={{ gridTemplateColumns: `auto repeat(${SHOWN}, minmax(0, 1fr)) auto` }}>
            {ROWS.map((row, y) => (
              <div key={row} className="felt-row" style={{ gridRow: y + 1 }}>
                <span>{FEELINGS[row]}</span>
                <b>{rated.filter((entry) => entry.feeling === row).length}</b>
              </div>
            ))}
            <ol>
              {rated.map((entry, x) => {
                const what = `${FEELINGS[entry.feeling!]}: ${titleOf(entry)}, ${formatSessionTime(entry.completedAt)}`;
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
        <p>{t('you.felt_none')}</p>
      )}
    </section>
  );
}
