/**
 * 數字欄位的文字整理：全形轉半形，去掉千分位逗號、貨幣符號、空白等，只留數字與第一個小數點。
 * 例：「NT$ 15,000」「１５０００」都會變成「15000」；「015000」去掉開頭多餘的 0。
 */
export function cleanNumberText(text: string, integer = false): string {
  const [whole = '', ...rest] = text.normalize('NFKC').replace(/[^\d.]/g, '').split('.');
  const head = whole.replace(/^0+(?=\d)/, '').slice(0, 12);
  if (integer || rest.length === 0) return head;
  return `${head}.${rest.join('').slice(0, 4)}`;
}

/** 整理過的文字轉成數值；空白或只有小數點時是空字串（欄位未填）。 */
export function parseNumberText(text: string, integer = false): number | '' {
  const cleaned = cleanNumberText(text, integer);
  return /\d/.test(cleaned) ? Number(cleaned) : '';
}
