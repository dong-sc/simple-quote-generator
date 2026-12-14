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

test('the empty state offers a first document and the backup actions', async () => {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const html = renderToStaticMarkup(createElement(App));
  assert.ok(html.includes('我的報價單'));
  assert.ok(html.includes('從一份報價單開始'));
  assert.ok(html.includes('＋ 新增報價單'));
  assert.ok(html.includes('複製成新報價單'));
  assert.ok(html.includes('↓ 匯出備份'));
  assert.ok(html.includes('↑ 匯入備份'));
  assert.ok(html.includes('重要內容請先匯出備份'));
  assert.ok(!html.includes('報價單預覽'), 'the preview is hidden without documents');
  // 工具列順序：新增、複製在左，列印在最後。
  const order = ['＋ 新增報價單', '複製成新報價單', '↓ 匯出備份', '↑ 匯入備份', '複製文字版',
    '匯出 Excel 資料表', '列印／另存 PDF'].map((label) => html.indexOf(label));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test('saved documents render as a list with the active one pressed and sent ones locked', async () => {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const { createDefaultQuoteData } = await server.ssrLoadModule('/src/utils/defaultQuote.ts');
  const base = createDefaultQuoteData();
  const documents = [
    { ...base, id: 'a', sent: false, issueDate: '2026-11-02', clientCompany: '甲公司' },
    { ...base, id: 'b', sent: true, issueDate: '2026-12-02', clientName: '',
      items: [{ ...base.items[0], quantity: 1, unitPrice: 1000 }] },
  ];
  const saved = JSON.stringify({ format: 'dong-tools-quote', version: 2, revision: 'r', activeId: 'b', documents });
  const previous = globalThis.localStorage;
  globalThis.localStorage = { getItem: (key) => (key === 'dong-tools:quote:v2' ? saved : null),
    setItem() {}, removeItem() {} };
  try {
    const html = renderToStaticMarkup(createElement(App));
    assert.equal(html.match(/aria-pressed="true"/g)?.length, 1);
    assert.ok(html.indexOf('115/12/2') < html.indexOf('115/11/2'), 'newest first');
    assert.ok(html.includes('未填客戶'));
    assert.ok(html.includes('NT$1,050'));
    assert.ok(html.includes('已送出'));
    assert.ok(/<fieldset class="cw-fieldset" disabled=""/.test(html));
    assert.ok(html.includes('已送出，內容已鎖定。'));
    assert.ok(html.includes('恢復編輯'));
    assert.ok(html.includes('報價單預覽'));
  } finally {
    globalThis.localStorage = previous;
  }
});
