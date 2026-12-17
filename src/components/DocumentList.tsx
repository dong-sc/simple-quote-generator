import type { DocumentSummary } from '../utils/documentStore';
import { rocShortDate } from '../utils/date';

interface DocumentListProps {
  noun: string;
  counterpartyFallback: string;
  documents: DocumentSummary[];
  activeId: string;
  onSelect: (id: string) => void;
}

const PAYMENT_TEXT = { pending: '待收款', overdue: '逾期', paid: '已收款' } as const;

function statusText(doc: DocumentSummary) {
  if (doc.payment) return PAYMENT_TEXT[doc.payment];
  return doc.sent ? '已送出' : '整理中';
}

function statusClass(doc: DocumentSummary) {
  if (doc.payment) return `cw-list-status is-${doc.payment}`;
  return doc.sent ? 'cw-list-status is-sent' : 'cw-list-status';
}

// 文件清單（docs/casework-design.md §7.1）：依日期新到舊，每列一顆按鈕。
export function DocumentList({
  noun,
  counterpartyFallback,
  documents,
  activeId,
  onSelect,
}: DocumentListProps) {
  return (
    <nav className="cw-list" aria-labelledby="cw-list-title">
      <h2 id="cw-list-title">我的{noun}</h2>
      {documents.length ? (
        <ul>
          {documents.map((doc) => (
            <li key={doc.id}>
              <button
                className="cw-list-item"
                type="button"
                aria-pressed={doc.id === activeId}
                onClick={() => onSelect(doc.id)}
              >
                <span className="cw-list-meta">
                  <span>{rocShortDate(doc.date) || '未填日期'}</span>
                  <span className={statusClass(doc)}>{statusText(doc)}</span>
                </span>
                <span className="cw-list-name">{doc.counterparty || counterpartyFallback}</span>
                {doc.amount ? <span className="cw-list-amount">{doc.amount}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cw-list-empty">還沒有{noun}。</p>
      )}
    </nav>
  );
}
