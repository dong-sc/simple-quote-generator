import { NumberInput } from './NumberInput';
import { TotalsSummary } from './TotalsSummary';
import { clampNonNegative } from '../utils/currency';
import type { QuoteData, Totals } from '../types/quote';

interface TotalsEditorProps {
  data: QuoteData;
  onChange: (data: QuoteData) => void;
  totals: Totals;
}

export function TotalsEditor({ data, onChange, totals }: TotalsEditorProps) {
  return (
    <section className="form-section">
      <h2>金額計算</h2>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={data.discountEnabled}
          onChange={(event) =>
            onChange({ ...data, discountEnabled: event.target.checked })
          }
        />
        是否套用折扣
      </label>
      <div className="field-grid two-columns">
        {data.discountEnabled ? (
          <label>
            折扣金額
            <NumberInput
              value={data.discountAmount}
              onValue={(value) => onChange({ ...data, discountAmount: value })}
            />
          </label>
        ) : null}
        <label>
          稅率（%）
          <NumberInput
            value={data.taxRate}
            onValue={(value) => onChange({ ...data, taxRate: value })}
          />
        </label>
      </div>
      {data.discountEnabled && totals.serviceSubtotal > 0 &&
      clampNonNegative(data.discountAmount) > totals.serviceSubtotal ? (
        <p className="totals-hint">折扣大於服務費小計，已用小計為上限計算。</p>
      ) : null}
      <TotalsSummary data={data} totals={totals} />
    </section>
  );
}
