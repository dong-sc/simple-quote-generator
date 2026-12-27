import type { Currency } from '../types/quote';

const currencyPrefixes: Record<Currency, string> = {
  TWD: 'NT$',
  USD: 'USD ',
  JPY: 'JPY ',
  HKD: 'HKD ',
  CNY: 'CNY ',
};

export function parseSafeNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') {
      return 0;
    }

    const parsed = Number(trimmed.replaceAll(',', ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

export function clampNonNegative(value: unknown): number {
  return Math.max(0, parseSafeNumber(value));
}

const currencyDecimals: Record<Currency, number> = {
  TWD: 0,
  USD: 2,
  JPY: 0,
  HKD: 2,
  CNY: 2,
};

/** 四捨五入到該幣別的最小單位（台幣、日圓到元；美金等到分）。先消掉浮點誤差再進位。 */
export function roundMoney(amount: number, currency: Currency): number {
  const factor = 10 ** currencyDecimals[currency];
  return Math.round(Number((amount * factor).toPrecision(15))) / factor;
}

function format(amount: number, currency: Currency, maxDecimals: number): string {
  return `${currencyPrefixes[currency]}${amount.toLocaleString('en-US', {
    minimumFractionDigits: currencyDecimals[currency],
    maximumFractionDigits: maxDecimals,
  })}`;
}

export function formatCurrency(amount: unknown, currency: Currency): string {
  return format(
    roundMoney(clampNonNegative(amount), currency),
    currency,
    currencyDecimals[currency],
  );
}

/** 單價照填寫的小數顯示（例如 NT$12.5），避免單價 × 數量看起來對不上小計。 */
export function formatUnitPrice(amount: unknown, currency: Currency): string {
  return format(clampNonNegative(amount), currency, 4);
}

/** 折扣等扣除項目前面加負號；0 不加。 */
export function formatDeduction(amount: unknown, currency: Currency): string {
  const text = formatCurrency(amount, currency);
  return roundMoney(clampNonNegative(amount), currency) > 0 ? `−${text}` : text;
}

/** Excel 儲存格的數字格式，和 formatCurrency／formatUnitPrice 看起來一致。 */
export function excelCurrencyFormat(amount: number, currency: Currency, isUnitPrice = false): string {
  const typed = isUnitPrice ? (String(amount).split('.')[1]?.length ?? 0) : 0;
  const decimals = Math.max(currencyDecimals[currency], Math.min(typed, 4));
  return `"${currencyPrefixes[currency]}"#,##0${decimals ? `.${'0'.repeat(decimals)}` : ''}`;
}
