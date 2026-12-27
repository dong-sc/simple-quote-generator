import type { CSSProperties } from 'react';
import type { QuoteData, Totals } from '../types/quote';
import { PreviewScaler } from './PreviewScaler';
import { calculateItemSubtotal } from '../utils/calculation';
import {
  clampNonNegative,
  formatCurrency,
  formatDeduction,
  formatUnitPrice,
} from '../utils/currency';
import { addDays, rocDate } from '../utils/date';
import {
  formatQuoteItemCategory,
  formatQuoteItemName,
  getGroupedQuoteItems,
} from '../utils/items';

/* 文件標題寬度：中日韓字算 1、英數與符號算 0.6，CSS 依此縮小字級（global.css .doc-head h2）。 */
const titleUnits = (title: string) =>
  [...title].reduce((n, ch) => n + (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : 0.6), 0);
const titleClass = (title: string) => {
  const units = titleUnits(title);
  return units <= 2 ? 'is-short' : units > 9 ? 'is-long' : undefined;
};
const titleStyle = (title: string) =>
  ({ '--title-units': Math.max(titleUnits(title), 1).toFixed(1) }) as CSSProperties;

interface QuotePreviewProps {
  data: QuoteData;
  totals: Totals;
}

// 讓客戶手寫日期用的空白民國日期
const blankRocDate = '中華民國\u3000\u3000年\u3000\u3000月\u3000\u3000日';

type PartyRow = { label: string; issuer: string; client: string; always?: boolean };

function NoteRow({ label, value }: { label: string; value: string }) {
  if (!value.trim()) {
    return null;
  }

  return (
    <div>
      <dt>{label}</dt>
      <dd>{value.trim()}</dd>
    </div>
  );
}

function TotalRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function QuotePreview({ data, totals }: QuotePreviewProps) {
  const title = data.title.trim() || '報價單';
  const validUntil = addDays(data.issueDate, data.validUntilDays);
  const issueDateText = rocDate(data.issueDate);
  const validUntilText = rocDate(validUntil);
  const taxRate = clampNonNegative(data.taxRate);
  const taxLabel = taxRate > 0 ? `稅額（${taxRate}%）` : '稅額（未稅 / 免稅）';
  const money = (value: unknown) => formatCurrency(value, data.currency);
  const reimbursable = data.reimbursableExpenses;
  const shouldIncludeReimbursableInTax =
    reimbursable.enabled &&
    reimbursable.hasEstimate &&
    reimbursable.taxTreatment === 'included';
  const hasSupplementalInfo =
    reimbursable.enabled ||
    data.paymentTerms.trim() ||
    data.deliveryNotes.trim() ||
    data.notes.trim() ||
    data.terms.trim();
  const displayItems = getGroupedQuoteItems(data.items);
  const partyRows: PartyRow[] = [
    { label: '公司名稱', issuer: data.issuerCompany, client: data.clientCompany, always: true },
    { label: '聯絡人', issuer: data.issuerName, client: data.clientName, always: true },
    { label: '統編', issuer: data.issuerTaxId, client: data.clientTaxId },
    { label: 'Email', issuer: data.issuerEmail, client: data.clientEmail },
    { label: '電話', issuer: data.issuerPhone, client: data.clientPhone },
    { label: '地址', issuer: data.issuerAddress, client: data.clientAddress },
    { label: '網站', issuer: data.issuerWebsite, client: data.clientWebsite },
  ].filter((row) => row.always || row.issuer.trim() || row.client.trim());
  const validDays = clampNonNegative(data.validUntilDays);

  return (
    <aside className="preview-pane cw-preview" aria-label="報價單預覽">
      <PreviewScaler>
        <article className="quote-preview doc-sheet">
          <div className="doc-body">
            <header className="doc-head">
              {data.issuerLogoImage ? (
                <div className="doc-logo">
                  <img src={data.issuerLogoImage} alt="報價方 Logo" />
                </div>
              ) : null}
              <h2 className={titleClass(title)} style={titleStyle(title)}>
                {title}
              </h2>
              {data.quoteNumber.trim() ? (
                <p className="doc-no">編號 {data.quoteNumber.trim()}</p>
              ) : null}
            </header>

            <dl className="doc-dates">
              {issueDateText ? (
                <div>
                  <dt>報價日期</dt>
                  <dd>{issueDateText}</dd>
                </div>
              ) : null}
              {validUntilText ? (
                <div>
                  <dt>有效期限</dt>
                  <dd>{validUntilText}</dd>
                </div>
              ) : null}
            </dl>

            <table className="doc-grid doc-parties">
              <thead>
                <tr>
                  <th className="doc-grid-label" scope="col">
                    <span className="sr-only">欄位</span>
                  </th>
                  <th scope="col">報價方</th>
                  <th scope="col">客戶</th>
                </tr>
              </thead>
              <tbody>
                {partyRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{row.issuer.trim()}</td>
                    <td>{row.client.trim()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <section className="doc-section">
              <h3 className="doc-section-title">報價項目</h3>
              <div className="preview-table-wrap">
                <table className="doc-items">
                  <thead>
                    <tr>
                      <th>類別</th>
                      <th>品項</th>
                      <th>說明</th>
                      <th className="doc-num">數量</th>
                      <th>單位</th>
                      <th className="doc-num">單價</th>
                      <th className="doc-num">小計</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map(({ item, originalIndex }) => (
                      <tr key={item.id}>
                        <td>{formatQuoteItemCategory(item) || '-'}</td>
                        <td>{formatQuoteItemName(item, originalIndex)}</td>
                        <td>{item.description || '-'}</td>
                        <td className="doc-num">{item.quantity || 0}</td>
                        <td>{item.unit || '-'}</td>
                        <td className="doc-num">{formatUnitPrice(item.unitPrice, data.currency)}</td>
                        <td className="doc-num">{money(calculateItemSubtotal(item, data.currency))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <dl className="doc-totals" aria-label="金額摘要">
              <TotalRow label="服務費小計" value={money(totals.serviceSubtotal)} />
              {data.discountEnabled ? (
                <TotalRow label="折扣" value={formatDeduction(totals.discountAmount, data.currency)} />
              ) : null}
              {shouldIncludeReimbursableInTax ? (
                <TotalRow label="實報實銷預估" value={money(totals.reimbursableEstimate)} />
              ) : null}
              <TotalRow label={taxLabel} value={money(totals.taxAmount)} />
              <TotalRow
                className="doc-total-main"
                label="本次報價小計"
                value={money(totals.quoteSubtotal)}
              />
              {reimbursable.enabled ? (
                reimbursable.hasEstimate ? (
                  reimbursable.taxTreatment === 'included' ? (
                    <TotalRow
                      className="doc-total-after"
                      label="實報實銷處理方式"
                      value="併入報價金額計算稅額"
                    />
                  ) : (
                    <>
                      <TotalRow
                        className="doc-total-after"
                        label="實報實銷預估"
                        value={money(totals.reimbursableEstimate)}
                      />
                      <TotalRow
                        className="doc-total-estimate"
                        label="預估總額"
                        value={money(totals.estimatedTotal ?? totals.quoteSubtotal)}
                      />
                    </>
                  )
                ) : (
                  <TotalRow
                    className="doc-total-after"
                    label="實報實銷"
                    value="另計，依實際支出憑證請款"
                  />
                )
              ) : null}
            </dl>

            {hasSupplementalInfo ? (
              <section className="doc-section">
                <h3 className="doc-section-title">補充資訊</h3>
                <dl className="doc-notes">
                  {reimbursable.enabled ? (
                    <NoteRow
                      label="實報實銷"
                      value={[
                        reimbursable.description.trim(),
                        `處理方式：${
                          reimbursable.taxTreatment === 'included'
                            ? '併入報價金額計算稅額'
                            : '另列，不納入本次服務費稅額計算'
                        }`,
                      ]
                        .filter(Boolean)
                        .join('\n')}
                    />
                  ) : null}
                  <NoteRow label="付款方式" value={data.paymentTerms} />
                  <NoteRow label="交付說明" value={data.deliveryNotes} />
                  <NoteRow label="備註" value={data.notes} />
                  <NoteRow label="條款" value={data.terms} />
                </dl>
              </section>
            ) : null}

            {data.showSignatures ? (
              <table className="doc-grid doc-sign" aria-label="簽名欄位">
                <thead>
                  <tr>
                    <th scope="col">報價方簽名簽章</th>
                    <th scope="col">客戶簽名簽章</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="doc-sign-box">
                      {data.issuerSignatureImage ? (
                        <img src={data.issuerSignatureImage} alt="報價方簽名" />
                      ) : null}
                    </td>
                    <td className="doc-sign-box" />
                  </tr>
                  <tr>
                    <td className="doc-sign-date">
                      {issueDateText ? rocDate(data.issueDate, true) : blankRocDate}
                    </td>
                    <td className="doc-sign-date">{blankRocDate}</td>
                  </tr>
                </tbody>
              </table>
            ) : null}
          </div>

          <p className="doc-foot">
            {validUntilText
              ? `本報價單自報價日起 ${validDays} 天內有效（至 ${validUntilText}），逾期請重新確認報價。`
              : '報價有效期限請與報價方確認。'}
            實際服務內容與金額，以雙方書面確認為準。
          </p>
        </article>
      </PreviewScaler>
    </aside>
  );
}
