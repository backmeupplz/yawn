/** The word "yawn" as one line, 31.5 wide and `tall` high: the strokes sheet.frag draws, for the logo and for when there is no canvas. */
export function letters(tall: number): string {
  const bottom = tall - 1, bowl = 1 + (tall - 4.05) / 2, eye = 3.05 + (tall - 2) * 0.4;
  return [
    `M1 1V${bowl}a2.05 2.05 0 0 0 4.1 0M5.1 1V${bottom - 2.05}a2.05 2.05 0 0 1-3.69 1.23`,
    `M8.3 4.15V3.05a2.05 2.05 0 0 1 4.1 0V${bottom - 2.05}a2.05 2.05 0 0 1-4.1 0V${eye}a2.05 2.05 0 0 1 4.1 0`,
    `M15.6 1V${bottom - 1.9}a1.9 1.9 0 0 0 3.8 0V1M19.4 ${bottom - 1.9}a1.9 1.9 0 0 0 3.8 0V1`,
    `M26.4 ${bottom}V3.05a2.05 2.05 0 0 1 4.1 0V${bottom}`,
  ].join('');
}
