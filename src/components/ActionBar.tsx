import { useRef } from 'react';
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

// 工具列（docs/casework-design.md §2.5、§7.1）：左邊文件操作，右邊匯出類，主按鈕在最右側。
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

  return (
    <div className="cw-toolbar" role="toolbar" aria-label={`${noun}操作`}>
      <div className="cw-toolbar-group is-documents">
        <button className="button" type="button" onClick={onNew}>
          ＋ 新增{noun}
        </button>
        <button className="button" type="button" disabled={!hasDocument} onClick={onDuplicate}>
          複製成新{noun}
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
        <button
          className="button"
          type="button"
          disabled={!hasAnyDocument}
          onClick={onExportBackup}
        >
          ↓ 匯出備份
        </button>
        <button className="button" type="button" onClick={() => fileRef.current?.click()}>
          ↑ 匯入備份
        </button>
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
        <button className="button" type="button" disabled={!hasDocument} onClick={onCopyText}>
          複製文字版
        </button>
        {onExportExcel ? (
          <button className="button" type="button" disabled={!hasDocument} onClick={onExportExcel}>
            匯出 Excel 資料表
          </button>
        ) : null}
        <button className="button primary" type="button" disabled={!hasDocument} onClick={onPrint}>
          列印／另存 PDF
        </button>
      </div>
    </div>
  );
}
