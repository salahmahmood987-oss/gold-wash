import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.goldwash.app',
  appName: 'Gold Wash',
  webDir: 'dist',
  backgroundColor: '#111111',
  android: {
    allowMixedContent: true,
  },
  server: {
    cleartext: true,
  },
}

export default config
