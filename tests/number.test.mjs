import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
const { cleanNumberText, parseNumberText } = await server.ssrLoadModule('/src/utils/number.ts');

test('typed and pasted amounts are cleaned without changing their value', () => {
  assert.equal(parseNumberText('15,000'), 15000);
  assert.equal(parseNumberText('NT$ 15,000.00'), 15000);
  assert.equal(parseNumberText('１５，０００'), 15000);
  assert.equal(cleanNumberText('015000'), '15000');
  assert.equal(parseNumberText('0.5'), 0.5);
  assert.equal(cleanNumberText('12.'), '12.');
  assert.equal(parseNumberText('12.'), 12);
  assert.equal(parseNumberText('.'), '');
  assert.equal(parseNumberText(''), '');
  assert.equal(parseNumberText('7.5', true), 7);
});
