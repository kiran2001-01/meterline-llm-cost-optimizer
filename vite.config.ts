import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the same build works on GitHub Pages subpath and Vercel/Netlify root.
  base: './',
  plugins: [react(), tailwindcss()],
});
