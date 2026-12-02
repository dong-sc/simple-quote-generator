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
          瀏覽器拒絕寫入，可能是空間已滿或正在使用私密瀏覽。畫面上的內容仍可編輯與列印，請先匯出備份；也可以刪除用不到的
          {noun}騰出空間。
        </p>
      </div>
    );
  }
  if (saveState === 'conflict') {
    return (
      <div className="cw-note" role="alert">
        <p>
          <b>另一個分頁已更新紀錄，這個畫面的修改不會保存。</b>
          需要留存這個畫面的內容，請先匯出備份，再重新載入。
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
          <b>無法讀取這個瀏覽器保存的{noun}，原資料沒有被覆蓋。</b>
          可以先保留原始資料檔；要重新開始，請按頁尾的「清除此工具的本機紀錄」。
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
          <b>舊版草稿無法讀取。</b>
          原資料仍留在這個瀏覽器，沒有被覆蓋或刪除。
        </p>
      </div>
    );
  }
  return null;
}
