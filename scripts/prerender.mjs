import { readFile, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { addFaqPage, faqFromHTML } from './structured-data.mjs';

// Build the public empty form only. No browser drafts or user files are available
// in this build process; effects (storage writes and counters) never run here.
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const markup = renderToStaticMarkup(createElement(App));
  const file = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  const start = html.indexOf('<div id="root">');
  const end = html.indexOf('<!-- /root -->', start);
  if (start < 0 || end < 0) throw new Error('Missing app root boundary');
  if (!markup.includes('class="tool-guide-content"')) throw new Error('Missing public guide');
  if (!markup.includes('class="workspace" aria-label="報價單製作工作區" inert=""')) {
    throw new Error('The static form must stay inert until the client restores its local draft');
  }
  // The guide and footer are part of the app markup; only the workspace stays inert
  // until the client restores its local draft, so the guide stays readable without JS.
  // 常見問題只出現在預先輸出的 HTML，所以 FAQPage 在這裡從同一份 markup 產生。
  const faq = faqFromHTML(markup);
  if (!faq.length) throw new Error('Missing FAQ in public guide');
  const page = html.slice(0, start) + `<div id="root">${markup}</div>\n    ` + html.slice(end);
  await writeFile(file, addFaqPage(page, faq));
} finally {
  await server.close();
}
