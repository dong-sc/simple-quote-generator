import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { after, beforeEach, test } from 'node:test';

const output = mkdtempSync(join(tmpdir(), 'tool-storage-test-'));
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc',
  'src/utils/storage.ts', 'src/utils/calculation.ts', '--outDir', output, '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck']);
const require = createRequire(import.meta.url);
const storage = require(join(output, 'utils/storage.js'));
const store = require(join(output, 'utils/documentStore.js'));
const { calculateTotals } = require(join(output, 'utils/calculation.js'));
const { getTodayString } = require(join(output, 'utils/date.js'));
const adapter = storage.documentAdapter;
after(() => { delete globalThis.localStorage; rmSync(output, { recursive: true, force: true }); });

let values;
function memoryStorage() {
  values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}
beforeEach(memoryStorage);

const KEY = 'dong-tools:quote:v2';
const LEGACY = 'simple-quote-generator.quote-data';

function doc(patch = {}) {
  return { ...adapter.createBlank(), id: store.createId(), sent: false, ...patch };
}
function envelope(documents, patch = {}) {
  const first = documents[0]?.id;
  return { format: 'dong-tools-quote', version: 2, revision: 'r1', activeId: typeof first === 'string' ? first : '',
    documents, ...patch };
}

// ---- 遷移 ----
test('the old single-document key migrates into documents[0] and stays in place', () => {
  const legacy = { ...adapter.createBlank(), title: '舊的報價單', issuerCompany: '小工作室',
    clientCompany: '舊客戶', issueDate: '2026-11-20' };
  delete legacy.discountEnabled;
  const raw = JSON.stringify(legacy);
  values.set(LEGACY, raw);
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'migrated');
  assert.equal(loaded.store.format, 'dong-tools-quote');
  assert.equal(loaded.store.version, 2);
  assert.equal(loaded.store.documents.length, 1);
  const [first] = loaded.store.documents;
  assert.equal(first.title, '舊的報價單');
  assert.equal(first.clientCompany, '舊客戶');
  assert.equal(first.sent, false);
  assert.equal(typeof first.id, 'string');
  assert.equal(loaded.store.activeId, first.id);
  // 折扣開關出現以前的草稿都有套用折扣。
  assert.equal(first.discountEnabled, true);
  assert.equal(persistence.save(loaded.store), 'saved');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].title, '舊的報價單');
  assert.equal(values.get(LEGACY), raw, 'old key is left untouched');
  // 第二次載入讀 v2，不再遷移。
  assert.equal(store.createPersistence(adapter).load().status, 'loaded');
});

test('a legacy draft with odd values is repaired, and an unreadable one is left alone', () => {
  values.set(LEGACY, JSON.stringify({ title: '舊稿', currency: 'EUR', items: [{ name: '攝影', quantity: '2' }],
    taxRate: 'abc', issuerLogoImage: 'javascript:alert(1)' }));
  const migrated = store.createPersistence(adapter).load().store.documents[0];
  assert.equal(migrated.currency, 'TWD');
  assert.equal(migrated.items[0].name, '攝影');
  assert.equal(migrated.items[0].quantity, 2);
  assert.equal(migrated.taxRate, 5);
  assert.equal(migrated.issuerLogoImage, '');
  memoryStorage();
  values.set(LEGACY, '{broken');
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'legacy-unreadable');
  assert.equal(loaded.store.documents.length, 0);
  assert.equal(values.get(LEGACY), '{broken');
});

test('the v2 key wins over the old key', () => {
  values.set(LEGACY, JSON.stringify({ title: '舊的' }));
  values.set(KEY, JSON.stringify(envelope([doc({ title: '新的' })])));
  const loaded = store.createPersistence(adapter).load();
  assert.equal(loaded.status, 'loaded');
  assert.equal(loaded.store.documents[0].title, '新的');
});

// ---- 驗證 ----
test('validation rejects the wrong format, version and size', () => {
  const good = envelope([doc()]);
  assert.throws(() => store.parseStore(adapter, { ...good, format: 'dong-tools-payment' }), /不是報價單的備份檔/);
  assert.throws(() => store.parseStore(adapter, { ...good, version: 1 }), /版本不符/);
  assert.throws(() => store.parseStore(adapter, null), store.StoreError);
  assert.throws(() => store.parseStore(adapter, [good]), store.StoreError);
  const text = JSON.stringify(good);
  assert.throws(() => store.parseBackupText(adapter, text, 5 * 1024 * 1024 + 1), /5 MB/);
  assert.throws(() => store.parseBackupText(adapter, '{not json', 9), /無法讀取/);
  assert.equal(store.parseBackupText(adapter, text, text.length).documents.length, 1);
});

test('validation rejects bad field types', () => {
  const bad = [
    { documents: 'x' },
    { revision: 3 },
    { activeId: null },
  ];
  for (const patch of bad) {
    assert.throws(() => store.parseStore(adapter, envelope([doc()], patch)), store.StoreError);
  }
  const badDocs = [
    { sent: 'no' },
    { id: '' },
    { id: 42 },
    { title: 7 },
    { items: 'none' },
    { items: [{ name: 'a', quantity: '2' }] },
    { taxRate: null },
    { discountEnabled: 'yes' },
    { currency: 'EUR' },
    { reimbursableExpenses: { taxTreatment: 'other' } },
    { reimbursableExpenses: [] },
    { issuerLogoImage: 'javascript:alert(1)' },
    { issuerSignatureImage: 'https://example.com/a.png' },
  ];
  for (const patch of badDocs) {
    assert.throws(
      () => store.parseStore(adapter, envelope([doc(patch)])),
      /第 1 份報價單的格式不正確/,
      JSON.stringify(patch),
    );
  }
  const twin = doc();
  assert.throws(() => store.parseStore(adapter, envelope([twin, { ...twin }])), store.StoreError);
});

test('validation accepts empty numeric inputs, images and missing newer fields', () => {
  const partial = doc({ discountAmount: '', issuerLogoImage: 'data:image/png;base64,AAAA' });
  delete partial.showSignatures;
  delete partial.notes;
  const parsed = store.parseStore(adapter, envelope([partial], { activeId: 'missing' }));
  const [first] = parsed.documents;
  assert.equal(first.discountAmount, '');
  assert.equal(first.showSignatures, true);
  assert.equal(first.notes, '');
  assert.equal(first.issuerLogoImage, 'data:image/png;base64,AAAA');
  assert.equal(parsed.activeId, first.id, 'an unknown activeId falls back to the newest document');
});

// ---- 匯入合併 ----
test('import merge adds only new ids and keeps the current document', () => {
  const a = doc({ clientCompany: 'A' });
  const b = doc({ clientCompany: 'B' });
  const c = doc({ clientCompany: 'C' });
  const current = store.parseStore(adapter, envelope([a, b], { activeId: b.id }));
  const incoming = store.parseStore(adapter, envelope([{ ...a, clientCompany: 'A 改過' }, c]));
  const merged = store.mergeStores(adapter, current, incoming);
  assert.equal(merged.added, 1);
  assert.equal(merged.skipped, 1);
  assert.deepEqual(merged.store.documents.map((d) => d.clientCompany), ['A', 'B', 'C']);
  assert.equal(merged.store.activeId, b.id);
  assert.notEqual(merged.store.revision, current.revision);
  const empty = store.createEmptyStore(adapter);
  assert.equal(store.mergeStores(adapter, empty, incoming).store.activeId !== '', true);
});

// ---- 新增與複製 ----
test('a new document copies our party from the newest document and clears the rest', () => {
  const older = doc({ issueDate: '2026-01-05', issuerCompany: '舊名稱' });
  const newest = doc({
    issueDate: '2026-11-30', issuerName: '王小明', issuerCompany: '小明工作室', issuerTaxId: '12345678',
    issuerEmail: 'a@example.com', issuerPhone: '0912', issuerAddress: '台北', issuerWebsite: 'example.com',
    issuerLogoImage: 'data:image/png;base64,TE9HTw==', issuerSignatureImage: 'data:image/png;base64,U0lH',
    clientCompany: '客戶甲', clientName: '陳小姐', quoteNumber: 'Q-001', notes: '備註',
    items: [{ ...adapter.createBlank().items[0], name: '攝影', unitPrice: 9000 }],
  });
  const created = store.createDocument(adapter, [older, newest]);
  assert.equal(created.issuerCompany, '小明工作室');
  assert.equal(created.issuerTaxId, '12345678');
  assert.equal(created.issuerLogoImage, newest.issuerLogoImage);
  assert.equal(created.issuerSignatureImage, newest.issuerSignatureImage);
  assert.equal(created.clientCompany, '');
  assert.equal(created.clientName, '');
  assert.equal(created.quoteNumber, '');
  assert.equal(created.notes, '');
  assert.equal(created.items.length, 1);
  assert.equal(created.items[0].name, '');
  assert.equal(calculateTotals(created).serviceSubtotal, 0);
  assert.equal(created.issueDate, getTodayString());
  assert.equal(created.sent, false);
  assert.ok(![older.id, newest.id].includes(created.id));
  const first = store.createDocument(adapter, []);
  assert.equal(first.issuerCompany, '');
  assert.equal(first.sent, false);
});

test('duplicating copies everything but the date, number and sent state', () => {
  const source = doc({ issueDate: '2026-03-01', quoteNumber: 'Q-9', sent: true, clientCompany: '客戶乙',
    items: [{ ...adapter.createBlank().items[0], name: '剪輯', unitPrice: 5000 }] });
  const copy = store.duplicateDocument(adapter, source);
  assert.equal(copy.clientCompany, '客戶乙');
  assert.equal(copy.items[0].name, '剪輯');
  assert.notEqual(copy.items[0].id, source.items[0].id);
  assert.equal(copy.issueDate, getTodayString());
  assert.equal(copy.quoteNumber, '');
  assert.equal(copy.sent, false);
  assert.notEqual(copy.id, source.id);
  assert.equal(source.items[0].name, '剪輯', 'the source is not mutated');
});

test('documents sort newest first and summarize for the list', () => {
  const a = doc({ issueDate: '2026-02-01', clientCompany: '甲' });
  const b = doc({ issueDate: '2026-12-02', clientName: '乙先生', sent: true,
    items: [{ ...adapter.createBlank().items[0], quantity: 2, unitPrice: 500 }], taxRate: 5 });
  const c = doc({ issueDate: '2026-02-01' });
  const sorted = store.sortDocuments(adapter, [a, b, c]);
  assert.deepEqual(sorted.map((d) => d.id), [b.id, c.id, a.id]);
  const summary = store.summarizeDocument(adapter, b);
  assert.deepEqual(summary, { id: b.id, date: '2026-12-02', sent: true, counterparty: '乙先生',
    amount: 'NT$1,050', payment: '' });
  assert.equal(store.summarizeDocument(adapter, c).counterparty, '');
});

test('backup export warns only when a signature image is included', () => {
  assert.equal(adapter.sensitiveNotice([doc()]), '');
  assert.match(adapter.sensitiveNotice([doc({ issuerSignatureImage: 'data:image/png;base64,AA==' })]), /簽名影像/);
});

// ---- 保存與衝突偵測（沿用第一階段） ----
test('saving round-trips, an empty first visit writes nothing, and clear removes both keys', () => {
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'empty');
  assert.equal(persistence.save(loaded.store), 'skipped');
  assert.equal(values.size, 0);
  const next = { ...loaded.store, documents: [doc({ title: 'Synthetic check' })] };
  assert.equal(persistence.save(next), 'saved');
  assert.equal(store.createPersistence(adapter).load().store.documents[0].title, 'Synthetic check');
  values.set(LEGACY, '{}');
  assert.equal(persistence.clear(), true);
  assert.equal(values.size, 0);
});

test('blocked storage never prevents editing or resetting', () => {
  globalThis.localStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('SecurityError'); },
  };
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'unreadable');
  assert.equal(persistence.save({ ...loaded.store, documents: [doc()] }), 'blocked');
  assert.equal(persistence.clear(), false);
});

test('a failed write keeps the earlier record and a later write recovers', () => {
  let full = false;
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { if (full) throw new Error('QuotaExceededError'); values.set(key, value); },
    removeItem: (key) => values.delete(key),
  };
  const persistence = store.createPersistence(adapter);
  const base = persistence.load().store;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Earlier' })] }), 'saved');
  full = true;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Pending' })] }), 'failed');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].title, 'Earlier');
  full = false;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Recovered' })] }), 'saved');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].title, 'Recovered');
});

test('an unreadable record survives autosave until an explicit reset', () => {
  for (const original of ['{broken', 'null', '[]', '{"format":"dong-tools-quote","version":3}']) {
    memoryStorage();
    values.set(KEY, original);
    const persistence = store.createPersistence(adapter);
    const loaded = persistence.load();
    assert.equal(loaded.status, 'unreadable');
    assert.equal(loaded.raw, original);
    assert.equal(persistence.save({ ...loaded.store, documents: [doc()] }), 'blocked');
    assert.equal(values.get(KEY), original);
    persistence.clear();
    assert.equal(persistence.save({ ...loaded.store, documents: [doc({ title: 'Fresh start' })] }), 'saved');
  }
});

test('another tab update or deletion prevents stale autosave', () => {
  for (const externalValue of [JSON.stringify(envelope([doc({ title: 'Other tab' })])), null]) {
    memoryStorage();
    values.set(KEY, JSON.stringify(envelope([doc({ title: 'Shared' })])));
    const persistence = store.createPersistence(adapter);
    const loaded = persistence.load();
    if (externalValue === null) values.delete(KEY);
    else values.set(KEY, externalValue);
    const pending = { ...loaded.store, documents: [doc({ title: 'Unsaved local edits' })] };
    assert.equal(persistence.save(pending), 'conflict');
    assert.equal(values.get(KEY) ?? null, externalValue);
    assert.equal(persistence.save(pending), 'blocked');
    persistence.clear();
    assert.equal(persistence.save(pending), 'saved');
  }
});

test('the storage event marks changes from other tabs only', () => {
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  const next = { ...loaded.store, documents: [doc()] };
  persistence.save(next);
  assert.equal(persistence.noteExternalChange(values.get(KEY)), false);
  assert.equal(persistence.noteExternalChange('{"changed":true}'), true);
  assert.equal(persistence.save(next), 'blocked');
});

// ---- 計算（沿用） ----
test('synthetic calculation boundaries: empty, NaN, decimals, discount and tax', () => {
  const base = adapter.createBlank();
  const item = { ...base.items[0], quantity: 2.5, unitPrice: 100 };
  let result = calculateTotals({ ...base, items: [item], discountEnabled: true,
    discountAmount: 50, taxRate: 5, receivedAmount: 100 });
  assert.equal(result.quoteSubtotal, 210);
  result = calculateTotals({ ...base, items: [], discountAmount: 999,
    taxRate: Number.NaN, receivedAmount: 999 });
  assert.equal(result.quoteSubtotal, 0);
  result = calculateTotals({ ...base, items: [{ ...item, quantity: '', unitPrice: Number.NaN }],
    discountAmount: '', taxRate: '' });
  assert.equal(result.quoteSubtotal, 0);
});

test('quote reimbursement and disabled discount follow form choices', () => {
  const base = adapter.createBlank();
  const data = { ...base, items: [{ ...base.items[0], quantity: 1, unitPrice: 1000 }],
    discountEnabled: false, discountAmount: 999, taxRate: 5,
    reimbursableExpenses: { ...base.reimbursableExpenses, enabled: true,
      hasEstimate: true, estimatedAmount: 100, taxTreatment: 'separate' } };
  assert.equal(calculateTotals(data).estimatedTotal, 1150);
  assert.equal(calculateTotals({ ...data, reimbursableExpenses: {
    ...data.reimbursableExpenses, taxTreatment: 'included' } }).quoteSubtotal, 1155);
});
