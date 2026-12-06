import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // a version stamp shown on the title screen, so we can tell which build an iPad is really running
  define: { __BUILD__: JSON.stringify(new Date().toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    // Patrick plays from a home-screen app on the iPad. GitHub Pages lets the iPad keep an old index.html for up to 10
    // minutes, and that old page asked for game files with old names that a new push had deleted, so the app would not load.
    // Same file names every build: an old page still finds the game files.
    rollupOptions: { output: { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } },
  },
  server: { host: true },
});
