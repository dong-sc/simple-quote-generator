// Casework 文件清單的儲存、驗證與備份（docs/casework-design.md §7.4）。
// 報價、範圍確認、請款三個工具共用這一份，內容保持一致；
// 各工具的欄位、用語與沿用規則放在 storage.ts 的 adapter。

export const STORE_VERSION = 2;
export const BACKUP_LIMIT_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENTS = 500;
const MAX_LIST_LENGTH = 500;
const MAX_ID_LENGTH = 100;

export type StoredDocument<T> = T & { id: string; sent: boolean };

export interface DocumentStore<T> {
  format: string;
  version: typeof STORE_VERSION;
  revision: string;
  activeId: string;
  documents: StoredDocument<T>[];
}

export interface ShapeRules {
  /** 只能是固定值的字串欄位。陣列內的欄位寫成 `items[].kind`。 */
  enums?: Record<string, readonly string[]>;
  /** 影像欄位：只接受空字串或 data:image/…;base64 網址。 */
  images?: readonly string[];
}

export interface DocumentSummary {
  id: string;
  date: string;
  sent: boolean;
  counterparty: string;
  amount: string;
  /** 收款狀態；工具沒有設定 adapter.payment 時是空字串。 */
  payment: PaymentStatus;
}

/** 收款狀態：空字串＝不追蹤或尚未送出；pending＝已送出待收款；overdue＝過了付款期限；paid＝已收款。 */
export type PaymentStatus = '' | 'pending' | 'overdue' | 'paid';

/** 收款追蹤（請款單）。有設定時，清單與編輯區標題會顯示待收款／逾期／已收款。 */
export interface PaymentTracking<T> {
  /** 已收款的日期（YYYY-MM-DD）；尚未收款是空字串。 */
  paidDateOf: (doc: T) => string;
  withPaidDate: (doc: T, date: string) => T;
  /** 付款期限（YYYY-MM-DD）；算不出來時回傳空字串。 */
  dueDateOf: (doc: T) => string;
}

export interface DocumentAdapter<T> {
  /** 備份與 localStorage 的 format 值，例如 `dong-tools-quote`。 */
  format: string;
  storageKey: string;
  legacyStorageKey: string;
  /** 文件名稱，例如「報價單」；用在按鈕、確認訊息與備份檔名。 */
  noun: string;
  /** 對象未填時的顯示，例如「未填客戶」。 */
  counterpartyFallback: string;
  /** 我方的稱呼，例如「報價方」；新增文件時的提示用。 */
  ownParty: string;
  createBlank: () => T;
  /** 舊版單份草稿轉成目前格式；不是物件時丟出錯誤。 */
  migrateLegacy: (value: unknown) => T;
  rules: ShapeRules;
  dateOf: (doc: T) => string;
  counterpartyOf: (doc: T) => string;
  amountOf?: (doc: T) => string;
  /** 新增文件時沿用的「我方資料」。 */
  carryOver: (from: T, blank: T) => T;
  /** 複製成新文件：日期改今天、編號清空、列表項目換新 id。 */
  prepareDuplicate: (doc: T) => T;
  /** 匯出前需要提醒的敏感內容；沒有時回傳空字串。 */
  sensitiveNotice: (docs: T[]) => string;
  /** 收款追蹤；只有需要追蹤收款的文件（請款單）才設定。 */
  payment?: PaymentTracking<T>;
}

export class StoreError extends Error {}

export function createId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `d${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

const imagePattern = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]*$/;

function joinPath(path: string, key: string): string {
  return path ? `${path}.${key}` : key;
}

/** 依預設文件的型別逐欄檢查；缺少的欄位允許（之後補預設值），型別錯誤就丟出。 */
export function checkShape(value: unknown, template: unknown, rules: ShapeRules, path = ''): void {
  if (Array.isArray(template)) {
    if (!Array.isArray(value) || value.length > MAX_LIST_LENGTH) throw new StoreError(path);
    const element = template[0];
    if (element === undefined) {
      if (value.length) throw new StoreError(path);
      return;
    }
    for (const item of value) checkShape(item, element, rules, `${path}[]`);
    return;
  }
  if (isPlainObject(template)) {
    if (!isPlainObject(value)) throw new StoreError(path);
    for (const key of Object.keys(template)) {
      if (Object.hasOwn(value, key)) {
        checkShape(value[key], template[key], rules, joinPath(path, key));
      }
    }
    return;
  }
  if (typeof template === 'number') {
    if (value !== '' && !(typeof value === 'number' && Number.isFinite(value))) {
      throw new StoreError(path);
    }
    return;
  }
  if (typeof template === 'boolean') {
    if (typeof value !== 'boolean') throw new StoreError(path);
    return;
  }
  if (typeof template === 'string') {
    if (typeof value !== 'string') throw new StoreError(path);
    const allowed = rules.enums?.[path];
    if (allowed && !allowed.includes(value)) throw new StoreError(path);
    if (rules.images?.includes(path) && value && !imagePattern.test(value)) {
      throw new StoreError(path);
    }
  }
}

/** 依預設文件補齊欄位、丟掉不認得的欄位；型別不對的值改回預設值。 */
export function coerceShape<V>(value: unknown, template: V, rules: ShapeRules, path = ''): V {
  if (Array.isArray(template)) {
    const element = template[0];
    if (!Array.isArray(value) || element === undefined) return structuredClone(template);
    return value
      .slice(0, MAX_LIST_LENGTH)
      .map((item) => coerceShape(item, element, rules, `${path}[]`)) as V;
  }
  if (isPlainObject(template)) {
    const source = isPlainObject(value) ? value : {};
    const result: Record<string, unknown> = {};
    for (const [key, fallback] of Object.entries(template)) {
      const hasValue = Object.hasOwn(source, key);
      if (key === 'id' && typeof fallback === 'string') {
        const id = source[key];
        result[key] = typeof id === 'string' && id && id.length <= MAX_ID_LENGTH ? id : createId();
        continue;
      }
      result[key] = hasValue
        ? coerceShape(source[key], fallback, rules, joinPath(path, key))
        : structuredClone(fallback);
    }
    return result as V;
  }
  if (typeof template === 'number') {
    if (value === '' || (typeof value === 'number' && Number.isFinite(value))) return value as V;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value) as V;
    }
    return template;
  }
  if (typeof template === 'boolean') {
    return (typeof value === 'boolean' ? value : template) as V;
  }
  if (typeof template === 'string') {
    if (typeof value !== 'string') return template;
    const allowed = rules.enums?.[path];
    if (allowed && !allowed.includes(value)) return template;
    if (rules.images?.includes(path) && value && !imagePattern.test(value)) return '' as V;
    return value as V;
  }
  return template;
}

export function createEmptyStore<T>(adapter: DocumentAdapter<T>): DocumentStore<T> {
  return {
    format: adapter.format,
    version: STORE_VERSION,
    revision: createId(),
    activeId: '',
    documents: [],
  };
}

/** 依日期新到舊排序；同一天時較晚加入的排前面。 */
export function sortDocuments<T>(
  adapter: DocumentAdapter<T>,
  documents: StoredDocument<T>[],
): StoredDocument<T>[] {
  return documents
    .map((doc, index) => ({ doc, index }))
    .sort((a, b) => adapter.dateOf(b.doc).localeCompare(adapter.dateOf(a.doc)) || b.index - a.index)
    .map(({ doc }) => doc);
}

/** 驗證整份資料（localStorage 或備份檔）。格式不符時丟出 StoreError，訊息可直接顯示。 */
export function parseStore<T>(adapter: DocumentAdapter<T>, value: unknown): DocumentStore<T> {
  if (!isPlainObject(value) || value.format !== adapter.format) {
    throw new StoreError(`不是${adapter.noun}的備份檔。`);
  }
  if (value.version !== STORE_VERSION) {
    throw new StoreError('備份檔的版本不符，請用最新版的工具重新匯出。');
  }
  if (
    typeof value.revision !== 'string' ||
    typeof value.activeId !== 'string' ||
    !Array.isArray(value.documents) ||
    value.documents.length > MAX_DOCUMENTS
  ) {
    throw new StoreError('備份檔的格式不正確。');
  }
  const template = adapter.createBlank();
  const ids = new Set<string>();
  const documents = value.documents.map((doc: unknown, index: number) => {
    const label = `第 ${index + 1} 份${adapter.noun}的格式不正確。`;
    if (
      !isPlainObject(doc) ||
      typeof doc.id !== 'string' ||
      !doc.id ||
      doc.id.length > MAX_ID_LENGTH ||
      ids.has(doc.id) ||
      typeof doc.sent !== 'boolean'
    ) {
      throw new StoreError(label);
    }
    try {
      checkShape(doc, template, adapter.rules);
    } catch {
      throw new StoreError(label);
    }
    ids.add(doc.id);
    return {
      ...coerceShape(doc, template, adapter.rules),
      id: doc.id,
      sent: doc.sent,
    } as StoredDocument<T>;
  });
  const activeId = documents.some((doc) => doc.id === value.activeId)
    ? value.activeId
    : (sortDocuments(adapter, documents)[0]?.id ?? '');
  return {
    format: adapter.format,
    version: STORE_VERSION,
    revision: value.revision,
    activeId,
    documents,
  };
}

/** 讀取備份檔的文字內容。byteSize 為檔案大小（位元組）。 */
export function parseBackupText<T>(
  adapter: DocumentAdapter<T>,
  text: string,
  byteSize: number,
): DocumentStore<T> {
  if (byteSize > BACKUP_LIMIT_BYTES) throw new StoreError('備份檔超過 5 MB 上限。');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new StoreError('無法讀取這個檔案，請選擇從這個工具匯出的 .json 備份檔。');
  }
  return parseStore(adapter, value);
}

/** 匯入備份：只加入 id 不重複的文件。 */
export function mergeStores<T>(
  adapter: DocumentAdapter<T>,
  current: DocumentStore<T>,
  incoming: DocumentStore<T>,
): { store: DocumentStore<T>; added: number; skipped: number } {
  const ids = new Set(current.documents.map((doc) => doc.id));
  const additions = incoming.documents.filter((doc) => !ids.has(doc.id));
  const documents = [...current.documents, ...structuredClone(additions)];
  return {
    store: {
      ...current,
      revision: createId(),
      activeId: current.activeId || (sortDocuments(adapter, documents)[0]?.id ?? ''),
      documents,
    },
    added: additions.length,
    skipped: incoming.documents.length - additions.length,
  };
}

/** 新增文件：沿用最近一份文件的我方資料，其餘為預設值。 */
export function createDocument<T>(
  adapter: DocumentAdapter<T>,
  documents: StoredDocument<T>[],
): StoredDocument<T> {
  const latest = sortDocuments(adapter, documents)[0];
  const blank = adapter.createBlank();
  const doc = latest ? adapter.carryOver(latest, blank) : blank;
  return { ...doc, id: createId(), sent: false };
}

/** 我方資料是否填過：把這份文件「沿用」到空白文件後，和空白文件不同就算填過。 */
export function hasOwnPartyData<T>(adapter: DocumentAdapter<T>, doc: T): boolean {
  const blank = adapter.createBlank();
  return JSON.stringify(adapter.carryOver(doc, blank)) !== JSON.stringify(blank);
}

/** 複製成新文件：整份複製，日期改今天、編號清空、回到整理中。 */
export function duplicateDocument<T>(
  adapter: DocumentAdapter<T>,
  doc: StoredDocument<T>,
): StoredDocument<T> {
  return { ...adapter.prepareDuplicate(structuredClone(doc)), id: createId(), sent: false };
}

export function todayString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 收款狀態：已收款優先；送出後過了付款期限算逾期。today 是 YYYY-MM-DD，預設今天。 */
export function paymentStatusOf<T>(
  adapter: DocumentAdapter<T>,
  doc: StoredDocument<T>,
  today = todayString(),
): PaymentStatus {
  const tracking = adapter.payment;
  if (!tracking) return '';
  if (tracking.paidDateOf(doc)) return 'paid';
  if (!doc.sent) return '';
  const due = tracking.dueDateOf(doc);
  return due && today > due ? 'overdue' : 'pending';
}

export function summarizeDocument<T>(
  adapter: DocumentAdapter<T>,
  doc: StoredDocument<T>,
): DocumentSummary {
  return {
    id: doc.id,
    date: adapter.dateOf(doc),
    sent: doc.sent,
    counterparty: adapter.counterpartyOf(doc).trim(),
    amount: adapter.amountOf?.(doc) ?? '',
    payment: paymentStatusOf(adapter, doc),
  };
}

export type SaveResult = 'saved' | 'skipped' | 'conflict' | 'blocked' | 'failed';
export type LoadStatus = 'empty' | 'loaded' | 'migrated' | 'legacy-unreadable' | 'unreadable';

/**
 * localStorage 讀寫。沿用第一階段的衝突偵測：
 * 寫入前比對原始字串，跟上次讀到或寫入的不同（其他分頁改過）就不覆寫；
 * 讀不到的紀錄在使用者明確清除或重新載入前也不覆寫。
 */
export function createPersistence<T>(adapter: DocumentAdapter<T>) {
  let blocked = false;
  let expected: string | null = null;

  function load(): { store: DocumentStore<T>; status: LoadStatus; raw: string | null } {
    blocked = false;
    let raw: string | null;
    try {
      raw = localStorage.getItem(adapter.storageKey);
    } catch {
      blocked = true;
      return { store: createEmptyStore(adapter), status: 'unreadable', raw: null };
    }
    expected = raw;
    if (raw !== null) {
      try {
        return { store: parseStore(adapter, JSON.parse(raw)), status: 'loaded', raw };
      } catch {
        blocked = true;
        return { store: createEmptyStore(adapter), status: 'unreadable', raw };
      }
    }
    let legacy: string | null = null;
    try {
      legacy = localStorage.getItem(adapter.legacyStorageKey);
    } catch {
      legacy = null;
    }
    if (!legacy) return { store: createEmptyStore(adapter), status: 'empty', raw: null };
    try {
      const template = adapter.createBlank();
      const migrated = coerceShape(
        adapter.migrateLegacy(JSON.parse(legacy)),
        template,
        adapter.rules,
      );
      const doc = { ...migrated, id: createId(), sent: false } as StoredDocument<T>;
      return {
        store: { ...createEmptyStore(adapter), activeId: doc.id, documents: [doc] },
        status: 'migrated',
        raw: null,
      };
    } catch {
      // 舊版草稿留在原處，不刪除也不覆寫。
      return { store: createEmptyStore(adapter), status: 'legacy-unreadable', raw: null };
    }
  }

  function save(store: DocumentStore<T>): SaveResult {
    if (blocked) return 'blocked';
    // 沒有任何文件、也從未存過時不寫入，避免只是開過頁面就留下紀錄。
    if (expected === null && store.documents.length === 0) return 'skipped';
    try {
      // localStorage 沒有原子性的比對寫入，這裡盡力偵測其他分頁的變更。
      if (localStorage.getItem(adapter.storageKey) !== expected) {
        blocked = true;
        return 'conflict';
      }
      const serialized = JSON.stringify(store);
      localStorage.setItem(adapter.storageKey, serialized);
      expected = serialized;
      return 'saved';
    } catch {
      return 'failed';
    }
  }

  /** storage 事件：其他分頁寫入或清除時，停止自動保存。 */
  function noteExternalChange(newValue: string | null): boolean {
    if (newValue === expected) return false;
    blocked = true;
    return true;
  }

  /** 清除 v2 與舊版 key。明確清除後可以重新保存。 */
  function clear(): boolean {
    blocked = false;
    expected = null;
    try {
      localStorage.removeItem(adapter.storageKey);
      localStorage.removeItem(adapter.legacyStorageKey);
      return true;
    } catch {
      return false;
    }
  }

  return { load, save, clear, noteExternalChange };
}
