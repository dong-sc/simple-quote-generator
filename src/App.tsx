import { useEffect, useMemo, useState } from 'react';
import { ActionBar } from './components/ActionBar';
import { AuthorPromoSection } from './components/AuthorPromoSection';
import { CaseworkBar } from './components/CaseworkBar';
import { DocumentEditorHead } from './components/DocumentEditorHead';
import { DocumentEmptyState } from './components/DocumentEmptyState';
import { DocumentList } from './components/DocumentList';
import { DongToolsBar } from './components/DongToolsBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PrivacyNote } from './components/PrivacyNote';
import { QuoteForm } from './components/QuoteForm';
import { QuotePreview } from './components/QuotePreview';
import { StartChecklist } from './components/StartChecklist';
import { StorageNote } from './components/StorageNote';
import { SupportSection } from './components/SupportSection';
import { ToolGuide } from './components/ToolGuide';
import { useDocumentStore } from './hooks/useDocumentStore';
import { calculateTotals } from './utils/calculation';
import { showCaseworkNext } from './utils/casework';
import { exportQuoteExcel } from './utils/exportQuoteExcel';
import { generateQuotePlainText } from './utils/quoteText';
import { documentFileName } from './utils/fileName';
import { hasOwnPartyData } from './utils/documentStore';
import { documentAdapter } from './utils/storage';

export default function App() {
  const documents = useDocumentStore();
  const { active, noun, showStatus } = documents;
  // 建置時預先輸出的靜態表單在讀回本機紀錄前不能操作。
  const [ready, setReady] = useState(false);
  const totals = useMemo(() => (active ? calculateTotals(active) : null), [active]);

  useEffect(() => {
    setReady(true);
  }, []);

  async function handleCopyText() {
    if (!active || !totals) return;
    try {
      await navigator.clipboard.writeText(generateQuotePlainText(active, totals));
      showStatus('已複製文字版報價內容');
    } catch {
      showStatus('無法複製，請改用列印／另存 PDF', 'error');
    }
  }

  async function handleExportExcel() {
    if (!active || !totals) return;
    try {
      await exportQuoteExcel(active, totals);
      showStatus('已匯出 Excel 資料表');
    } catch {
      showStatus('匯出 Excel 失敗，請稍後再試', 'error');
    }
  }

  function handlePrint() {
    if (!active) return;
    const originalTitle = document.title;

    document.title = documentFileName(active);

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
        <section
          className="workspace"
          aria-label="報價單製作工作區"
          inert={!ready}
          data-empty={active ? undefined : ''}
        >
          <ActionBar
            noun={noun}
            hasDocument={Boolean(active)}
            hasAnyDocument={documents.store.documents.length > 0}
            status={documents.status}
            onNew={documents.newDocument}
            onDuplicate={documents.duplicateActive}
            onExportBackup={documents.exportBackup}
            onImportBackup={(file) => void documents.importBackup(file)}
            onCopyText={handleCopyText}
            onExportExcel={handleExportExcel}
            onPrint={handlePrint}
          />
          <DocumentList
            noun={noun}
            counterpartyFallback={documentAdapter.counterpartyFallback}
            documents={documents.summaries}
            activeId={documents.store.activeId}
            onSelect={documents.selectDocument}
          />
          <div className="form-pane">
            <StorageNote
              noun={noun}
              saveState={documents.saveState}
              loadStatus={documents.loadStatus}
              onReload={documents.reloadFromStorage}
              onDownloadRaw={documents.downloadRawRecord}
            />
            {active && totals ? (
              <>
                <StartChecklist
                  ownParty={documentAdapter.ownParty}
                  counterpartyFallback={documentAdapter.counterpartyFallback}
                  ownDone={hasOwnPartyData(documentAdapter, active)}
                  counterpartyDone={Boolean(documentAdapter.counterpartyOf(active))}
                  documentCount={documents.store.documents.length}
                  storageKey={documentAdapter.storageKey}
                />
                <DocumentEditorHead
                  noun={noun}
                  title={
                    documentAdapter.counterpartyOf(active) || documentAdapter.counterpartyFallback
                  }
                  date={documentAdapter.dateOf(active)}
                  sent={active.sent}
                  onToggleSent={documents.toggleSent}
                  onDelete={documents.deleteActive}
                />
                <QuoteForm
                  key={active.id}
                  data={active}
                  onChange={documents.updateDocument}
                  totals={totals}
                  disabled={active.sent}
                />
              </>
            ) : (
              <DocumentEmptyState
                noun={noun}
                ownParty={documentAdapter.ownParty}
                onCreate={documents.newDocument}
              />
            )}
          </div>
          {active && totals ? <QuotePreview data={active} totals={totals} /> : null}
        </section>
        <div data-casework-next />
        <ToolGuide />
        <SupportSection />
        <AuthorPromoSection />
      </main>
      <Footer saved={documents.saveState === 'saved'} onClearStorage={documents.clearAll} />
    </>
  );
}
