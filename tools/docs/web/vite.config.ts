// Documentation-only page (not part of the app bundle): renders and exports the REAL robot builders in a browser.
// Run: npx vite --config tools/docs/web/vite.config.ts   (port 5199)
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({ root, server: { port: 5199, strictPort: true, host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] } }, logLevel: 'warn' });
