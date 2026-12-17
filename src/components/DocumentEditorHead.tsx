import { EDITOR_TITLE_ID } from '../hooks/useDocumentStore';
import { rocShortDate } from '../utils/date';
import { HoldButton } from './HoldButton';

interface DocumentEditorHeadProps {
  noun: string;
  title: string;
  date: string;
  sent: boolean;
  onToggleSent: () => void;
  /** confirmed 為 true 時代表已用「按住」確認過，不再跳確認視窗 */
  onDelete: (confirmed?: boolean) => void;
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
        <HoldButton
          className="button quiet danger small"
          label="刪除"
          holdingLabel="按住刪除"
          onHoldComplete={() => onDelete(true)}
          onPress={() => onDelete()}
        />
      </div>
      {sent ? (
        <p className="cw-note cw-editor-note" role="status">
          已送出，內容已鎖定。
        </p>
      ) : null}
    </div>
  );
}
