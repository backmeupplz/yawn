import type { ReactNode } from 'react';
import { PILLARS } from '../data/pillars';
import type { Pillar } from '../types';

export function PillarHeader({ pillar, extra }: { pillar: Pillar; extra?: ReactNode }) {
  const meta = PILLARS[pillar];
  return (
    <header className="pillar-head">
      <p className="eyebrow">{meta.kicker}</p>
      <h1 className="display">
        {meta.titleLead} <em>{meta.titleEm}</em>
      </h1>
      <p className="lede">{meta.blurb}</p>
      {extra}
    </header>
  );
}

export function StepsRow({ pillar, heading }: { pillar: Pillar; heading?: string }) {
  const meta = PILLARS[pillar];
  return (
    <section className="steps-section" aria-label={meta.stepsTitle}>
      <div className="section-head section-head--tight">
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="display-2">{heading ?? meta.stepsTitle}</h2>
        </div>
      </div>
      <ol className={`steps-row steps-row--${meta.steps.length}`}>
        {meta.steps.map((step, i) => (
          <li key={step.title} className="step-card">
            <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PillarFootnote({ pillar }: { pillar: Pillar }) {
  const text = PILLARS[pillar].footnote;
  if (!text) return null;
  return <p className="pillar-footnote">{text}</p>;
}
