// 另存 PDF 的預設檔名取自頁面標題，所以列印期間把標題換成檔名，結束後還原。
// 手機瀏覽器的 window.print() 不會停下來等，太早還原會讓檔名變回網頁標題，
// 因此以 afterprint 為準並多留一點時間；沒有 afterprint 時最久一分鐘後還原。
const AFTER_PRINT_MS = 1000;
const FALLBACK_MS = 60_000;

let restorePending: (() => void) | null = null;

export function printWithTitle(title: string): void {
  restorePending?.();
  const originalTitle = document.title;
  let timer: number | undefined;

  const restore = () => {
    window.clearTimeout(timer);
    window.removeEventListener('afterprint', onAfterPrint);
    document.title = originalTitle;
    restorePending = null;
  };
  const onAfterPrint = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(restore, AFTER_PRINT_MS);
  };

  restorePending = restore;
  document.title = title;
  window.addEventListener('afterprint', onAfterPrint);
  timer = window.setTimeout(restore, FALLBACK_MS);
  window.print();
}
