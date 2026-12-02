import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
after(async () => {
  await server.close();
  delete globalThis.localStorage;
});

test('rocDate follows the Casework short and long forms', async () => {
  const { rocDate } = await server.ssrLoadModule('/src/utils/date.ts');
  assert.equal(rocDate('2026-12-02'), '115 年 12 月 2 日');
  assert.equal(rocDate('2026-12-02', true), '中華民國 115 年 12 月 2 日');
  assert.equal(rocDate(''), '');
});

test('the printed quote uses ROC dates and no ISO dates', async () => {
  const { createDefaultQuoteData } = await server.ssrLoadModule('/src/utils/defaultQuote.ts');
  const { calculateTotals } = await server.ssrLoadModule('/src/utils/calculation.ts');
  const { QuotePreview } = await server.ssrLoadModule('/src/components/QuotePreview.tsx');
  const { generateQuotePlainText } = await server.ssrLoadModule('/src/utils/quoteText.ts');
  const data = { ...createDefaultQuoteData(), issueDate: '2026-12-02', validUntilDays: 30 };
  const totals = calculateTotals(data);
  const html = renderToStaticMarkup(createElement(QuotePreview, { data, totals }));
  assert.ok(html.includes('115 年 12 月 2 日'));
  assert.ok(html.includes('116 年 1 月 1 日'));
  assert.ok(html.includes('中華民國 115 年 12 月 2 日'));
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(html));
  assert.ok(!html.includes('Quotation'));
  const text = generateQuotePlainText(data, totals);
  assert.ok(text.includes('報價日期：115 年 12 月 2 日'));
});

test('the page has one print action and a footer reset instead of a toolbar clear', async () => {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const html = renderToStaticMarkup(createElement(App));
  assert.equal(html.match(/class="button primary"/g)?.length, 1);
  assert.ok(html.includes('列印／另存 PDF'));
  assert.ok(html.includes('清除此工具的本機紀錄'));
  assert.ok(!html.includes('清空表單'));
  assert.ok(html.indexOf('tool-guide-content') < html.indexOf('cw-footer'));
});
