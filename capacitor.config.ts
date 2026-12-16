import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.egenesio.sudoku',
  appName: 'Sudoku',
  webDir: 'www',
  plugins: {
    SystemBars: {
      // index.html has viewport-fit=cover; telling Capacitor up front avoids
      // a layout jump and lets new WebViews (>= 140) draw under the bars
      initialViewportFitValueHint: 'cover',
    },
    SplashScreen: {
      // native/bridge.js hides it once the game has rendered
      launchAutoHide: false,
      showSpinner: false,
    },
    LocalNotifications: {
      // the daily reminder and the monthly Ko-fi note (native/ui.js);
      // a one-colour sudoku box in the status bar, tinted with the accent
      smallIcon: 'ic_stat_sudoku',
      iconColor: '#8fa8ff',
    },
  },
};

export default config;
