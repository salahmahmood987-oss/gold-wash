import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.goldwash.app',
  appName: 'Gold Wash',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
