import { useEffect, useMemo, useState } from 'react';
import { ActionBar } from './components/ActionBar';
import { AuthorPromoSection } from './components/AuthorPromoSection';
import { CaseworkBar } from './components/CaseworkBar';
import { DongToolsBar } from './components/DongToolsBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PrivacyNote } from './components/PrivacyNote';
import { QuoteForm } from './components/QuoteForm';
import { QuotePreview } from './components/QuotePreview';
import { SupportSection } from './components/SupportSection';
import { ToolGuide } from './components/ToolGuide';
import { calculateTotals } from './utils/calculation';
import { exportQuoteExcel } from './utils/exportQuoteExcel';
import { clearQuoteData, loadQuoteData, saveQuoteData } from './utils/storage';
import { generateQuotePlainText } from './utils/quoteText';
import { showCaseworkNext } from './utils/casework';
import type { QuoteData } from './types/quote';

const clearConfirmMessage =
  '要清除這個瀏覽器裡保存的報價單資料嗎？\n\n目前填寫的內容、Logo 與簽名檔都會刪除，並恢復成預設內容；清除後無法復原。\n不會影響 Dong Tools 其他工具的資料。';

function getPrintableTitle(title: string): string {
  const normalizedTitle = title.trim() || '報價單';
  const safeTitle = normalizedTitle.replace(/[\\/:*?"<>|]/g, '-');

  return `${safeTitle}_報價單`;
}

export default function App() {
  const [quoteData, setQuoteData] = useState<QuoteData>(() => loadQuoteData());
  const [statusMessage, setStatusMessage] = useState('');
  const [draftSaved, setDraftSaved] = useState(true);
  // 建置時預先輸出的靜態表單在讀回本機草稿前不能操作。
  const [ready, setReady] = useState(false);
  const totals = useMemo(() => calculateTotals(quoteData), [quoteData]);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    setDraftSaved(saveQuoteData(quoteData));
  }, [quoteData]);

  function showStatus(message: string) {
    setStatusMessage(message);
    window.setTimeout(() => setStatusMessage(''), 2200);
  }

  function handleClearStorage() {
    if (!window.confirm(clearConfirmMessage)) {
      return;
    }
    setQuoteData(clearQuoteData());
    showStatus('已清除本機紀錄');
  }

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(generateQuotePlainText(quoteData, totals));
      showStatus('已複製文字版報價內容');
    } catch {
      showStatus('無法複製，請改用列印／另存 PDF');
    }
  }

  async function handleExportExcel() {
    try {
      await exportQuoteExcel(quoteData, totals);
      showStatus('已匯出 Excel 資料表');
    } catch {
      showStatus('匯出 Excel 失敗，請稍後再試');
    }
  }

  function handlePrint() {
    const originalTitle = document.title;

    document.title = getPrintableTitle(quoteData.title);

    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };

    window.addEventListener('afterprint', restoreTitle);
    window.print();
    showCaseworkNext();
    window.setTimeout(restoreTitle, 1000);
  }

  return (
    <>
      <DongToolsBar />
      <CaseworkBar />
      <Header />
      <main className="app-shell cw-shell">
        <PrivacyNote />
        <section className="workspace" aria-label="報價單製作工作區" inert={!ready}>
          <ActionBar
            statusMessage={statusMessage}
            onCopyText={handleCopyText}
            onExportExcel={handleExportExcel}
            onPrint={handlePrint}
          />
          <div className="form-pane">
            {!draftSaved && (
              <p className="cw-note" role="alert">
                <b>這次的修改沒有保存。</b>
                草稿未能讀取或儲存，或已在其他分頁變更；此頁不會覆寫原有儲存內容。目前仍可編輯與輸出，但關閉頁面後本次變更可能遺失，請先列印或複製文字版。若要捨棄原草稿並重新保存，請按頁尾的「清除此工具的本機紀錄」。
              </p>
            )}
            <QuoteForm data={quoteData} onChange={setQuoteData} totals={totals} />
          </div>
          <QuotePreview data={quoteData} totals={totals} />
        </section>
        <div data-casework-next />
        <ToolGuide />
        <SupportSection />
        <AuthorPromoSection />
      </main>
      <Footer saved={draftSaved} onClearStorage={handleClearStorage} />
    </>
  );
}
