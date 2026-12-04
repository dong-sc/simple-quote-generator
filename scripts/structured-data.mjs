// 建置時把頁面上看得到的常見問題寫進 JSON-LD 的 FAQPage。
// 文字直接讀預先輸出的 <details>，不另寫一份，避免頁面與結構化資料不一致。

const decode = (s) =>
  s
    .replace(/<span class="sr-only">[\s\S]*?<\/span>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** 讀使用說明裡的 <details><summary>問題</summary><p>答案</p></details>；螢幕閱讀器專用的提示不算進答案。 */
export function faqFromHTML(html) {
  const guide = /<section class="tool-guide-content"[\s\S]*?<\/section>/.exec(html);
  if (!guide) return [];
  return [...guide[0].matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map(
    ([, q, a]) => ({ q: decode(q), a: decode(a) }),
  );
}

const JSON_LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;

/** 在頁面既有的 JSON-LD @graph 加上 FAQPage；JSON 放回 <script> 前把 < 轉義。 */
export function addFaqPage(html, faq) {
  const match = JSON_LD.exec(html);
  if (!match) throw new Error('Missing JSON-LD');
  const data = JSON.parse(match[1]);
  const app = data['@graph']?.find((node) => node['@type'] === 'WebApplication');
  if (!app) throw new Error('Missing WebApplication in JSON-LD @graph');
  data['@graph'] = data['@graph'].filter((node) => node['@type'] !== 'FAQPage');
  data['@graph'].push({
    '@type': 'FAQPage',
    '@id': `${app.url}#faq`,
    mainEntity: faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  });
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return html.replace(JSON_LD, () => `<script type="application/ld+json">${json}</script>`);
}
