// Renders Mermaid sources (.mmd) to standalone SVG with the docs page (mermaid is a tools/docs dependency, not of the
// simulator). Usage: node --no-warnings tools/docs/diagrams/render-mermaid.ts <file.mmd> [...]   → <file>.svg next to it
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const files = process.argv.slice(2);
const server = spawn('npx', ['vite', '--config', 'tools/docs/web/vite.config.ts'], { cwd: REPO, stdio: 'ignore' });
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch('http://127.0.0.1:5199/')).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
  await p.goto('http://127.0.0.1:5199/'); await p.waitForFunction(() => (window as unknown as { __docsReady?: boolean }).__docsReady === true);
  for (const f of files) {
    const svg = await p.evaluate((def) => (window as unknown as { __docs: { mermaid(d: string): Promise<string> } }).__docs.mermaid(def), readFileSync(abs(f), 'utf8'));
    const out = f.replace(/\.mmd$/, '.svg'); writeFileSync(abs(out), svg);
    record(out, { format: 'svg', reproducibility: 'visual', command: `node --no-warnings tools/docs/diagrams/render-mermaid.ts ${f}`, sources: [f, 'tools/docs/web/main.ts'], tools: { mermaid: '12.4.1' }, limitations: ['Las métricas de texto dependen de las fuentes del navegador.'] });
    console.log(out);
  }
  await b.close();
} finally { server.kill(); }
