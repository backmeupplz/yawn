import { PILLARS } from '../data/pillars';
import type { Pillar } from '../types';

export function PillarHeader({ pillar }: { pillar: Pillar }) {
  const meta = PILLARS[pillar];
  return (
    <header className="page-head">
      <h1 className="display">{meta.name}</h1>
      <p className="lede">{meta.summary}</p>
    </header>
  );
}

export function PillarFootnote({ pillar }: { pillar: Pillar }) {
  return <p className="pillar-footnote">{PILLARS[pillar].footnote}</p>;
}
