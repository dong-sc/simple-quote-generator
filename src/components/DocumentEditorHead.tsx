import { EDITOR_TITLE_ID } from '../hooks/useDocumentStore';
import { rocShortDate } from '../utils/date';

interface DocumentEditorHeadProps {
  noun: string;
  title: string;
  date: string;
  sent: boolean;
  onToggleSent: () => void;
  onDelete: () => void;
}

// 編輯區標題：文件名稱、送出狀態與刪除（只作用於目前文件；§7.1、§7.3）。
export function DocumentEditorHead({
  noun,
  title,
  date,
  sent,
  onToggleSent,
  onDelete,
}: DocumentEditorHeadProps) {
  const dateText = rocShortDate(date);

  return (
    <div className="cw-editor-head">
      <div className="cw-editor-heading">
        <p className="cw-editor-kicker">
          {noun}
          {dateText ? `・${dateText}` : ''}・{sent ? '已送出' : '整理中'}
        </p>
        <h2 id={EDITOR_TITLE_ID} tabIndex={-1}>
          {title}
        </h2>
      </div>
      <div className="cw-editor-actions">
        <button className="button small" type="button" onClick={onToggleSent}>
          {sent ? '恢復編輯' : '標記已送出'}
        </button>
        <button className="button quiet danger small" type="button" onClick={onDelete}>
          刪除
        </button>
      </div>
      {sent ? (
        <p className="cw-note cw-editor-note" role="status">
          <b>已標記送出。</b>修改前請先按「恢復編輯」。
        </p>
      ) : null}
    </div>
  );
}
