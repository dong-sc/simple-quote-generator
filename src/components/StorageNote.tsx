import type { SaveState } from '../hooks/useDocumentStore';
import type { LoadStatus } from '../utils/documentStore';

interface StorageNoteProps {
  noun: string;
  saveState: SaveState;
  loadStatus: LoadStatus;
  onReload: () => void;
  onDownloadRaw: () => void;
}

// 本機紀錄的提示：寫入失敗、其他分頁改過、讀不到原紀錄（§7.4）。
export function StorageNote({
  noun,
  saveState,
  loadStatus,
  onReload,
  onDownloadRaw,
}: StorageNoteProps) {
  if (saveState === 'failed') {
    return (
      <div className="cw-note" role="alert">
        <p>
          <b>這次的修改沒有保存。</b>
          瀏覽器拒絕寫入（空間已滿或私密瀏覽）。請先匯出備份，或刪除用不到的{noun}。
        </p>
      </div>
    );
  }
  if (saveState === 'conflict') {
    return (
      <div className="cw-note" role="alert">
        <p>
          <b>另一個分頁已更新，這裡的修改不會保存。</b>
          要留存請先匯出備份，再重新載入。
        </p>
        <div className="cw-note-actions">
          <button className="button small" type="button" onClick={onReload}>
            重新載入本機紀錄
          </button>
        </div>
      </div>
    );
  }
  if (saveState === 'unreadable') {
    return (
      <div className="cw-note" role="alert">
        <p>
          <b>讀不到保存的{noun}，原資料沒有被覆蓋。</b>
          可先保留原始資料檔；要重來，按頁尾的「清除此工具的本機紀錄」。
        </p>
        <div className="cw-note-actions">
          <button className="button small" type="button" onClick={onDownloadRaw}>
            保留原始資料檔
          </button>
          <button className="button small" type="button" onClick={onReload}>
            重新載入本機紀錄
          </button>
        </div>
      </div>
    );
  }
  if (loadStatus === 'legacy-unreadable') {
    return (
      <div className="cw-note" role="status">
        <p>
          <b>舊版草稿無法讀取，</b>原資料仍留在這個瀏覽器。
        </p>
      </div>
    );
  }
  return null;
}
