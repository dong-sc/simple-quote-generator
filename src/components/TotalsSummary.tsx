import type { QuoteData, Totals } from '../types/quote';
import { clampNonNegative, formatCurrency, formatDeduction } from '../utils/currency';

interface TotalsSummaryProps {
  data: QuoteData;
  totals: Totals;
}

export function TotalsSummary({ data, totals }: TotalsSummaryProps) {
  const taxRate = clampNonNegative(data.taxRate);
  const taxLabel = taxRate > 0 ? `稅額（${taxRate}%）` : '稅額（未稅 / 免稅）';

  return (
    <div className="totals-summary">
      <div>
        <span>服務費小計</span>
        <strong>{formatCurrency(totals.serviceSubtotal, data.currency)}</strong>
      </div>
      {data.discountEnabled ? (
        <div>
          <span>折扣</span>
          <strong>{formatDeduction(totals.discountAmount, data.currency)}</strong>
        </div>
      ) : null}
      {data.reimbursableExpenses.enabled &&
      data.reimbursableExpenses.hasEstimate &&
      data.reimbursableExpenses.taxTreatment === 'included' ? (
        <div>
          <span>實報實銷預估</span>
          <strong>{formatCurrency(totals.reimbursableEstimate, data.currency)}</strong>
        </div>
      ) : null}
      <div>
        <span>{taxLabel}</span>
        <strong>{formatCurrency(totals.taxAmount, data.currency)}</strong>
      </div>
      <div className="grand-row">
        <span>本次報價小計</span>
        <strong>{formatCurrency(totals.quoteSubtotal, data.currency)}</strong>
      </div>
    </div>
  );
}
