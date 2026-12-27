export function getTodayString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function addDays(dateString: string, days: unknown): string {
  const date = new Date(`${dateString}T00:00:00`);
  const parsedDays = Number(days);
  const safeDays = Number.isFinite(parsedDays) ? parsedDays : 0;

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  date.setDate(date.getDate() + safeDays);
  if (Number.isNaN(date.getTime()) || date.getFullYear() > 9999) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * 民國日期（docs/casework-design.md §6）。
 * 表頭等小欄位用短式「115 年 12 月 2 日」；本文與簽章日期用長式「中華民國 115 年 12 月 2 日」。
 * 不是 YYYY-MM-DD 的值（例如空白）回傳空字串。
 */
export function rocDate(iso: string, long = false): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const s = `${y - 1911} 年 ${m} 月 ${d} 日`;
  return long ? `中華民國 ${s}` : s;
}

/** 清單用的民國短日期，例如「115/12/2」（docs/casework-design.md §7.1）。 */
export function rocShortDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${y - 1911}/${m}/${d}`;
}
