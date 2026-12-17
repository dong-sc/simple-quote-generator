import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayString, rocShortDate } from '../utils/date';
import { fileName } from '../utils/fileName';
import { downloadText } from '../utils/download';
import {
  BACKUP_LIMIT_BYTES,
  StoreError,
  createDocument,
  createEmptyStore,
  createId,
  duplicateDocument,
  mergeStores,
  parseBackupText,
  sortDocuments,
  paymentStatusOf,
  summarizeDocument,
  todayString,
  type DocumentStore,
  type LoadStatus,
  type StoredDocument,
} from '../utils/documentStore';
import {
  documentAdapter as adapter,
  documentPersistence as persistence,
  type ToolDocument,
} from '../utils/storage';

// 文件清單、自動保存、鎖定與備份（docs/casework-design.md §7）。三個工具共用同一份。

export type ToolStoredDocument = StoredDocument<ToolDocument>;
type Store = DocumentStore<ToolDocument>;

/** saved：已保存；failed：寫入失敗；conflict：其他分頁改過；unreadable：讀不到原紀錄。 */
export type SaveState = 'saved' | 'failed' | 'conflict' | 'unreadable';

export interface StatusMessage {
  text: string;
  tone: 'ok' | 'error';
}

export const EDITOR_TITLE_ID = 'cw-editor-title';

export function documentLabel(doc: ToolDocument): string {
  const name = adapter.counterpartyOf(doc).trim() || adapter.counterpartyFallback;
  const date = rocShortDate(adapter.dateOf(doc));
  return date ? `${name}・${date}` : name;
}

export function useDocumentStore() {
  const [initial] = useState(() => persistence.load());
  const [store, setStore] = useState<Store>(initial.store);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>(initial.status);
  const [saveState, setSaveState] = useState<SaveState>(
    initial.status === 'unreadable' ? 'unreadable' : 'saved',
  );
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [focusToken, setFocusToken] = useState(0);
  const statusTimer = useRef<number | undefined>(undefined);
  const { noun } = adapter;

  // 每次變更都自動保存；讀不到或被其他分頁改過時，persistence 會拒絕覆寫。
  useEffect(() => {
    const result = persistence.save(store);
    if (result === 'saved' || result === 'skipped') setSaveState('saved');
    else if (result === 'failed') setSaveState('failed');
    else setSaveState((current) => (current === 'unreadable' ? current : 'conflict'));
  }, [store]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== adapter.storageKey) return;
      if (persistence.noteExternalChange(event.newValue)) {
        setSaveState((current) => (current === 'unreadable' ? current : 'conflict'));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (saveState === 'saved') return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveState]);

  useEffect(() => {
    if (focusToken) document.getElementById(EDITOR_TITLE_ID)?.focus();
  }, [focusToken]);

  useEffect(() => () => window.clearTimeout(statusTimer.current), []);

  const showStatus = useCallback((text: string, tone: StatusMessage['tone'] = 'ok') => {
    window.clearTimeout(statusTimer.current);
    setStatus({ text, tone });
    if (tone === 'ok') {
      statusTimer.current = window.setTimeout(() => setStatus(null), 2600);
    }
  }, []);

  const sorted = useMemo(() => sortDocuments(adapter, store.documents), [store.documents]);
  const summaries = useMemo(() => sorted.map((doc) => summarizeDocument(adapter, doc)), [sorted]);
  const active = store.documents.find((doc) => doc.id === store.activeId) ?? null;

  function commit(update: (current: Store) => Store) {
    setStore((current) => ({ ...update(current), revision: createId() }));
  }

  /** 表單變更：依文件自己的 id 寫回，已送出的文件不改。 */
  function updateDocument(next: ToolDocument) {
    const id = (next as Partial<ToolStoredDocument>).id;
    if (!id) return;
    commit((current) => ({
      ...current,
      documents: current.documents.map((doc) =>
        doc.id === id && !doc.sent ? ({ ...next, id, sent: false } as ToolStoredDocument) : doc,
      ),
    }));
  }

  function selectDocument(id: string) {
    if (id === store.activeId) return;
    commit((current) => ({ ...current, activeId: id }));
  }

  function newDocument() {
    const doc = createDocument(adapter, store.documents);
    const carried = store.documents.length > 0;
    commit((current) => ({
      ...current,
      activeId: doc.id,
      documents: [...current.documents, doc],
    }));
    setFocusToken((token) => token + 1);
    showStatus(
      carried ? `已新增${noun}，沿用最近一份的${adapter.ownParty}資料。` : `已新增${noun}。`,
    );
  }

  function duplicateActive() {
    if (!active) return;
    const doc = duplicateDocument(adapter, active);
    commit((current) => ({
      ...current,
      activeId: doc.id,
      documents: [...current.documents, doc],
    }));
    setFocusToken((token) => token + 1);
    showStatus(`已複製成新${noun}，日期改為今天，編號已清空。`);
  }

  function deleteActive(confirmed = false) {
    if (!active) return;
    const message = `刪除「${documentLabel(active)}」這份${noun}？\n刪除後無法復原；需要留存請先匯出備份。`;
    if (!confirmed && !window.confirm(message)) return;
    commit((current) => {
      const documents = current.documents.filter((doc) => doc.id !== active.id);
      return {
        ...current,
        activeId: sortDocuments(adapter, documents)[0]?.id ?? '',
        documents,
      };
    });
    showStatus(`已刪除${noun}。`);
  }

  function toggleSent() {
    if (!active) return;
    const message = active.sent
      ? `恢復編輯這份${noun}？\n已送出的版本若需留存，請先列印或另存 PDF。`
      : `把這份${noun}標記為已送出？\n標記後欄位會鎖定，仍可列印；要修改時再按「恢復編輯」。`;
    if (!window.confirm(message)) return;
    commit((current) => ({
      ...current,
      documents: current.documents.map((doc) =>
        doc.id === active.id ? { ...doc, sent: !doc.sent } : doc,
      ),
    }));
  }

  /** 切換已收款：已送出（鎖定）的文件也能改，所以不走 updateDocument。 */
  function togglePaid() {
    const tracking = adapter.payment;
    if (!active || !tracking) return;
    const paid = Boolean(tracking.paidDateOf(active));
    commit((current) => ({
      ...current,
      documents: current.documents.map((doc) =>
        doc.id === active.id
          ? ({
              ...tracking.withPaidDate(doc, paid ? '' : todayString()),
              id: doc.id,
              sent: doc.sent,
            } as ToolStoredDocument)
          : doc,
      ),
    }));
    showStatus(paid ? '已改回未收款。' : '已標記收款。');
  }

  function exportBackup() {
    if (!store.documents.length) return;
    const notice = adapter.sensitiveNotice(store.documents);
    if (notice && !window.confirm(`${notice}\n繼續匯出備份？`)) return;
    downloadText(JSON.stringify(store), `${fileName(noun, '備份', getTodayString())}.json`);
    showStatus(`已匯出 ${store.documents.length} 份${noun}的備份。`);
  }

  async function importBackup(file: File) {
    try {
      if (file.size > BACKUP_LIMIT_BYTES) throw new StoreError('備份檔超過 5 MB 上限。');
      const incoming = parseBackupText(adapter, await file.text(), file.size);
      const ids = new Set(store.documents.map((doc) => doc.id));
      const added = incoming.documents.filter((doc) => !ids.has(doc.id)).length;
      const skipped = incoming.documents.length - added;
      if (!added) {
        showStatus(
          incoming.documents.length
            ? `備份裡的 ${skipped} 份${noun}都已存在，沒有加入新資料。`
            : `備份裡沒有${noun}。`,
        );
        return;
      }
      const question = skipped
        ? `加入 ${added} 份新${noun}？${skipped} 份已存在，會略過。`
        : `加入 ${added} 份新${noun}？`;
      if (!window.confirm(question)) return;
      setStore((current) => mergeStores(adapter, current, incoming).store);
      showStatus(`已加入 ${added} 份${noun}。`);
    } catch (error) {
      const reason = error instanceof StoreError ? error.message : '無法讀取備份檔。';
      showStatus(`${reason}現有資料沒有變更。`, 'error');
    }
  }

  function clearAll() {
    const count = store.documents.length;
    const message = `要清除這個瀏覽器裡保存的${noun}嗎？\n\n${
      count ? `共 ${count} 份${noun}，` : ''
    }包含上傳的圖片，都會刪除；清除後無法復原。需要留存請先匯出備份。\n不會影響 Dong Tools 其他工具的資料。`;
    if (!window.confirm(message)) return;
    const cleared = persistence.clear();
    setStore(createEmptyStore(adapter));
    setLoadStatus('empty');
    setSaveState('saved');
    showStatus(
      cleared ? '已清除本機紀錄。' : '瀏覽器不允許清除，原資料可能仍在。',
      cleared ? 'ok' : 'error',
    );
  }

  function reloadFromStorage() {
    if (
      saveState === 'conflict' &&
      !window.confirm(
        '重新載入會改用這個瀏覽器保存的內容，這個畫面上未保存的修改會消失。需要留存請先匯出備份。\n繼續重新載入？',
      )
    ) {
      return;
    }
    const result = persistence.load();
    setStore(result.store);
    setLoadStatus(result.status);
    setSaveState(result.status === 'unreadable' ? 'unreadable' : 'saved');
  }

  function downloadRawRecord() {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(adapter.storageKey);
    } catch {
      raw = null;
    }
    if (!raw) {
      showStatus('讀不到原始紀錄，無法另存。', 'error');
      return;
    }
    downloadText(raw, `${fileName(noun, '原始資料', getTodayString())}.json`);
  }

  return {
    noun,
    store,
    active,
    summaries,
    saveState,
    loadStatus,
    status,
    showStatus,
    updateDocument,
    selectDocument,
    newDocument,
    duplicateActive,
    deleteActive,
    toggleSent,
    togglePaid,
    paymentStatus: active ? paymentStatusOf(adapter, active) : ('' as const),
    exportBackup,
    importBackup,
    clearAll,
    reloadFromStorage,
    downloadRawRecord,
  };
}
