precision highp float;
uniform sampler2D map;
uniform vec2 res, edge;                 // edge: hem height at the grip, and at the sides that trail behind it
uniform vec4 word, lamp, area;          // word: x, y, width, height
uniform vec3 cloth[5], wall, ink, week; // week: the first day's x, column width, 1 when there is a week to show
uniform float dpr, breath, dim, calm, lift, days[7];

const float PI = 3.14159265, FLAT = .62;
// Column positions, in half strokes: y y a a w w w n n
const float P = 4.1, Q = 3.2, V = 3.8, X0 = 1., X1 = X0 + P, X2 = X1 + Q, X3 = X2 + P, X4 = X3 + Q, X5 = X4 + V, X6 = X5 + V, X7 = X6 + Q, X8 = X7 + P;
const float R1 = P * .5, R2 = V * .5;

float seg(vec2 p, float x, float a, float b) { return length(vec2(p.x - x, p.y - clamp(p.y, a, b))); }
float cup(vec2 p, float a, float b, float cy) {
  float R = (b - a) * .5; vec2 q = p - vec2((a + b) * .5, cy);
  return q.y > 0. ? abs(length(q) - R) : length(vec2(abs(q.x) - R, q.y));
}
float cap(vec2 p, float a, float b, float cy) { return cup(vec2(p.x, 2. * cy - p.y), a, b, cy); }
float hook(vec2 p, float a, float b, float cy) {
  float R = (b - a) * .5; vec2 q = p - vec2((a + b) * .5, cy); float t = atan(q.y, q.x);
  return t > 0. && t < 2.5 ? abs(length(q) - R) : min(length(q - vec2(R, 0)), length(q - R * vec2(-.801, .598)));
}
float letters(vec2 p, float H) {        // distance to the middle of the nearest stroke
  if (H <= 0.) return 99.;
  float t = 1., b = H - 1., m = max(t + (b - t - R1) * .5, t), a = t + (b - t) * .4 + R1;
  float d = min(min(seg(p, X0, t, m), cup(p, X0, X1, m)), min(seg(p, X1, t, b - R1), hook(p, X0, X1, b - R1)));
  d = min(d, min(min(seg(p, X3, t + R1, b - R1), seg(p, X2, t + R1, t + R1 + 1.1)), cap(p, X2, X3, t + R1)));
  d = min(d, min(seg(p, X2, a, b - R1), min(cap(p, X2, X3, a), cup(p, X2, X3, b - R1))));
  d = min(d, min(min(seg(p, X4, t, b - R2), seg(p, X5, t, b - R2)), seg(p, X6, t, b - R2)));
  d = min(d, min(cup(p, X4, X5, b - R2), cup(p, X5, X6, b - R2)));
  return min(d, min(min(seg(p, X7, t + R1, b), seg(p, X8, t + R1, b)), cap(p, X7, X8, t + R1)));
}

float rested(float x) {                 // how high the week lifts the sheet here
  if (week.z < .5) return 0.;
  float y = 0.;
  for (int i = 0; i < 7; i++) { float d = (x - week.x) / week.y - float(i); if (abs(d) < 1.) { float c = cos(d * PI * .5); y += days[i] * c * c; } }
  return y;
}
float hem(float x) {
  float at = x * dpr / res.x;
  if ((word.x + word.z * .5) * dpr / res.x > .55) at = 1. - at; // the word lies on the right in a language that starts there
  float X = x / sqrt(res.x * res.y) * dpr, y = mix(edge.x, edge.y, smoothstep(0., .75, abs(at - .36)));
  y += (.0076 * sin(X * 5.4 + 4.) + .0046 * sin(X * 12.2 + 6.) + .0019 * sin(X * 27.6 + 3.)) * sqrt(res.x * res.y) / dpr * (1. - .7 * smoothstep(.62, .74, at) * step(1., word.w));
  return y - rested(x) - lift;
}
vec3 shade(float t) {
  t = clamp(t, 0., 1.) * 4.;
  vec3 c = mix(cloth[0], cloth[1], smoothstep(0., 1., t));
  c = mix(c, cloth[2], smoothstep(1., 2., t)); c = mix(c, cloth[3], smoothstep(2., 3., t));
  return mix(c, cloth[4], smoothstep(3., 4., t));
}
vec3 rgb(vec3 c) {                      // OKLab to sRGB
  vec3 k = vec3(c.x + .3963377774 * c.y + .2158037573 * c.z, c.x - .1055613458 * c.y - .0638541728 * c.z, c.x - .0894841775 * c.y - 1.291485548 * c.z);
  k = k * k * k;
  vec3 r = clamp(vec3(4.0767416621 * k.x - 3.3077115913 * k.y + .2309699292 * k.z, -1.2684380046 * k.x + 2.6097574011 * k.y - .3413193965 * k.z,
                      -.0041960863 * k.x - .7034186147 * k.y + 1.707614701 * k.z), 0., 1.);
  return mix(12.92 * r, 1.055 * pow(r, vec3(1. / 2.4)) - .055, step(.0031308, r));
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float thread(vec2 p) {                  // soft noise, for the weave
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y) - .5;
}

void main() {
  vec2 screen = res / dpr, c = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
  float M = sqrt(screen.x * screen.y), U = word.z / 31.5, H = word.w / U, w = M * .02;
  vec2 p = (c - word.xy) / U, l = (c - lamp.xy * screen) / screen.y;
  float steep = (rested(c.x + 2.) - rested(c.x - 2.)) * .25; // the hem is as thick on a slope as anywhere
  float e = (c.y - hem(c.x)) / sqrt(1. + steep * steep), d = 99., fall = 1. / (1. + dot(l, l) * lamp.z);
  if (e < 3. * w) {                     // deeper under the sheet the letters are only a shape in the picture
    d = letters(p, H);
    e += (1. - smoothstep(0., 1.6, d)) * U * .09;
  }
  vec3 col = vec3(0);

  // The wall with the letters on it, and the shadow the sheet drops on both.
  if (e < 1.) {
    float up = max(-e, 0.) / M;
    col = mix(wall, ink, smoothstep(.75, -.75, (d - 1.) * U * dpr));
    col.x = (col.x + (.5 - c.y / screen.y) * .03) * (1. - .094 * exp(-up / .034) - .077 * exp(-up / .009)) * mix(1., .55 + .6 * fall, lamp.w);
  }

  if (e > -1.) {
    vec2 q = (p - area.xy) / area.zw, m = clamp(q, .002, .998);
    float v = mix(texture2D(map, vec2(m.x, m.y * .5)).r, texture2D(map, vec2(m.x, m.y * .5 + .5)).r, breath);
    // Away from the word the cloth lies calmer, and where the picture ends it is simply flat.
    vec2 away = max(max(-p, p - vec2(31.5, H)), 0.), rim = smoothstep(0., 1., min(q * area.zw * .5, (1. - q) * area.zw * .17));
    float still = max(calm * smoothstep(0., 7., length(away)), 1. - rim.x * rim.y);
    float hush = smoothstep(.1, .75, lift / screen.y); // scrolled down, there is text on it
    float wide = week.y * .28 + max(e, 0.) * .2, hill = (rested(c.x + wide) - rested(c.x - wide)) * .5 / wide; // a fold opens up on its way down
    v = mix(v, FLAT, max(still, hush * .7)) + .34 * hill / sqrt(1. + hill * hill) * exp(-max(e, 0.) / (M * .2));
    // The hem: a rolled edge and the seam that holds it.
    if (e < 3. * w) {
      float s = clamp(2. * e / w - 1., -.985, .985), hy = -.7 * s / sqrt(1. - s * s);
      float roll = mix((1. + .746 * hy) / sqrt(1. + hy * hy), 1., smoothstep(-.9, .9, (e - w) * dpr));
      v *= mix(1., pow(max(roll, .1), .8), .8) * (1. - .22 * exp(-pow((e - w) / (.16 * w), 2.)));
    }
    float t = v * mix(1., fall * 1.12, lamp.w) * 1.24;
    if (lamp.w > .8) t = (t - max(t - .72, 0.) * .5) * (1. - .3 * hush); // under a lamp nothing turns white, and reading takes less light
    vec2 n = c - word.xy;
    t += (thread(n * vec2(.9, .07)) + thread(n * vec2(.07, .9))) * .022;
    col = mix(col, shade(t), smoothstep(-.7, .7, e * dpr));
  }
  col *= vec3(dim, sqrt(dim), sqrt(dim));
  col.x += (hash(floor(c * dpr) + .5) - .5) * .012 * min(dim * 3., 1.);
  gl_FragColor = vec4(rgb(col), 1);
}
