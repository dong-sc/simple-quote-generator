import { useEffect, useRef } from 'react';
import type { StatusMessage } from '../hooks/useDocumentStore';

interface ActionBarProps {
  noun: string;
  hasDocument: boolean;
  hasAnyDocument: boolean;
  status: StatusMessage | null;
  onNew: () => void;
  onDuplicate: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onCopyText: () => void;
  onExportExcel?: () => void;
  onPrint: () => void;
}

// 工具列（docs/casework-design.md §2.5、§7.1）：畫面上只留新增、複製與列印；
// 文字版、Excel、備份收在「⋯」選單。按鈕的完整名稱放在 aria-label 與 title。
export function ActionBar({
  noun,
  hasDocument,
  hasAnyDocument,
  status,
  onNew,
  onDuplicate,
  onExportBackup,
  onImportBackup,
  onCopyText,
  onExportExcel,
  onPrint,
}: ActionBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);

  // 點選單外面或按 Esc 時收起
  useEffect(() => {
    const close = (event: Event) => {
      const menu = menuRef.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return;
        menu.open = false;
        menu.querySelector('summary')?.focus();
        return;
      }
      if (!menu.contains(event.target as Node)) menu.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const run = (action: () => void) => () => {
    if (menuRef.current) menuRef.current.open = false;
    action();
  };

  return (
    <div className="cw-toolbar" role="toolbar" aria-label={`${noun}操作`}>
      <div className="cw-toolbar-group is-documents">
        <button
          className="button"
          type="button"
          onClick={onNew}
          aria-label={`＋ 新增${noun}`}
          title={`新增${noun}`}
        >
          ＋ 新增
        </button>
        <button
          className="button quiet"
          type="button"
          disabled={!hasDocument}
          onClick={onDuplicate}
          aria-label={`複製成新${noun}`}
          title={`複製成新${noun}`}
        >
          複製
        </button>
      </div>
      <span
        className={status?.tone === 'error' ? 'cw-toolbar-status is-error' : 'cw-toolbar-status'}
        role="status"
        aria-live="polite"
      >
        {status?.text}
      </span>
      <div className="cw-toolbar-group is-output">
        <details className="cw-menu" ref={menuRef}>
          <summary className="button quiet" aria-label="更多：備份、文字版與匯出" title="更多">
            ⋯
          </summary>
          <div className="cw-menu-list">
            <button type="button" disabled={!hasAnyDocument} onClick={run(onExportBackup)}>
              ↓ 匯出備份
            </button>
            <button type="button" onClick={run(() => fileRef.current?.click())}>
              ↑ 匯入備份
            </button>
            <button type="button" disabled={!hasDocument} onClick={run(onCopyText)}>
              複製文字版
            </button>
            {onExportExcel ? (
              <button type="button" disabled={!hasDocument} onClick={run(onExportExcel)}>
                匯出 Excel 資料表
              </button>
            ) : null}
          </div>
        </details>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept="application/json,.json"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) onImportBackup(file);
          }}
        />
        <button
          className="button primary"
          type="button"
          disabled={!hasDocument}
          onClick={onPrint}
          aria-label="列印／另存 PDF"
          title="列印／另存 PDF"
        >
          PDF
        </button>
      </div>
    </div>
  );
}
