/* The bed without WebGL (LibreWolf, Tor, old drivers): the same baked cloth, light and hem as in sheet.frag, laid out
   with CSS and coloured by one SVG filter.
   ponytail: it does not breathe, has no weave, and the week's hills throw no folds; those need a shader. */
import type { ReactNode } from 'react';
import { lab, LIGHTS, SHAPES, type Lie } from './bed';
import type { Layout } from './layout';

const FLAT = 0.62;
const HEM = 16, SHADOW = 28;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** OKLab to sRGB, 0..1. */
function rgb([l, a, b]: number[]): number[] {
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
    .map((v) => Math.min(Math.max(v, 0), 1))
    .map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
}
const css = (color: number[]) => `rgb(${rgb(color).map((v) => Math.round(v * 255)).join(' ')})`;

/** The hem, drawn around y = 0. */
function hemLine(W: number, H: number, { word, days, week }: Lie): string {
  const S = Math.sqrt(W * H);
  return range(121).map((i) => {
    const x = (W * i) / 120, X = x / S;
    let y = (0.0076 * Math.sin(X * 5.4 + 4) + 0.0046 * Math.sin(X * 12.2 + 6) + 0.0019 * Math.sin(X * 27.6 + 3)) * S;
    if (word[3] > 1) y *= 1 - 0.7 * smooth(0.62, 0.74, word[0] + word[2] / 2 > 0.55 * W ? 1 - x / W : x / W);
    days.forEach((day, n) => {
      const d = (x - week[0]) / week[1] - n;
      if (Math.abs(d) < 1) y -= day * Math.cos((d * Math.PI) / 2) ** 2;
    });
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}

/** How much brighter or darker than the cloth the rolled edge and its seam are, `e` rolls below the hem. */
function rolled(e: number): number {
  const s = Math.min(Math.max(2 * e - 1, -0.985), 0.985), slope = (-0.7 * s) / Math.sqrt(1 - s * s);
  const roll = e < 1 ? (1 + 0.746 * slope) / Math.hypot(1, slope) : 1;
  return mix(1, Math.max(roll, 0.1) ** 0.8, 0.8) * (1 - 0.22 * Math.exp(-(((e - 1) / 0.16) ** 2)));
}

/** `children` is the word: it lies on the wall and under the sheet. */
export function Drawn({ at, lie, children }: { at: Layout; lie: Lie; children: ReactNode }) {
  const { W, H } = at, { picture, area, tall } = SHAPES[lie.shape];
  const { cloth, wall, ink, lamp } = LIGHTS[lie.light], [lampX, lampY, falls, matters] = lamp;
  const S = Math.sqrt(W * H), U = lie.word[2] / 31.5, line = hemLine(W, H, lie);

  // The lamp, as rings around it: r in screen heights.
  const rings = range(17).map((i) => ({ r: i / 6, fall: 1 / (1 + (i / 6) ** 2 * falls) }));
  const glow = (color: (fall: number) => string) => `radial-gradient(circle at ${lampX * W}px ${lampY * H}px, ${rings.map(({ r, fall }) => `${color(fall)} ${r * H}px`).join(', ')})`;
  const lit = ([l, ...hue]: number[], fall: number) => css([l * mix(1, 0.55 + 0.6 * fall, matters), ...hue]);
  const onWall = lab(wall), onInk = lab(ink), brightest = mix(1, 1.12, matters);

  // From the grey of the picture to the colour of the cloth.
  const colors = cloth.map(lab);
  const shades = range(33).map((i) => {
    let t = (i / 32) * brightest * 1.24;
    if (matters > 0.8) t -= Math.max(t - 0.72, 0) * 0.5;
    t = Math.min(t, 1) * 4;
    const n = Math.min(Math.floor(t), 3);
    return rgb(colors[n].map((v, k) => mix(v, colors[n + 1][k], smooth(0, 1, t - n))));
  });

  // The picture ends softly in flat cloth, and away from the word it is calmer. Painted over it, as masks are slow.
  const [x, y, w, h] = area.map((v) => v * U);
  const flat = (alpha: number) => `rgb(${FLAT * 100}% ${FLAT * 100}% ${FLAT * 100}% / ${alpha})`;
  const over = (side: string, alpha: number, from: number, to: number) => `linear-gradient(to ${side}, ${flat(alpha)} ${from}px, ${flat(0)} ${to}px)`;
  const soft = 7 * U, right = w + x - 31.5 * U, bottom = h + y - lie.word[3];
  const map = {
    left: lie.word[0] + x, top: lie.word[1] + y, width: w, height: h,
    backgroundImage: [
      over('right', 1, 0, 2 * U), over('bottom', 1, 0, 2 * U), over('left', 1, 0, 6 * U), over('top', 1, 0, 6 * U),
      ...(tall ? [over('right', lie.calm, -x - soft, -x), over('left', lie.calm, right - soft, right)] : []),
      over('top', lie.calm, bottom - soft, bottom),
      `url(${picture})`,
    ].join(', '),
    backgroundSize: `${'100% 100%, '.repeat(tall ? 7 : 5)}100% 200%`, // the lower half is a breath in
  };
  const move = (px: number) => ({ transform: `translateY(${px}px)` });

  return (
    <>
      <div className="wall" style={{ background: glow((fall) => lit(onWall, fall)) }} />
      {children}
      <div className="sheet" style={move(lie.edge)}>
        <svg className="shadow" stroke={css(colors[0])}>
          {range(SHADOW).map((i) => (
            <path key={i} d={line} strokeWidth={S * 0.1 * ((i + 1) / SHADOW) ** 3 * 2} />
          ))}
        </svg>
        <div className="cut" style={{ height: H * 1.5, clipPath: `path("${line}L${W} ${H * 1.5}L0 ${H * 1.5}Z")` }}>
          <div className="cloth" style={{ ...move(-lie.edge), height: H }}>
            <svg>
              <radialGradient id="ink" gradientUnits="userSpaceOnUse" cx={(lampX * W - lie.word[0]) / U} cy={(lampY * H - lie.word[1]) / U} r={(rings.at(-1)!.r * H) / U}>
                {rings.map(({ r, fall }) => <stop key={r} offset={r / rings.at(-1)!.r} stopColor={lit(onInk, fall)} />)}
              </radialGradient>
              <filter id="cloth" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
                <feComponentTransfer>
                  <feFuncR type="table" tableValues={shades.map((c) => c[0].toFixed(3)).join(' ')} />
                  <feFuncG type="table" tableValues={shades.map((c) => c[1].toFixed(3)).join(' ')} />
                  <feFuncB type="table" tableValues={shades.map((c) => c[2].toFixed(3)).join(' ')} />
                </feComponentTransfer>
              </filter>
            </svg>
            <div className="light" style={{ background: flat(1) }}>
              <i style={map} />
              <b style={{ background: glow((fall) => `rgb(0 0 0 / ${1 - mix(1, fall * 1.12, matters) / brightest})`) }} />
            </div>
          </div>
        </div>
        <svg className="hem" fill="none">
          {range(HEM).map((i) => {
            const e = ((i + 0.5) / HEM) * 1.4, by = rolled(e);
            return <path key={i} d={line} transform={`translate(0 ${e * at.roll})`} strokeWidth={(1.4 * at.roll) / HEM} stroke={css(colors[by < 1 ? 0 : 4])} opacity={Math.min(Math.abs(1 - by) * 0.9, 1)} />;
          })}
        </svg>
      </div>
      <div className="dark" style={{ opacity: 1 - lie.dim ** 1.4 }} />
    </>
  );
}
