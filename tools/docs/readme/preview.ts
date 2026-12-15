// E.5 · Rendering check of README.md and README.es.md as GitHub renders them: the Markdown is converted by GitHub's own
// API (`gh api /markdown`, mode gfm, repository context), styled with github-markdown-css (light and dark through
// prefers-color-scheme) and shown in Chrome at desktop (1280 px) and mobile (390 px) widths. Mermaid blocks, which
// GitHub draws client-side, are drawn with the mermaid of tools/docs (12.4.1) in the matching theme; GitHub's own
// drawing may differ in details. For each case it records: images that did not load, the diagram drawn, horizontal
// overflow of the page, and which image the <picture> element at the top chose (the branding illustration of the theme). Screenshots for the phase E report go to
// docs/technical/validation/readme-preview/ (JPEG). The CSS is downloaded once into tools/docs/.cache (not versioned).
// Usage: node --no-warnings tools/docs/readme/preview.ts
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const CACHE = 'tools/docs/.cache/preview', OUT_DIR = 'docs/technical/validation/readme-preview', OUT = 'docs/technical/validation/readme-preview.json';
const CSS = `${CACHE}/github-markdown.css`, CSS_URL = 'https://cdn.jsdelivr.net/npm/github-markdown-css@5.8.1/github-markdown.css';
mkdirSync(abs(CACHE), { recursive: true }); mkdirSync(abs(OUT_DIR), { recursive: true });
if (!existsSync(abs(CSS))) execFileSync('curl', ['-sSfL', '-o', abs(CSS), CSS_URL]);
const MERMAID = abs('tools/docs/node_modules/mermaid/dist/mermaid.min.js');
const DOCS = { en: 'README.md', es: 'README.es.md' } as const;

function page(doc: string): string {
  const req = `${CACHE}/req.json`;
  writeFileSync(abs(req), JSON.stringify({ text: readFileSync(abs(doc), 'utf8'), mode: 'gfm', context: 'fabriirguez/Airport-HRI-Lab' }));
  let html = execFileSync('gh', ['api', '-X', 'POST', '/markdown', '--input', abs(req)], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 });
  // GitHub replaces the mermaid block by a sandboxed viewer; here it is drawn by mermaid.js from the same source
  html = html.replace(/<section class="js-render-needs-enrichment[\s\S]*?<pre lang="mermaid"[^>]*>([\s\S]*?)<\/pre>[\s\S]*?<\/section>/g, (_a, code: string) => `<pre class="mermaid">${code}</pre>`);
  // GitHub adds the heading ids on the page; the API output has none
  html = html.replace(/<h([1-6]) dir="auto">([\s\S]*?)<\/h\1>/g, (_a, n: string, inner: string) => { const id = inner.replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'); return `<h${n} dir="auto" id="${id}">${inner}</h${n}>`; });
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="${pathToFileURL(REPO + '/').href}">
<link rel="stylesheet" href="${pathToFileURL(abs(CSS)).href}">
<style>body{margin:0;background:var(--bgColor-default,#fff)} @media (prefers-color-scheme: dark){body{background:#0d1117}} .markdown-body{box-sizing:border-box;max-width:1012px;margin:0 auto;padding:32px} @media (max-width:767px){.markdown-body{padding:16px}}</style>
<script src="${pathToFileURL(MERMAID).href}"></script></head><body><article class="markdown-body">${html}</article>
<script>window.__done = mermaid.run({ querySelector: 'pre.mermaid' }).then(() => true, (e) => String(e));</script></body></html>`;
}

const VIEWPORTS = { desktop: { width: 1280, height: 900 }, mobile: { width: 390, height: 844 } } as const;
const browser = await chromium.launch({ channel: 'chrome', args: ['--allow-file-access-from-files'] });
const rows: Array<Record<string, unknown>> = [], shots: string[] = [];
try {
  for (const lang of ['en', 'es'] as const) {
    const file = abs(`${CACHE}/readme.${lang}.html`); writeFileSync(file, page(DOCS[lang]));
    for (const [vp, size] of Object.entries(VIEWPORTS)) for (const scheme of ['light', 'dark'] as const) {
      const p = await browser.newPage({ viewport: size, deviceScaleFactor: vp === 'mobile' ? 2 : 1 });
      await p.emulateMedia({ colorScheme: scheme });
      await p.goto(pathToFileURL(file).href); await p.waitForLoadState('networkidle');
      const mermaid = await p.evaluate(() => (window as unknown as { __done: Promise<unknown> }).__done);
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return {
          images: imgs.length, broken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
          logo: (document.querySelector('picture img') as HTMLImageElement | null)?.currentSrc.split('/').pop() ?? null,
          diagrams: document.querySelectorAll('pre.mermaid svg').length,
          pageWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth, height: document.documentElement.scrollHeight,
        };
      });
      rows.push({ readme: DOCS[lang], viewport: vp, scheme, mermaid, ...r, overflow: r.pageWidth > r.viewportWidth });
      // screenshots for the report: the first screen of every case, the whole page of English desktop light
      const name = `${lang}-${vp}-${scheme}`;
      const top = `${OUT_DIR}/${name}-top.png`; await p.screenshot({ path: abs(top) }); shots.push(top);
      if (lang === 'en' && vp === 'desktop' && scheme === 'light') { const full = `${OUT_DIR}/${name}-full.png`; await p.screenshot({ path: abs(full), fullPage: true }); shots.push(full); }
      // mobile: two sections with tables and image grids, where narrow screens are hardest
      if ((lang === 'en' && vp === 'mobile' && scheme === 'light') || (lang === 'es' && vp === 'mobile' && scheme === 'dark')) {
        for (const [tag, id] of lang === 'en' ? [['simulation', 'live-simulation'], ['results', 'verification-results']] : [['simulation', 'simulación-en-vivo'], ['results', 'resultados-de-verificación']]) {
          await p.evaluate((i) => document.getElementById(i)?.scrollIntoView(), id!); await p.waitForTimeout(150);
          const s = `${OUT_DIR}/${name}-${tag}.png`; await p.screenshot({ path: abs(s) }); shots.push(s);
        }
      }
      await p.close();
    }
  }
} finally { await browser.close(); }
// JPEG at a reduced width (size budget); the full page at 560 px wide
const jpgs = shots.map((png) => { const jpg = png.replace(/\.png$/, '.jpg'); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', png.endsWith('-full.png') ? '62' : '72', '--resampleWidth', png.endsWith('-full.png') ? '560' : png.includes('-mobile-') ? '390' : '1000', abs(png), '--out', abs(jpg)], { stdio: 'ignore' }); rmSync(abs(png)); return jpg; });
const ok = rows.every((r) => (r['broken'] as unknown[]).length === 0 && r['diagrams'] === 1 && r['mermaid'] === true && r['overflow'] === false && r['logo'] === `branding-${r['scheme']}.jpg`);
writeFileSync(abs(OUT), JSON.stringify({ note: 'README.md and README.es.md rendered by the GitHub Markdown API (gfm, repository context) with github-markdown-css 5.8.1 in Chrome; Mermaid drawn locally with mermaid 12.4.1 (GitHub draws it in its own viewer). overflow = the page is wider than the viewport.', rows, screenshots: jpgs, passed: ok }, null, 2) + '\n');
const tools = { chrome: 'system Chrome (Playwright channel)', 'github-markdown-css': '5.8.1', mermaid: '12.4.1' };
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/readme/preview.ts', sources: ['tools/docs/readme/preview.ts', DOCS.en, DOCS.es], tools });
for (const j of jpgs) record(j, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/readme/preview.ts', variant: j.split('/').pop()!.replace('.jpg', ''), sources: ['tools/docs/readme/preview.ts', DOCS.en, DOCS.es], tools, limitations: ['Local approximation of the GitHub page: the API HTML with github-markdown-css, not the full github.com layout; Mermaid drawn by mermaid.js.'] });
for (const r of rows) console.log(`${r['readme']} · ${r['viewport']} · ${r['scheme']} · images ${r['images']} (broken ${(r['broken'] as unknown[]).length}) · diagram ${r['diagrams']} · logo ${r['logo']} · width ${r['pageWidth']}/${r['viewportWidth']}${r['overflow'] ? ' OVERFLOW' : ''} · height ${r['height']}`);
console.log(ok ? 'PREVIEW OK' : 'PREVIEW FAILED');
if (!ok) process.exitCode = 1;
