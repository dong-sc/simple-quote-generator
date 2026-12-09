// Casework 共用檔檢查。
// casework-shared.json 列出的檔案來自 dong-tools-suite/shared/casework-react，三個工具（報價、範圍、請款）必須一模一樣。
// 這個測試失敗，代表有人直接改了這個 repo 裡的共用檔：請改回來，到 dong-tools-suite 改共用版本後再同步。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('casework-shared.json', root), 'utf8'));

test('Casework 共用檔沒有在這個 repo 單獨修改', () => {
  const changed = Object.entries(manifest.files).filter(([path, hash]) => {
    let actual;
    try {
      actual = createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');
    } catch {
      return true;
    }
    return actual !== hash;
  });
  assert.deepEqual(
    changed.map(([path]) => path),
    [],
    '這些是 Casework 共用檔，請到 dong-tools-suite/shared/casework-react 修改，再執行 npm run casework:sync',
  );
});
