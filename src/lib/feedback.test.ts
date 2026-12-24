import { expect, it } from 'vitest';
import { feedbackEmail } from './feedback';

it('matches the Borodutch feedback format', () => {
  const f = feedbackEmail({ platform: 'Web', version: '2.0.0', system: 'Chrome 143 on macOS', language: 'de-DE' });
  expect(f.subject).toBe('Yawn feedback (Web 2.0.0)');
  expect(f.body).toBe('\n\n--\nApp: Yawn Web 2.0.0\nSystem: Chrome 143 on macOS\nLanguage: de-DE\n');
  expect(f.url).toBe(
    'mailto:support@borodutch.com?subject=Yawn%20feedback%20%28Web%202.0.0%29&body=%0D%0A%0D%0A--%0D%0AApp%3A%20Yawn%20Web%202.0.0%0D%0ASystem%3A%20Chrome%20143%20on%20macOS%0D%0ALanguage%3A%20de-DE%0D%0A',
  );
  expect(f.text).toBe('To: support@borodutch.com\nSubject: Yawn feedback (Web 2.0.0)\n\nApp: Yawn Web 2.0.0\nSystem: Chrome 143 on macOS\nLanguage: de-DE\n');
});

it('leaves out empty details', () => {
  expect(feedbackEmail({ platform: 'Web', version: '2.0.0', system: '', language: 'en-US' }).body).toBe('\n\n--\nApp: Yawn Web 2.0.0\nLanguage: en-US\n');
});
