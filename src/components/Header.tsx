const flow = ['填寫雙方資料', '列出項目與金額', '檢查、列印'];

export function Header() {
  return (
    <header className="cw-hero cw-shell">
      <p className="cw-tool">
        <img src="/identity/logo.svg" alt="" width="28" height="28" />
        <span>Quote</span>
      </p>
      <h1>報價單製作</h1>
      <p className="cw-lead">整理服務項目、費用與報價條件，列印或另存 PDF 給客戶。</p>
      <ol className="cw-flow" aria-label="使用步驟">
        {flow.map((step, index) => (
          <li key={step}>
            <b>{String(index + 1).padStart(2, '0')}</b>
            {step}
          </li>
        ))}
      </ol>
    </header>
  );
}
