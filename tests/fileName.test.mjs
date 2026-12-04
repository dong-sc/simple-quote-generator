import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { after, test } from 'node:test';

const output = mkdtempSync(join(tmpdir(), 'tool-filename-test-'));
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc',
  'src/utils/fileName.ts', '--outDir', output, '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck']);
const require = createRequire(import.meta.url);
const { fileName, documentFileName } = require(join(output, 'utils/fileName.js'));
const { documentAdapter } = require(join(output, 'utils/storage.js'));
after(() => rmSync(output, { recursive: true, force: true }));

test('file names follow 類型_對象_案名_日期', () => {
  const d = documentAdapter.createBlank();
  d.clientCompany = '某某公司'; d.title = '年會活動攝影'; d.issueDate = '2026-12-04';
  assert.equal(documentFileName(d), '報價單_某某公司_年會活動攝影_2026-12-04');
  d.clientCompany = ''; d.clientName = ''; d.title = '報價單';
  assert.equal(documentFileName(d), '報價單_2026-12-04');
});

test('unsafe characters and line breaks are cleaned', () => {
  assert.equal(fileName('報價單', 'A/B 公司', ' 年會\n攝影 ', ''), '報價單_A-B 公司_年會 攝影');
});
