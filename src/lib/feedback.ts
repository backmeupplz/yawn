const SUPPORT_EMAIL = 'support@borodutch.com';

/** What a feedback email says about the app; empty details are left out. */
export interface FeedbackAbout {
  platform: string;
  version: string;
  build?: string;
  system?: string;
  device?: string;
  language: string;
}

export interface FeedbackEmail {
  subject: string;
  body: string;
  url: string;
  text: string;
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Same email shape as the other Borodutch apps: subject + a short details footer. */
export function feedbackEmail(about: FeedbackAbout): FeedbackEmail {
  const version = about.version ? ` ${about.version}` : '';
  const subject = `Yawn feedback (${about.platform}${version})`;
  const app = `Yawn ${about.platform}${version}${about.build ? ` (${about.build})` : ''}`;
  const details = [
    ['App', app],
    ['System', about.system],
    ['Device', about.device],
    ['Language', about.language],
  ]
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value}\n`)
    .join('');
  const body = `\n\n--\n${details}`;
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeRfc3986(subject)}&body=${encodeRfc3986(body.replace(/\n/g, '\r\n'))}`;
  const text = `To: ${SUPPORT_EMAIL}\nSubject: ${subject}\n\n${details}`;
  return { subject, body, url, text };
}

const BROWSERS: [string, RegExp][] = [['Edge', /Edg\/(\d+)/], ['Chrome', /Chrome\/(\d+)/], ['Firefox', /Firefox\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]];
const SYSTEMS: [string, RegExp][] = [['iOS', /iPhone|iPad|iPod/], ['Android', /Android/], ['macOS', /Mac OS X/], ['Windows', /Windows/], ['Linux', /Linux/]];

function describeWebSystem(): string {
  const ua = navigator.userAgent;
  const browser = BROWSERS.find(([, pattern]) => pattern.test(ua));
  const system = SYSTEMS.find(([, pattern]) => pattern.test(ua));
  const name = browser ? `${browser[0]} ${ua.match(browser[1])![1]}` : 'Browser';
  return system ? `${name} on ${system[0]}` : name;
}

export function getFeedbackAbout(): FeedbackAbout {
  const about = window.__YAWN_NATIVE__ ?? { platform: 'Web', version: __APP_VERSION__, system: describeWebSystem() };
  return { ...about, language: navigator.language || 'en-US' };
}
