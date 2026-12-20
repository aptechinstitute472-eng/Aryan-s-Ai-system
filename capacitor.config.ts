/**
 * Capacitor Android Configuration for ARYAN AI
 * Target artifact: ARYAN-AI.apk
 *
 * Setup steps:
 *   npm install @capacitor/core @capacitor/cli @capacitor/android
 *   npx cap add android
 *   npm run build
 *   npx cap sync android
 *   npx cap open android
 */
const config = {
  appId: 'com.aryanai.app',
  appName: 'ARYAN AI',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0B1220',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#0B1220',
    scheme: 'ARYAN AI',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#0B1220',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
