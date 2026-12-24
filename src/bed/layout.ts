import { rtl } from '../lib/i18n';
import { SHAPES, type Shape } from './bed';

export interface Layout {
  W: number;
  H: number;
  phone: boolean;
  pad: number;
  shape: Shape;
  word: number[];
  /** Where the hem is at the longest and at the shortest rest. */
  hi: number;
  lo: number;
  /** Under the word, on the You page, and how thick the rolled edge is. */
  foot: number;
  week: number;
  roll: number;
  /** Where the second column starts, from the side the language starts on, and how wide the part of the hem you can hold is. */
  col: number;
  grip: number;
}

/** The ruler beside the word. */
export const SIDE = '(min-width: 64em) and (min-height: 31.26em) and (orientation: landscape)';

const is = (query: string) => matchMedia(query).matches;
const inset = (side: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--safe-${side}`)) || 0;

/** Where everything is on a stage of this size, under a header and above choices this high. The canvas and the styles both read it.
 *  The questions about the window are those in styles.css, in em so they follow the text size. */
export function layoutFor(W: number, H: number, header: number, choices: number): Layout {
  const phone = is('(max-width: 37.5em)'), low = is('(max-height: 31.25em) and (orientation: landscape)'), side = is(SIDE);
  // The folded iPhone Duo has its status column at the top right: only the header and the player's close button step aside for it.
  const pad = phone ? 20 : Math.max(side ? 56 : 40, inset('left') + 8, inset('right') + 8);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const top = header + (phone ? 8 : low ? 4 : 12);
  const shape = H > W * 1.1 ? 'tall' : 'wide', { tall } = SHAPES[shape];
  const under = (low ? 20 : Math.max((side ? 344 : 346) * rem, choices)) + inset('bottom'); // kept free for the sessions and the button
  const unit = Math.max(4, Math.min((low ? W * 0.42 : side ? Math.min(W * 0.63, W - 466) : W - 2 * pad) / 31.5, (H - top - under) / tall));
  const w = 31.5 * unit, h = tall * unit, col = pad + w + (low ? 36 : 64);
  return {
    W, H, phone, pad, shape,
    word: [rtl ? W - pad - w : pad, top, w, h],
    hi: top + h * (side ? 0.15 : 0.06), // beside the word is the ruler, and its first line keeps clear of the header
    lo: top + h * (side ? 0.95 : 0.86),
    foot: top + h,
    week: H * (low ? 0.72 : 0.62),
    roll: Math.sqrt(W * H) * 0.02,
    col,
    grip: side || low ? col - 20 : W,
  };
}
