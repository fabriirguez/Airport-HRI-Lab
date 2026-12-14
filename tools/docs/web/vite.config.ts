// Documentation-only pages (not part of the app bundle): render and export the REAL builders and React scene in a
// browser. Run: npx vite --config tools/docs/web/vite.config.ts   (port 5199) · pages: / (robot), /terminal.html (T4)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({ root, plugins: [react()], server: { port: 5199, strictPort: true, host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] } }, logLevel: 'warn' });
