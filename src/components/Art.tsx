import { useId } from 'react';
import type { Pillar, Track } from '../types';

interface ArtProps {
  pillar: Pillar;
  variant?: number;
  className?: string;
}

/** Deterministic cover-art selection per recording. Hypnosis has five scenes. */
export function artVariant(track: Pick<Track, 'pillar' | 'order'>): number {
  const count = track.pillar === 'hypnosis' ? 5 : 4;
  return (((track.order - 1) % count) + count) % count;
}

/**
 * Hand-built generative cover art. Each pillar has four slow, abstract
 * compositions; no external images, no licensing strings attached.
 */
export function PillarArt({ pillar, variant = 0, className = '' }: ArtProps) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${name}-${uid}`;
  const count = pillar === 'hypnosis' ? 5 : 4;
  const v = ((variant % count) + count) % count;

  return (
    <div className={`art art--${pillar} art--v${v} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="art-svg">
        {pillar === 'nsdr' && <NsdrArt v={v} id={id} />}
        {pillar === 'meditation' && <MeditationArt v={v} id={id} />}
        {pillar === 'hypnosis' && <HypnosisArt v={v} id={id} />}
      </svg>
      <span className="art-grain" />
    </div>
  );
}

function NsdrArt({ v, id }: { v: number; id: (n: string) => string }) {
  if (v === 0) {
    return (
      <>
        <defs>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F6CFB3" />
            <stop offset="0.55" stopColor="#E59A70" />
            <stop offset="1" stopColor="#C96B44" />
          </linearGradient>
          <linearGradient id={id('hillA')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#B85B37" />
            <stop offset="1" stopColor="#8E3E22" />
          </linearGradient>
          <linearGradient id={id('hillB')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8F3F22" />
            <stop offset="1" stopColor="#5F2815" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('sky')})`} />
        <g className="art-drift-slow">
          <circle cx="268" cy="118" r="122" fill="none" stroke="#FBE7D2" strokeOpacity="0.22" strokeWidth="1.2" />
          <circle cx="268" cy="118" r="94" fill="none" stroke="#FBE7D2" strokeOpacity="0.3" strokeWidth="1.2" />
          <circle cx="268" cy="118" r="68" fill="#FBE7D1" />
          <circle cx="268" cy="118" r="68" fill="none" stroke="#FFF4E6" strokeOpacity="0.6" strokeWidth="1" />
        </g>
        <path d="M0 236c54-22 104-30 154-14 48 15 84 4 130-12 42-15 82-11 116 2v88H0Z" fill={`url(#${id('hillA')})`} />
        <path d="M0 264c62-20 122-18 178-2 56 16 112 12 222-16v54H0Z" fill={`url(#${id('hillB')})`} />
        <path d="M40 186c8-6 16-6 24 0M60 196c6-5 13-5 19 0" stroke="#7C3A20" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <rect x="0" y="226" width="400" height="1" fill="#FFE7D1" opacity="0.35" />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F8DFC8" />
            <stop offset="0.6" stopColor="#E9A87F" />
            <stop offset="1" stopColor="#CF734B" />
          </linearGradient>
          <linearGradient id={id('arcs')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF3E5" stopOpacity="0.82" />
            <stop offset="1" stopColor="#F9D4B6" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <circle cx="326" cy="62" r="40" fill="#FFF0DD" opacity="0.85" />
        {[70, 118, 166, 214, 262, 310, 358].map((r, i) => (
          <circle key={r} cx="66" cy="298" r={r} fill="none" stroke={`url(#${id('arcs')})`} strokeWidth={i === 1 ? 2 : 1.2} opacity={1 - i * 0.11} />
        ))}
        <circle cx="66" cy="298" r="36" fill="#B85C38" />
        <path d="M236 182c10-7 20-7 30 0M262 194c8-6 16-6 24 0" stroke="#934323" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7" />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D88760" />
            <stop offset="0.55" stopColor="#B95C39" />
            <stop offset="1" stopColor="#74311B" />
          </linearGradient>
          <radialGradient id={id('glow')} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FFE7CB" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#F7C59E" stopOpacity="0.55" />
            <stop offset="1" stopColor="#F7C59E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <circle cx="252" cy="122" r="168" fill={`url(#${id('glow')})`} className="art-pulse-soft" />
        <circle cx="252" cy="122" r="52" fill="#FFEAD3" />
        <path d="M0 224c66-18 112-18 160-2 52 17 96 10 148-6 34-10 64-11 92-3v87H0Z" fill="#6F2F1A" opacity="0.92" />
        <path d="M0 254c74-16 136-12 196 4 58 15 124 8 204-14v56H0Z" fill="#4D1F11" />
        <ellipse cx="252" cy="226" rx="112" ry="7" fill="#FFD9B8" opacity="0.22" />
        <g fill="#FFE6CE" opacity="0.75">
          <circle cx="76" cy="58" r="1.6" />
          <circle cx="120" cy="88" r="1.2" />
          <circle cx="46" cy="114" r="1.1" />
          <circle cx="166" cy="42" r="1.3" />
        </g>
      </>
    );
  }
  return (
    <>
      <defs>
        <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7DCC6" />
          <stop offset="0.6" stopColor="#E9AB84" />
          <stop offset="1" stopColor="#D5845C" />
        </linearGradient>
        <linearGradient id={id('sun')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4E6" />
          <stop offset="1" stopColor="#F8CFAC" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id('bg')})`} />
      <circle cx="296" cy="96" r="54" fill={`url(#${id('sun')})`} />
      <circle cx="296" cy="96" r="78" fill="none" stroke="#FFF2E2" strokeOpacity="0.32" strokeWidth="1.2" />
      <path d="M0 188c54 0 68-42 124-42s76 46 138 46 76-28 138-28v136H0Z" fill="#D07B54" />
      <path d="M0 218c58 0 82-26 138-26s78 34 136 34 88-24 126-24v98H0Z" fill="#B75D38" />
      <path d="M0 250c66 0 92-18 148-18s82 24 132 24 84-14 120-14v58H0Z" fill="#8D3F23" />
      <path d="M0 276c72 0 106-10 166-10s92 16 234 2v32H0Z" fill="#632A16" />
      <path d="M66 86c9-7 18-7 27 0" stroke="#A95433" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.6" />
    </>
  );
}

function MeditationArt({ v, id }: { v: number; id: (n: string) => string }) {
  if (v === 0) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E1EDDD" />
            <stop offset="0.55" stopColor="#AFCBB5" />
            <stop offset="1" stopColor="#6D9B82" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <g transform="translate(200 148)">
          <g className="art-rotate-slow">
            {Array.from({ length: 8 }).map((_, i) => (
              <ellipse
                key={i}
                cx="0"
                cy="-62"
                rx="27"
                ry="62"
                fill="none"
                stroke="#F7F4E9"
                strokeOpacity={0.42 - i * 0.015}
                strokeWidth="1.4"
                transform={`rotate(${i * 45})`}
              />
            ))}
            <circle r="96" fill="none" stroke="#F7F4E9" strokeOpacity="0.32" strokeWidth="1.2" />
            <circle r="130" fill="none" stroke="#F7F4E9" strokeOpacity="0.18" strokeWidth="1.2" />
            <circle r="34" fill="#F4F0E2" fillOpacity="0.9" />
            <circle r="14" fill="#3F6B54" />
          </g>
        </g>
        <circle cx="60" cy="58" r="3" fill="#F7F4E9" opacity="0.55" />
        <circle cx="340" cy="230" r="4" fill="#F7F4E9" opacity="0.35" />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D6E8D5" />
            <stop offset="1" stopColor="#7EAA8F" />
          </linearGradient>
          <linearGradient id={id('leafA')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3D6B52" />
            <stop offset="1" stopColor="#274736" />
          </linearGradient>
          <linearGradient id={id('leafB')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9EC4A6" />
            <stop offset="1" stopColor="#5E8F75" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <circle cx="298" cy="84" r="44" fill="#F3EFDF" opacity="0.85" />
        <path d="M-10 288C28 168 112 88 214 60c-12 104-78 192-176 236Z" fill={`url(#${id('leafA')})`} />
        <path d="M214 60C158 126 100 200 38 296" stroke="#CFE2CE" strokeOpacity="0.5" strokeWidth="1.6" fill="none" />
        <path d="M300 300c6-86 42-146 102-172-2 72-34 134-66 172Z" fill={`url(#${id('leafB')})`} />
        <path d="M190 300c16-62 60-110 124-134-18 58-54 104-84 134Z" fill="#4B7C61" opacity="0.72" />
        <path d="M70 128c10-7 20-7 30 0M98 142c8-6 16-6 24 0" stroke="#2F5A43" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.55" />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <defs>
          <radialGradient id={id('bg')} cx="0.5" cy="0.46" r="0.78">
            <stop offset="0" stopColor="#E4EFE0" />
            <stop offset="0.5" stopColor="#A9C8B2" />
            <stop offset="1" stopColor="#5C8B72" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <g transform="translate(200 142)" fill="none" stroke="#F6F2E5">
          <ellipse rx="34" ry="22" strokeOpacity="0.7" strokeWidth="1.5" />
          <ellipse rx="68" ry="42" strokeOpacity="0.5" strokeWidth="1.4" />
          <ellipse rx="104" ry="62" strokeOpacity="0.36" strokeWidth="1.3" />
          <ellipse rx="142" ry="82" strokeOpacity="0.24" strokeWidth="1.2" />
          <ellipse rx="182" ry="104" strokeOpacity="0.14" strokeWidth="1.2" />
          <circle r="12" fill="#F6F2E5" stroke="none" />
        </g>
        <path d="M200 128c-10-28 2-54 28-66 8 28 0 52-28 66Z" fill="#3E6B54" opacity="0.9" />
        <path d="M200 128c8-20 24-34 44-38" stroke="#CFE2CE" strokeOpacity="0.55" strokeWidth="1.4" fill="none" />
        <circle cx="72" cy="66" r="3" fill="#F6F2E5" opacity="0.6" />
        <circle cx="334" cy="212" r="4" fill="#F6F2E5" opacity="0.35" />
      </>
    );
  }
  return (
    <>
      <defs>
        <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DDEAD9" />
          <stop offset="0.6" stopColor="#A4C3AE" />
          <stop offset="1" stopColor="#618F76" />
        </linearGradient>
        <linearGradient id={id('blade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3EFDF" stopOpacity="0.86" />
          <stop offset="1" stopColor="#6D9C82" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id('bg')})`} />
      <circle cx="286" cy="80" r="38" fill="#F3EFDF" opacity="0.85" />
      <g fill={`url(#${id('blade')})`}>
        <path d="M84 300C72 204 92 122 130 66c26 86 18 168 2 234Z" />
        <path d="M154 300c-14-108 6-196 56-254 24 98 4 190-22 254Z" opacity="0.78" />
        <path d="M232 300c-2-84 22-154 68-192 4 78-18 146-40 192Z" opacity="0.62" />
        <path d="M304 300c4-56 22-102 54-132 4 54-12 102-30 132Z" opacity="0.46" />
      </g>
      <g stroke="#F5F0E3" strokeOpacity="0.45" strokeWidth="1.3" fill="none">
        <path d="M108 290c2-68 10-128 24-188" />
        <path d="M184 290c6-78 14-144 28-212" />
        <path d="M258 290c6-52 18-98 36-142" />
      </g>
    </>
  );
}

function HypnosisArt({ v, id }: { v: number; id: (n: string) => string }) {
  if (v === 0) {
    return (
      <>
        <defs>
          <radialGradient id={id('bg')} cx="0.5" cy="0.48" r="0.75">
            <stop offset="0" stopColor="#5B5A9E" />
            <stop offset="0.5" stopColor="#33336A" />
            <stop offset="1" stopColor="#161632" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <Stars id={id('stars')} />
        <g transform="translate(200 150)">
          <g fill="none" className="art-breathe">
            {[28, 54, 82, 112, 144, 178, 214].map((rx, i) => (
              <ellipse
                key={rx}
                rx={rx}
                ry={rx * (0.56 + i * 0.025)}
                stroke="#D9D8FF"
                strokeOpacity={0.62 - i * 0.075}
                strokeWidth={i === 1 ? 1.8 : 1.2}
                transform={`rotate(${-14 + i * 3})`}
              />
            ))}
            <circle cx="0" cy="0" r="10" fill="#E7E6FF" />
            <circle cx="0" cy="0" r="22" fill="none" stroke="#E7E6FF" strokeOpacity="0.45" strokeWidth="1.2" />
          </g>
        </g>
        <path d="M42 50c8-6 16-6 24 0M330 238c8-6 16-6 24 0" stroke="#C9C8FF" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </>
    );
  }
  if (v === 1) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3D3B7C" />
            <stop offset="0.55" stopColor="#242450" />
            <stop offset="1" stopColor="#101026" />
          </linearGradient>
          <radialGradient id={id('moon')} cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.55" stopColor="#CFCDF9" />
            <stop offset="1" stopColor="#8C8AD6" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <Stars id={id('stars2')} />
        <circle cx="286" cy="102" r="62" fill={`url(#${id('moon')})`} />
        <circle cx="286" cy="102" r="86" fill="none" stroke="#D3D2FF" strokeOpacity="0.28" strokeWidth="1.2" />
        <g className="art-drift">
          <circle cx="76" cy="182" r="20" fill="#B9B7F0" />
          <circle cx="88" cy="174" r="20" fill="#1F1F47" />
          <circle cx="128" cy="220" r="12" fill="#8E8CD8" opacity="0.85" />
          <circle cx="136" cy="214" r="12" fill="#1B1B3F" />
          <circle cx="52" cy="128" r="7" fill="#D9D8FF" opacity="0.85" />
          <circle cx="164" cy="90" r="4" fill="#D9D8FF" opacity="0.6" />
        </g>
        <path d="M-10 286c84-34 162-42 232-24 62 16 114 12 188-8v56H-10Z" fill="#0C0C20" opacity="0.7" />
      </>
    );
  }
  if (v === 2) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4A4990" />
            <stop offset="0.5" stopColor="#29295E" />
            <stop offset="1" stopColor="#12122C" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <g transform="translate(200 150)">
          <g fill="none" className="art-breathe">
            {[26, 52, 80, 110, 142, 176, 212, 250].map((r, i) => (
              <rect
                key={r}
                x={-r * 1.34}
                y={-r * 0.8}
                width={r * 2.68}
                height={r * 1.6}
                rx={r * 0.36}
                stroke="#D6D5FF"
                strokeOpacity={0.55 - i * 0.055}
                strokeWidth={i === 0 ? 1.8 : 1.2}
                transform={`rotate(${i * 4 - 10})`}
              />
            ))}
            <circle r="8" fill="#ECEBFF" />
          </g>
        </g>
        <circle cx="56" cy="62" r="2.4" fill="#E2E1FF" opacity="0.7" />
        <circle cx="342" cy="238" r="3" fill="#E2E1FF" opacity="0.45" />
      </>
    );
  }
  if (v === 4) {
    return (
      <>
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3D3B7E" />
            <stop offset="0.55" stopColor="#20204C" />
            <stop offset="1" stopColor="#0D0D22" />
          </linearGradient>
          <linearGradient id={id('moon')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.6" stopColor="#D5D3FF" />
            <stop offset="1" stopColor="#9C9AE4" />
          </linearGradient>
          <mask id={id('crescent')}>
            <rect width="400" height="300" fill="#fff" />
            <circle cx="310" cy="74" r="43" fill="#000" />
          </mask>
        </defs>
        <rect width="400" height="300" fill={`url(#${id('bg')})`} />
        <Stars id={id('stars4')} />
        <circle cx="276" cy="96" r="48" fill={`url(#${id('moon')})`} mask={`url(#${id('crescent')})`} />
        <circle cx="276" cy="96" r="78" fill="none" stroke="#D3D2FF" strokeOpacity="0.18" strokeWidth="1.2" />
        <path d="M0 196c58-16 108-20 158-6 48 13 78 6 118-6 42-12 84-8 124 4v112H0Z" fill="#2C2C62" />
        <path d="M0 226c64-14 114-12 164 2 54 15 92 12 142 0 34-8 64-8 94-2v74H0Z" fill="#1B1B42" />
        <path d="M0 258c72-12 124-6 186 6 66 12 134 6 214-10v46H0Z" fill="#0B0B1B" />
        <path d="M156 196c6-5 12-5 18 0M180 206c5-4 11-4 16 0" stroke="#B9B7F0" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.5" />
      </>
    );
  }
  return (
    <>
      <defs>
        <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3B3A7A" />
          <stop offset="0.6" stopColor="#20204A" />
          <stop offset="1" stopColor="#0F0F26" />
        </linearGradient>
        <radialGradient id={id('planet')} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#F0EFFF" />
          <stop offset="0.45" stopColor="#A8A6EC" />
          <stop offset="1" stopColor="#5654A0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id('bg')})`} />
      <Stars id={id('stars3')} />
      <g transform="translate(204 150) rotate(-20)">
        <ellipse rx="152" ry="42" fill="none" stroke="#D2D1FF" strokeOpacity="0.3" strokeWidth="1.3" />
        <ellipse rx="118" ry="30" fill="none" stroke="#D2D1FF" strokeOpacity="0.5" strokeWidth="1.5" />
        <ellipse rx="84" ry="20" fill="none" stroke="#D2D1FF" strokeOpacity="0.25" strokeWidth="1" />
      </g>
      <circle cx="204" cy="150" r="58" fill={`url(#${id('planet')})`} />
      <path d="M146 150c30-24 86-24 116 0" stroke="#D2D1FF" strokeOpacity="0.4" strokeWidth="1.4" fill="none" />
      <g transform="translate(204 150) rotate(-20)">
        <circle cx="138" cy="0" r="7" fill="#E6E5FF" />
        <circle cx="-112" cy="-9" r="4" fill="#B9B7F0" />
      </g>
      <path d="M80 236c14-10 28-10 42 0" stroke="#CFCDFF" strokeOpacity="0.4" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </>
  );
}

function Stars({ id }: { id: string }) {
  return (
    <g id={id} fill="#E9E8FF">
      {[
        [38, 46, 1.6, 0.8], [92, 82, 1.1, 0.55], [148, 38, 1.4, 0.65], [62, 236, 1.2, 0.5],
        [122, 264, 1.5, 0.55], [248, 48, 1.3, 0.7], [322, 42, 1.8, 0.8], [356, 140, 1.2, 0.55],
        [344, 202, 1.4, 0.5], [178, 112, 1, 0.45], [30, 166, 1.1, 0.45], [296, 270, 1.3, 0.45],
      ].map(([x, y, r, o], i) => (
        <circle key={i} cx={x} cy={y} r={r} opacity={o} />
      ))}
      <path d="M312 62l2.2 6.2 6.2 2.2-6.2 2.2-2.2 6.2-2.2-6.2-6.2-2.2 6.2-2.2Z" opacity="0.7" />
      <path d="M58 104l1.6 4.6 4.6 1.6-4.6 1.6-1.6 4.6-1.6-4.6-4.6-1.6 4.6-1.6Z" opacity="0.5" />
    </g>
  );
}
