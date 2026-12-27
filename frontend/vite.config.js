import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Keeps the 3D engine out of the first download: the page is readable before any of it arrives.
  build: {
    chunkSizeWarningLimit: 950,
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 2 }, { name: 'three', test: /node_modules[\\/]three[\\/]/ }, { name: 'fiber', test: /node_modules[\\/](@react-three|gsap|its-fine|zustand)[\\/]/ }] } } },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
