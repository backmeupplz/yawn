import type { Pillar, Track } from '../types';

interface ArtProps {
  pillar: Pillar;
  variant?: number;
  className?: string;
}

/** Deterministic cover selection per recording. */
export function artVariant(track: Pick<Track, 'pillar' | 'order'>): number {
  const count = track.pillar === 'hypnosis' ? 5 : 4;
  return (((track.order - 1) % count) + count) % count;
}

/**
 * Flat, two-tone cover art. No gradients, glows, grain or animation: solid
 * shapes on solid colour, composed to sit inside a square sleeve.
 */
export function PillarArt({ pillar, variant = 0, className = '' }: ArtProps) {
  const count = pillar === 'hypnosis' ? 5 : 4;
  const v = ((variant % count) + count) % count;
  return (
    <div className={`art art--${pillar} art--v${v} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className="art-svg">
        {pillar === 'nsdr' && <NsdrCover v={v} />}
        {pillar === 'meditation' && <MeditationCover v={v} />}
        {pillar === 'hypnosis' && <HypnosisCover v={v} />}
      </svg>
    </div>
  );
}

/* NSDR — terracotta, cream, dark brown */
function NsdrCover({ v }: { v: number }) {
  const clay = '#B55A37';
  const clayDark = '#74351E';
  const clayDeep = '#4F2413';
  const cream = '#F2E6D2';
  const peach = '#D99570';

  if (v === 0) {
    return (
      <>
        <rect width="400" height="400" fill={clay} />
        <circle cx="200" cy="164" r="84" fill={cream} />
        <path d="M0 278c72-22 128-24 190-8 68 18 132 12 210-10v140H0Z" fill={clayDark} />
        <path d="M0 328c80-16 150-10 224 2 62 10 118 6 176-8v78H0Z" fill={clayDeep} />
        <path d="M74 260c9-7 18-7 27 0M108 270c8-6 16-6 24 0" stroke={peach} strokeWidth="4" strokeLinecap="round" fill="none" />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <rect width="400" height="400" fill="#E9D9C1" />
        <circle cx="262" cy="130" r="68" fill={clay} />
        <g fill="none" stroke={clayDark} strokeWidth="5">
          <circle cx="118" cy="330" r="72" />
          <circle cx="118" cy="330" r="126" />
          <circle cx="118" cy="330" r="180" stroke={clay} />
          <circle cx="118" cy="330" r="234" stroke={peach} />
        </g>
        <circle cx="118" cy="330" r="26" fill={clayDark} />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <rect width="400" height="400" fill={clayDark} />
        <circle cx="286" cy="118" r="46" fill={cream} />
        <circle cx="214" cy="118" r="32" fill={clay} />
        <path d="M0 248c68-30 126-32 186-10 60 22 118 22 214-6v168H0Z" fill={clay} />
        <path d="M0 320c82-18 142-12 208 4 64 16 122 10 192-8v84H0Z" fill={clayDeep} />
        <rect x="0" y="244" width="400" height="5" fill={peach} />
      </>
    );
  }
  return (
    <>
      <rect width="400" height="400" fill={peach} />
      <circle cx="200" cy="132" r="92" fill={cream} />
      <path d="M0 214h400v38H0zM0 272h400v52H0zM0 344h400v56H0z" fill={clay} />
      <path d="M0 272h400v18H0z" fill={clayDark} />
      <circle cx="200" cy="132" r="52" fill={clay} />
    </>
  );
}

/* Meditation — sage, moss, cream */
function MeditationCover({ v }: { v: number }) {
  const sage = '#B9CCB8';
  const pale = '#E7E9DB';
  const moss = '#335B47';
  const mid = '#7FA28A';
  const cream = '#F3F1E4';

  if (v === 0) {
    return (
      <>
        <rect width="400" height="400" fill={sage} />
        <g fill="none" stroke={moss}>
          <circle cx="200" cy="200" r="36" strokeWidth="6" />
          <circle cx="200" cy="200" r="76" strokeWidth="4" />
          <circle cx="200" cy="200" r="118" strokeWidth="3" opacity="0.7" />
          <circle cx="200" cy="200" r="160" strokeWidth="2" opacity="0.45" />
        </g>
        <circle cx="200" cy="200" r="14" fill={moss} />
        <circle cx="62" cy="70" r="9" fill={cream} />
        <circle cx="338" cy="330" r="12" fill={mid} />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <rect width="400" height="400" fill={pale} />
        <circle cx="290" cy="110" r="46" fill={mid} />
        <path d="M48 372C56 250 138 148 286 96c-2 132-86 238-214 290Z" fill={moss} />
        <path d="M286 96C224 168 154 250 76 372" stroke={sage} strokeWidth="4" fill="none" />
        <path d="M248 372c14-74 62-124 142-148-12 68-58 122-104 158Z" fill={moss} />
        <path d="M154 372c16-62 52-106 112-132-18 58-52 104-84 138Z" fill={mid} />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <rect width="400" height="400" fill={moss} />
        <g fill="none" stroke={cream}>
          <ellipse cx="200" cy="200" rx="36" ry="22" strokeWidth="5" />
          <ellipse cx="200" cy="200" rx="76" ry="46" strokeWidth="4" opacity="0.8" />
          <ellipse cx="200" cy="200" rx="118" ry="70" strokeWidth="3" opacity="0.6" />
          <ellipse cx="200" cy="200" rx="160" ry="94" strokeWidth="2" opacity="0.4" />
        </g>
        <circle cx="200" cy="200" r="15" fill={cream} />
        <circle cx="64" cy="76" r="8" fill={mid} />
        <circle cx="336" cy="324" r="6" fill={mid} />
      </>
    );
  }
  return (
    <>
      <rect width="400" height="400" fill={sage} />
      <circle cx="286" cy="110" r="42" fill={cream} />
      <path d="M70 400C58 286 80 180 128 100c34 102 22 208 2 300Z" fill={moss} />
      <path d="M152 400c-14-122 10-224 66-292 28 112 6 218-24 292Z" fill={moss} opacity="0.8" />
      <path d="M244 400c0-94 26-166 84-206 4 88-20 160-48 206Z" fill={mid} />
      <path d="M322 400c4-56 22-102 54-130 6 52-10 98-28 130Z" fill={moss} opacity="0.6" />
      <path d="M100 390c2-82 12-154 28-230M186 390c6-98 18-182 34-268" stroke={cream} strokeWidth="3" fill="none" opacity="0.6" />
    </>
  );
}

/* Hypnosis — indigo, pale lilac, cream */
function HypnosisCover({ v }: { v: number }) {
  const deep = '#1F1F48';
  const iris = '#4E4C8C';
  const mid = '#8C8AC8';
  const pale = '#D3D1EC';
  const cream = '#F1EFFA';
  const sky = '#39386F';

  if (v === 0) {
    return (
      <>
        <rect width="400" height="400" fill={sky} />
        <g fill="none" stroke={pale}>
          <ellipse cx="200" cy="200" rx="34" ry="22" strokeWidth="5" />
          <ellipse cx="200" cy="200" rx="66" ry="42" strokeWidth="4" transform="rotate(-5 200 200)" opacity="0.9" />
          <ellipse cx="200" cy="200" rx="98" ry="62" strokeWidth="3.5" transform="rotate(-10 200 200)" opacity="0.72" />
          <ellipse cx="200" cy="200" rx="130" ry="82" strokeWidth="3" transform="rotate(-15 200 200)" opacity="0.52" />
          <ellipse cx="200" cy="200" rx="162" ry="102" strokeWidth="2" transform="rotate(-20 200 200)" opacity="0.34" />
        </g>
        <circle cx="200" cy="200" r="13" fill={cream} />
        <path d="M62 92l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill={pale} opacity="0.8" />
        <circle cx="336" cy="312" r="6" fill={pale} opacity="0.6" />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <rect width="400" height="400" fill={deep} />
        <circle cx="260" cy="136" r="72" fill={pale} />
        <circle cx="294" cy="112" r="62" fill={deep} />
        <circle cx="86" cy="286" r="26" fill={mid} />
        <circle cx="100" cy="274" r="26" fill={deep} />
        <circle cx="190" cy="322" r="15" fill={mid} opacity="0.85" />
        <circle cx="200" cy="314" r="15" fill={deep} />
        <circle cx="110" cy="110" r="7" fill={pale} opacity="0.85" />
        <circle cx="322" cy="292" r="4" fill={pale} opacity="0.7" />
        <circle cx="60" cy="176" r="4" fill={pale} opacity="0.5" />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <rect width="400" height="400" fill={iris} />
        <g fill="none" stroke={cream}>
          <rect x="162" y="162" width="76" height="76" rx="18" strokeWidth="5" />
          <rect x="124" y="128" width="152" height="144" rx="34" strokeWidth="4" opacity="0.82" transform="rotate(4 200 200)" />
          <rect x="86" y="94" width="228" height="212" rx="50" strokeWidth="3" opacity="0.58" transform="rotate(8 200 200)" />
          <rect x="48" y="60" width="304" height="280" rx="66" strokeWidth="2.5" opacity="0.38" transform="rotate(12 200 200)" />
        </g>
        <circle cx="200" cy="200" r="11" fill={cream} />
      </>
    );
  }
  if (v === 3) {
    return (
      <>
        <rect width="400" height="400" fill={deep} />
        <g transform="rotate(-18 200 200)" fill="none">
          <ellipse cx="200" cy="200" rx="160" ry="54" stroke={pale} strokeWidth="3" opacity="0.45" />
          <ellipse cx="200" cy="200" rx="116" ry="36" stroke={pale} strokeWidth="4" opacity="0.8" />
        </g>
        <circle cx="200" cy="200" r="78" fill={mid} />
        <circle cx="172" cy="172" r="26" fill={pale} opacity="0.75" />
        <circle cx="322" cy="136" r="11" fill={cream} />
        <circle cx="84" cy="276" r="6" fill={pale} opacity="0.7" />
        <circle cx="320" cy="320" r="5" fill={pale} opacity="0.55" />
      </>
    );
  }
  return (
    <>
      <rect width="400" height="400" fill={sky} />
      <circle cx="264" cy="128" r="66" fill={pale} />
      <circle cx="296" cy="106" r="58" fill={sky} />
      <path d="M0 268c78-22 140-22 200-2 66 22 124 18 200-6v140H0Z" fill={iris} />
      <path d="M0 320c86-16 152-8 220 6 62 12 118 8 180-8v82H0Z" fill={deep} />
      <path d="M72 252c10-8 20-8 30 0M108 264c8-6 17-6 25 0" stroke={pale} strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
      <circle cx="86" cy="102" r="6" fill={pale} opacity="0.8" />
      <circle cx="352" cy="218" r="7" fill={pale} opacity="0.6" />
    </>
  );
}
