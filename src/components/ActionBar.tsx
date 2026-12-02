interface ActionBarProps {
  statusMessage: string;
  onCopyText: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
}

export function ActionBar({
  statusMessage,
  onCopyText,
  onExportExcel,
  onPrint,
}: ActionBarProps) {
  return (
    <div className="cw-toolbar" role="toolbar" aria-label="報價單操作">
      <div className="cw-toolbar-group">
        <button className="button primary" type="button" onClick={onPrint}>
          列印／另存 PDF
        </button>
        <button className="button" type="button" onClick={onCopyText}>
          複製文字版
        </button>
        <button className="button" type="button" onClick={onExportExcel}>
          匯出 Excel 資料表
        </button>
      </div>
      <span className="cw-toolbar-status" role="status" aria-live="polite">
        {statusMessage}
      </span>
    </div>
  );
}
