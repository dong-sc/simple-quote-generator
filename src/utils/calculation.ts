import type { Currency, QuoteData, QuoteItem, Totals } from '../types/quote';
import { clampNonNegative, roundMoney } from './currency';

/** 每一列先四捨五入到幣別最小單位，合計用進位後的數字相加，文件上的數字才會彼此對得起來。 */
export function calculateItemSubtotal(item: QuoteItem, currency: Currency): number {
  const quantity = clampNonNegative(item.quantity);
  const unitPrice = clampNonNegative(item.unitPrice);

  return roundMoney(quantity * unitPrice, currency);
}

export function calculateTotals(data: QuoteData): Totals {
  const money = (amount: number) => roundMoney(amount, data.currency);
  const serviceSubtotal = money(
    data.items.reduce((sum, item) => sum + calculateItemSubtotal(item, data.currency), 0),
  );
  // 折扣最多折到 0 元，文件上的折扣與合計才對得起來。
  const discountAmount = data.discountEnabled
    ? Math.min(serviceSubtotal, money(clampNonNegative(data.discountAmount)))
    : 0;
  const reimbursableEstimate = data.reimbursableExpenses.hasEstimate
    ? money(clampNonNegative(data.reimbursableExpenses.estimatedAmount))
    : 0;
  const shouldIncludeReimbursableInTax =
    data.reimbursableExpenses.enabled &&
    data.reimbursableExpenses.hasEstimate &&
    data.reimbursableExpenses.taxTreatment === 'included';
  const discountedServiceAmount = serviceSubtotal - discountAmount;
  const taxableAmount = money(
    discountedServiceAmount + (shouldIncludeReimbursableInTax ? reimbursableEstimate : 0),
  );
  const taxRate = clampNonNegative(data.taxRate);
  const taxAmount = money((taxableAmount * taxRate) / 100);
  const quoteSubtotal = money(taxableAmount + taxAmount);
  const estimatedTotal =
    data.reimbursableExpenses.enabled &&
    data.reimbursableExpenses.hasEstimate &&
    data.reimbursableExpenses.taxTreatment !== 'included'
      ? money(quoteSubtotal + reimbursableEstimate)
      : null;

  return {
    serviceSubtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    quoteSubtotal,
    reimbursableEstimate,
    estimatedTotal,
  };
}
