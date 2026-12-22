import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.borodutch.yawn',
  appName: 'Yawn',
  webDir: 'dist',
  backgroundColor: '#C4D3F7',
  ios: {
    contentInset: 'never',
    preferredContentMode: 'mobile',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
