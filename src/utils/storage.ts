import type { QuoteData } from '../types/quote';
import { calculateTotals } from './calculation';
import { formatCurrency } from './currency';
import { getTodayString } from './date';
import { createDefaultQuoteData } from './defaultQuote';
import { createId, createPersistence, type DocumentAdapter } from './documentStore';

// 報價單的文件清單設定（docs/casework-design.md §7）。共用邏輯在 documentStore.ts。
export const STORAGE_KEY = 'dong-tools:quote:v2';
export const LEGACY_STORAGE_KEY = 'simple-quote-generator.quote-data';

export type ToolDocument = QuoteData;

/** 第一階段的單份草稿：補齊欄位，並沿用當時的舊資料規則。 */
function migrateLegacy(value: unknown): QuoteData {
  const fallback = createDefaultQuoteData();

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid stored draft');
  }

  if ('title' in value && typeof value.title !== 'string') {
    throw new Error('Invalid stored draft title');
  }

  const data = value as Partial<QuoteData>;
  const issuerCompany =
    data.issuerCompany ??
    (!data.issuerTaxId && !data.issuerEmail && !data.issuerPhone ? (data.issuerName ?? '') : '');

  return {
    ...fallback,
    ...data,
    // 折扣開關出現以前的草稿都有套用折扣。
    discountEnabled: typeof data.discountEnabled === 'boolean' ? data.discountEnabled : true,
    showSignatures: typeof data.showSignatures === 'boolean' ? data.showSignatures : true,
    issuerCompany,
    items:
      Array.isArray(data.items) && data.items.length > 0
        ? data.items.map((item) => ({ ...fallback.items[0], ...item }))
        : fallback.items,
    reimbursableExpenses: {
      ...fallback.reimbursableExpenses,
      ...data.reimbursableExpenses,
    },
  };
}

export const documentAdapter: DocumentAdapter<QuoteData> = {
  format: 'dong-tools-quote',
  storageKey: STORAGE_KEY,
  legacyStorageKey: LEGACY_STORAGE_KEY,
  noun: '報價單',
  counterpartyFallback: '未填客戶',
  ownParty: '報價方',
  createBlank: createDefaultQuoteData,
  migrateLegacy,
  rules: {
    enums: {
      currency: ['TWD', 'USD', 'JPY', 'HKD', 'CNY'],
      'reimbursableExpenses.taxTreatment': ['separate', 'included'],
    },
    images: ['issuerLogoImage', 'issuerSignatureImage'],
  },
  dateOf: (doc) => doc.issueDate,
  counterpartyOf: (doc) => doc.clientCompany.trim() || doc.clientName.trim(),
  amountOf: (doc) => formatCurrency(calculateTotals(doc).quoteSubtotal, doc.currency),
  // 我方資料：報價方的名稱、聯絡資訊、Logo 與簽名檔。
  carryOver: (from, blank) => ({
    ...blank,
    issuerName: from.issuerName,
    issuerCompany: from.issuerCompany,
    issuerTaxId: from.issuerTaxId,
    issuerEmail: from.issuerEmail,
    issuerPhone: from.issuerPhone,
    issuerAddress: from.issuerAddress,
    issuerWebsite: from.issuerWebsite,
    issuerLogoImage: from.issuerLogoImage,
    issuerSignatureImage: from.issuerSignatureImage,
  }),
  prepareDuplicate: (doc) => ({
    ...doc,
    issueDate: getTodayString(),
    quoteNumber: '',
    items: doc.items.map((item) => ({ ...item, id: createId() })),
  }),
  sensitiveNotice: (docs) =>
    docs.some((doc) => doc.issuerSignatureImage)
      ? '備份檔會包含簽名影像，請存放在安全的位置，不要傳到公開的地方。'
      : '',
};

export const documentPersistence = createPersistence(documentAdapter);
