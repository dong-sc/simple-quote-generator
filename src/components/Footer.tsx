import { VisitorCounter } from './VisitorCounter';

interface FooterProps {
  saved: boolean;
  onClearStorage: () => void;
}

export function Footer({ saved, onClearStorage }: FooterProps) {
  return (
    <footer className="cw-footer cw-shell">
      <div className="cw-footer-actions">
        <span className={saved ? 'cw-save' : 'cw-save is-unsaved'} role="status">
          {saved ? '已保存在這個瀏覽器' : '這次的修改尚未保存'}
        </span>
        <button className="button quiet danger small" type="button" onClick={onClearStorage}>
          清除此工具的本機紀錄
        </button>
      </div>
      <p className="cw-fine">試算與格式僅供參考，最終內容以雙方確認為準。本工具不構成法律或稅務意見。</p>
      <VisitorCounter />
      <p className="cw-copy">© 2026 Dong Lin Photo · 保留所有權利</p>
    </footer>
  );
}
