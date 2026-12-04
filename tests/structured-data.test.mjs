import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { addFaqPage, faqFromHTML } from '../scripts/structured-data.mjs';

const ORG = 'https://donglinphoto.com/#organization';

test('index.html JSON-LD links the tool to Dong Lin Photo', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1];
  const graph = JSON.parse(json)['@graph'];
  const app = graph.find((node) => node['@type'] === 'WebApplication');
  const org = graph.find((node) => node['@type'] === 'Organization');
  assert.equal(app['@id'], `${app.url}#app`);
  assert.equal(app.isAccessibleForFree, true);
  assert.deepEqual(app.offers, { '@type': 'Offer', price: '0', priceCurrency: 'TWD' });
  assert.deepEqual(app.author, { '@id': ORG });
  assert.deepEqual(app.publisher, { '@id': ORG });
  assert.deepEqual(app.isPartOf, { '@id': 'https://tools.donglinphoto.com/#website' });
  assert.equal(org['@id'], ORG);
  assert.equal(org.name, 'Dong Lin Photo');
  assert.equal(org.alternateName, '楊東霖攝影');
  assert.equal(org.url, 'https://donglinphoto.com');
});

test('FAQ text comes from the guide and leaves out screen-reader hints', () => {
  const html =
    '<section class="tool-guide-content"><details><summary>A &amp; B？</summary><p>到 <a href="https://donglinphoto.com" target="_blank">donglinphoto.com<span class="sr-only">（另開新分頁）</span></a> 看作品。</p></details></section>';
  assert.deepEqual(faqFromHTML(html), [{ q: 'A & B？', a: '到 donglinphoto.com 看作品。' }]);
  assert.deepEqual(faqFromHTML('<p>沒有使用說明</p>'), []);
});

test('addFaqPage appends one FAQPage to the existing graph', () => {
  const graph = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebApplication', url: 'https://example.com/' }] };
  const html = `<head><script type="application/ld+json">${JSON.stringify(graph)}</script></head>`;
  const faq = [{ q: '問題？', a: '答案 </script>' }];
  const once = addFaqPage(html, faq);
  const twice = addFaqPage(once, faq);
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(twice)[1];
  assert.ok(!json.includes('</script>'));
  const types = JSON.parse(json)['@graph'].map((node) => node['@type']);
  assert.deepEqual(types, ['WebApplication', 'FAQPage']);
  const page = JSON.parse(json)['@graph'][1];
  assert.equal(page['@id'], 'https://example.com/#faq');
  assert.equal(page.mainEntity[0].acceptedAnswer.text, '答案 </script>');
});

test('the page FAQ ends with who made the tool, linked to donglinphoto.com', async () => {
  const { createServer } = await import('vite');
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const { ToolGuide } = await server.ssrLoadModule('/src/components/ToolGuide.tsx');
    const html = renderToStaticMarkup(createElement(ToolGuide));
    const faq = faqFromHTML(html);
    assert.deepEqual(faq.at(-1), {
      q: '這個工具是誰做的？要付費嗎？',
      a: '由 Dong Lin Photo（楊東霖攝影）製作，免費使用，不需註冊。平常主要拍活動、舞台與記者會，接案的報價、請款這些事重複久了，就寫成工具分享出來。需要活動攝影時，可以到 donglinphoto.com 看作品與預約。',
    });
    assert.ok(html.includes('<a href="https://donglinphoto.com" target="_blank" rel="noopener">donglinphoto.com<span class="sr-only">（另開新分頁）</span></a>'));
  } finally {
    await server.close();
  }
});
