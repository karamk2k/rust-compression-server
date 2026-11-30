import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

// The Rust server serves the build from web/assets/app/ and the HTML pages in
// web/ reference these exact file names (app.js, app.css, live.js, realtime.js),
// so entry and asset names are fixed (no content hashes).
export default defineConfig({
  base: '/assets/app/',
  plugins: [vue()],
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
  build: {
    outDir: '../web/assets/app',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'index.html'),
        live: resolve(__dirname, 'src/entries/live.ts'),
        realtime: resolve(__dirname, 'src/shared/realtime/client.ts'),
      },
      output: {
        minifyInternalExports: false,
        entryFileNames: '[name].js',
        chunkFileNames: 'chunk-[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.names.includes('style.css')) return 'app.css'
          return '[name][extname]'
        },
      },
    },
  },
})
