/* The bed: a wall, the word "yawn", and a sheet pulled over it.
   The sheet is a real cloth simulation, baked to one small grey picture per screen shape: the light on it at the end
   of a breath out (top half) and a breath in (bottom half). The shader colours it, cuts it at the hem and lets it
   breathe. The rest of the app only says where the hem is and where the word lies, in CSS pixels. */
import plain from './plain.webp';
import frag from './sheet.frag?raw';
import tall from './tall.webp';
import wide from './wide.webp';

/** A light is a wall, the letters, and the cloth from its deepest shadow to its brightest crest.
 *  top: the wall as it looks along the top of the screen, for the browser's own bars.
 *  lamp: x, y on the screen (0..1), how fast it falls off, how much it matters. */
export const LIGHTS = {
  morning: { wall: 'ffcc57', top: 'ffe673', ink: '43257a', cloth: ['7a5a9e', 'b99ccc', 'ddcbe4', 'f8f2f4', 'ffffff'], lamp: [0.2, 0, 0.25, 0.5] },
  day: { wall: 'c4d3f7', top: 'deedff', ink: 'e8452b', cloth: ['4a5da6', '8297dc', 'b9c8f2', 'eef2fd', 'ffffff'], lamp: [0.2, 0, 0.25, 0.5] },
  evening: { wall: 'f2a19a', top: 'ffb8b1', ink: '7a1330', cloth: ['6a4460', 'b47f92', 'dfbcc0', 'f8edea', 'ffffff'], lamp: [0.2, 0, 0.25, 0.5] },
  night: { wall: '13070b', top: '1a0d12', ink: 'cf6f60', cloth: ['0a0306', '26080f', '5b1622', 'a13c40', 'e08d7c'], lamp: [0.12, 0.1, 0.9, 0.85] },
};
export type Light = keyof typeof LIGHTS;

/** What each baked picture covers, in half letter strokes from the word's top left corner: x, y, width, height.
 *  `tall` is how high the letters are in the same unit; the word is always 31.5 wide. */
export const SHAPES = {
  wide: { picture: wide, area: [-5, -6, 56, 36], tall: 19.5 },
  tall: { picture: tall, area: [-4, -9, 46, 81], tall: 30 },
  plain: { picture: plain, area: [-8, -8, 68, 42.5], tall: 0 }, // a sheet with nobody under it
};
export type Shape = keyof typeof SHAPES;

/** How the bed lies. */
export interface Lie {
  light: Light;
  shape: Shape;
  /** Where the word is: x, y, width, height. */
  word: number[];
  /** Height of the hem. */
  edge: number;
  /** How smooth the cloth lies away from the word, 0..1. */
  calm: number;
  dim: number;
  /** How far each day of the week lifts the sheet, and where the days are: first x, column width. */
  days: number[];
  week: number[];
  /** Below 1 is a slower, heavier pull. */
  pace: number;
  /** The sheet moves up over the wall with the page. */
  scrolls: boolean;
}

export interface Bed {
  lie: (next: Lie, jump?: boolean) => void;
  resize: () => void;
  destroy: () => void;
}

// Breathing changes the light by less than one step of brightness per frame at this rate, so more frames only heat the device.
const CALM = 1000 / 15;

export function lab(hex: string): number[] {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
/** cloth (15), wall (3), ink (3), lamp (4): one flat list, so changing the light is one blend. */
const paint = (light: Light) => {
  const { cloth, wall, ink, lamp } = LIGHTS[light];
  return [...cloth.flatMap(lab), ...lab(wall), ...lab(ink), ...lamp];
};

/** What there is to see: the canvas, or the simple bed drawn in its place. */
export type View = 'canvas' | 'drawn';

/** Returns null without WebGL. `onHem` follows the hem: how high it lies, and whether the sheet reaches the top of the screen. */
export function createBed(canvas: HTMLCanvasElement, onHem: (y: number, covered: boolean) => void, onView: (view: View) => void): Bed | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;

  let at: Record<string, WebGLUniformLocation | null> = {};
  const setUp = () => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }'],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries('res edge word area lamp cloth wall ink week dpr breath dim calm lift days'.split(' ').map((k) => [k, gl.getUniformLocation(program, k)]));
    return true;
  };
  if (!setUp()) return null;

  const cloths = new Map<Shape, Promise<WebGLTexture>>();
  const cloth = (shape: Shape) => {
    let found = cloths.get(shape);
    if (!found) {
      found = fetch(SHAPES[shape].picture, { mode: 'no-cors', credentials: 'include' }) // exactly like the preload in index.html, or Safari loads it twice
        .then((res) => res.blob())
        .then((blob) => createImageBitmap(blob))
        .then((img) => {
          const texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
          img.close();
          return texture;
        });
      found.catch(() => cloths.delete(shape));
      cloths.set(shape, found);
    }
    return found;
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const now = { edge: 0, side: 0, word: [0, 0, 1, 1], calm: 0, dim: 1, days: [0, 0, 0, 0, 0, 0, 0], paint: paint('day') };
  let to: Lie & { paint: number[] } = { ...now, light: 'day', shape: 'plain', week: [0, 1, 0], pace: 1, scrolls: false };
  let speed = 0, sideSpeed = 0, lift = 0, slip = 0, breath = 0;
  let sheet: WebGLTexture | null = null, hung: Shape | null = null;
  let live = false, moving = false, ratio = 1, last = 0, frame = 0, timer = 0;

  const draw = () => {
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.uniform2f(at.res, canvas.width, canvas.height);
    gl.uniform1f(at.dpr, ratio);
    gl.uniform2f(at.edge, now.edge, now.side);
    gl.uniform4fv(at.word, now.word);
    gl.uniform4fv(at.area, SHAPES[to.shape].area);
    gl.uniform3fv(at.cloth, now.paint.slice(0, 15));
    gl.uniform3fv(at.wall, now.paint.slice(15, 18));
    gl.uniform3fv(at.ink, now.paint.slice(18, 21));
    gl.uniform4fv(at.lamp, now.paint.slice(21, 25));
    gl.uniform3fv(at.week, to.week);
    gl.uniform1fv(at.days, now.days);
    gl.uniform1f(at.breath, still.matches ? 0 : 0.5 - 0.5 * Math.cos(2 * Math.PI * ((breath / 6.6) % 1) ** 1.25));
    gl.uniform1f(at.dim, now.dim);
    gl.uniform1f(at.calm, now.calm);
    gl.uniform1f(at.lift, lift + slip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const settle = () => {
    Object.assign(now, { edge: to.edge, side: to.edge, word: to.word, calm: to.calm, dim: to.dim, days: to.days, paint: to.paint });
    speed = sideSpeed = slip = 0;
  };
  /** One step towards `to`. Says whether anything still moves enough to need every frame. */
  const step = (dt: number) => {
    // The sheet is a heavy spring; its sides trail behind the hand.
    const k = 70 * to.pace * to.pace, damp = 13.5 * to.pace;
    for (let i = 0; i < 4; i++) {
      speed += ((to.edge - now.edge) * k - speed * damp) * (dt / 4);
      now.edge += speed * (dt / 4);
      sideSpeed += ((now.edge - now.side) * k * 0.9 - sideSpeed * damp) * (dt / 4);
      now.side += sideSpeed * (dt / 4);
    }
    let busy = Math.abs(speed) + Math.abs(sideSpeed) > 12 || Math.abs(to.edge - now.edge) > 1;
    const ease = 1 - Math.exp(-dt * 5.5 * to.pace), slower = 1 - Math.exp(-dt * 2.6 * to.pace);
    const near = (a: number, b: number, by: number, visible: number) => {
      busy ||= Math.abs(b - a) > visible;
      return a + (b - a) * by;
    };
    slip = near(slip, 0, ease, 0.7);
    now.word = now.word.map((v, i) => near(v, to.word[i], ease, 0.7));
    now.days = now.days.map((v, i) => near(v, to.days[i], ease, 0.7));
    now.calm = near(now.calm, to.calm, ease, 0.02);
    now.dim = near(now.dim, to.dim, slower, 0.02);
    now.paint = now.paint.map((v, i) => near(v, to.paint[i], slower, 0.004));
    return busy;
  };

  // If motion keeps missing frames, draw fewer pixels. If that does not help, the browser is only saving power: go back.
  let scale = 1, watched = 0, spent = 0, before = Infinity;
  const watch = (gap: number) => {
    spent += gap;
    if (++watched < 20) return;
    const mean = spent / watched;
    watched = spent = 0;
    if (mean < 24 || before === 0) return;
    const helped = mean < before * 0.9;
    if (helped && scale <= 0.5) return;
    scale = helped ? scale * 0.75 : 1;
    before = helped ? mean : 0;
    resize();
  };

  const tick = (ms: number) => {
    const gap = ms - last;
    last = ms;
    timer = frame = 0;
    if (moving && gap < 500) watch(gap);
    const dt = Math.min(gap / 1000, 0.1), up = to.scrolls ? window.scrollY : 0, scrolled = up !== lift;
    lift = up;
    breath += dt;
    if (still.matches) {
      settle();
      moving = false;
    } else moving = step(dt) || scrolled;
    draw();
    onHem(now.edge, now.edge < lift + slip);
    if (!live) {
      live = true;
      onView('canvas');
    }
    if (moving) frame = requestAnimationFrame(tick);
    else if (!still.matches) timer = window.setTimeout(() => (frame = requestAnimationFrame(tick)), CALM);
  };
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = frame = 0;
  };
  /** Something changed: draw the next frame, not the next calm one. */
  const wake = () => {
    if (!sheet || document.hidden || (frame && !timer)) return;
    stop();
    frame = requestAnimationFrame(tick);
  };

  const hang = (shape: Shape) => {
    hung = shape;
    sheet = null;
    stop();
    cloth(shape).then(
      (texture) => {
        if (shape !== hung) return;
        sheet = texture;
        wake();
        cloth('plain').catch(() => {}); // the other pages lie on it, so have it ready
      },
      () => !live && onView('drawn'), // offline before the picture was cached
    );
  };

  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2) * scale;
    canvas.width = Math.round(canvas.clientWidth * d);
    canvas.height = Math.round(canvas.clientHeight * d);
    ratio = canvas.width / canvas.clientWidth;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const onVisible = () => (document.hidden ? stop() : wake());
  const onLost = (e: Event) => {
    e.preventDefault(); // asks the browser to give the context back
    sheet = null;
    cloths.clear();
    stop();
    live = false;
    onView('drawn');
  };
  const onRestored = () => {
    if (setUp() && hung) hang(hung);
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('scroll', wake, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    resize,
    lie(next, jump = false) {
      const up = next.scrolls ? window.scrollY : 0;
      if (next.scrolls !== to.scrolls) slip += lift - up; // let go of the difference slowly
      const soon = timer > 0 && !jump && Math.abs(next.edge - to.edge) < 2; // the next calm frame will do
      to = { ...next, paint: paint(next.light) };
      if (next.shape !== hung) {
        now.word = next.word; // another picture hangs elsewhere: go there at once
        hang(next.shape);
      }
      if (jump) settle();
      if (jump && sheet) draw(); // a resized canvas is empty until it is drawn again
      if (!soon) wake();
    },
    destroy() {
      stop();
      sheet = hung = null;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('scroll', wake);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    },
  };
}
