import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ovarloud.geopop',
  appName: 'GeoPop',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: true,
    backgroundColor: '#F6F9FF',
  },
  android: {
    backgroundColor: '#F6F9FF',
  },
};

export default config;
