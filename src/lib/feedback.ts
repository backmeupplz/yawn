export const SUPPORT_EMAIL = 'support@borodutch.com';

export interface YawnNativeInfo {
  platform?: string;
  version?: string;
  build?: string;
  system?: string;
  device?: string;
}

export interface FeedbackAbout {
  platform: string;
  version: string;
  build: string;
  system: string;
  device: string;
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

function describeWebSystem(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let browser = 'Browser';
  const edge = ua.match(/Edg\/([\d]+)/);
  const chrome = ua.match(/Chrome\/([\d]+)/);
  const firefox = ua.match(/Firefox\/([\d]+)/);
  const safari = ua.match(/Version\/([\d]+).*Safari/);
  if (edge) browser = `Edge ${edge[1]}`;
  else if (chrome) browser = `Chrome ${chrome[1]}`;
  else if (firefox) browser = `Firefox ${firefox[1]}`;
  else if (safari) browser = `Safari ${safari[1]}`;

  let os = '';
  if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Linux/.test(ua)) os = 'Linux';
  return os ? `${browser} on ${os}` : browser;
}

export function getFeedbackAbout(): FeedbackAbout {
  const language = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
  const native = typeof window !== 'undefined' ? window.__YAWN_NATIVE__ : undefined;
  if (native?.platform) {
    return {
      platform: native.platform,
      version: native.version || __APP_VERSION__,
      build: native.build || '',
      system: native.system || '',
      device: native.device || '',
      language,
    };
  }
  return {
    platform: 'Web',
    version: __APP_VERSION__,
    build: '',
    system: describeWebSystem(),
    device: '',
    language,
  };
}
