import { describe, expect, it } from 'vitest';
import { feedbackEmail } from './feedback';

describe('feedbackEmail', () => {
  it('matches the Borodutch feedback format on iPhone', () => {
    const f = feedbackEmail({
      platform: 'iPhone',
      version: '1.0.0',
      build: '1',
      system: 'iOS 27.2',
      device: 'iPhone17,1',
      language: 'en-US',
    });
    expect(f.subject).toBe('Yawn feedback (iPhone 1.0.0)');
    expect(f.body).toBe(
      '\n\n--\nApp: Yawn iPhone 1.0.0 (1)\nSystem: iOS 27.2\nDevice: iPhone17,1\nLanguage: en-US\n',
    );
    expect(f.url).toBe(
      'mailto:support@borodutch.com?subject=Yawn%20feedback%20%28iPhone%201.0.0%29&body=%0D%0A%0D%0A--%0D%0AApp%3A%20Yawn%20iPhone%201.0.0%20%281%29%0D%0ASystem%3A%20iOS%2027.2%0D%0ADevice%3A%20iPhone17%2C1%0D%0ALanguage%3A%20en-US%0D%0A',
    );
    expect(f.text).toBe(
      'To: support@borodutch.com\nSubject: Yawn feedback (iPhone 1.0.0)\n\nApp: Yawn iPhone 1.0.0 (1)\nSystem: iOS 27.2\nDevice: iPhone17,1\nLanguage: en-US\n',
    );
  });

  it('works for iPad and Android without a build number', () => {
    const ipad = feedbackEmail({
      platform: 'iPad',
      version: '1.0.0',
      build: '',
      system: 'iPadOS 27.2',
      device: 'iPad17,4',
      language: 'en-GB',
    });
    expect(ipad.subject).toBe('Yawn feedback (iPad 1.0.0)');
    expect(ipad.body).toContain('App: Yawn iPad 1.0.0\nSystem: iPadOS 27.2\nDevice: iPad17,4\nLanguage: en-GB\n');

    const android = feedbackEmail({
      platform: 'Android',
      version: '1.0.0',
      build: '1',
      system: 'Android 16',
      device: 'Pixel 9',
      language: 'de-DE',
    });
    expect(android.subject).toBe('Yawn feedback (Android 1.0.0)');
    expect(android.url).toContain('Device%3A%20Pixel%209');
  });

  it('leaves out empty details', () => {
    const f = feedbackEmail({ platform: 'Web', version: '1.0.0', build: '', system: '', device: '', language: 'en-US' });
    expect(f.subject).toBe('Yawn feedback (Web 1.0.0)');
    expect(f.body).toBe('\n\n--\nApp: Yawn Web 1.0.0\nLanguage: en-US\n');
  });
});
