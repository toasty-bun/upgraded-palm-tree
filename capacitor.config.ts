import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tidelineapp.app',
  appName: 'Tideline',
  webDir: 'dist',
  backgroundColor: '#17161E',
  plugins: {
    SplashScreen: {
      // The app's own React Splash component (src/components/Splash.jsx)
      // takes over immediately on load and controls its own timing/fade;
      // the native splash only needs to bridge the gap up to that point,
      // so we hide it ourselves as soon as the WebView has painted rather
      // than leaving it to Capacitor's default multi-second auto-hide.
      launchAutoHide: false,
      backgroundColor: '#17161E',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
