// -----------------------------------------------------------------------
// vite.config.js
// WHAT: Tells Vite (our build tool) to use React.
// WHY:  Without this, Vite wouldn't know how to handle .jsx files.
// -----------------------------------------------------------------------
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Why: GitHub Pages needs explicit base path so assets resolve correctly under /repo-name/
export default defineConfig({
  // Base path for GitHub Pages user/org site: https://frndlyfrags.github.io/Landslide-Alert/
  base: "/Landslide-Alert/",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // Keep the heaviest libs isolated so they only download on first use
    // (dashboard/admin view), not on the public landing page.
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'framer-motion'],
          maps: ['maplibre-gl'],
          charts: ['recharts'],
        },
      },
    },
  },
});
 
