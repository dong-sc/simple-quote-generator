import type { ReactNode } from 'react';

// 使用說明與常見問題整段收合（§2.8）。內容仍在 HTML 裡，結構化資料照樣讀得到。
export function ToolGuideFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="tool-guide-content" aria-label={label}>
      <details className="cw-guide">
        <summary>使用說明與常見問題</summary>
        {children}
      </details>
    </section>
  );
}
