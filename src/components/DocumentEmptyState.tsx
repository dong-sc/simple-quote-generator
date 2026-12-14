interface DocumentEmptyStateProps {
  noun: string;
  ownParty: string;
  onCreate: () => void;
}

// 沒有任何文件時的編輯區（§7.1）。
export function DocumentEmptyState({ noun, ownParty, onCreate }: DocumentEmptyStateProps) {
  return (
    <section className="cw-empty" aria-labelledby="cw-empty-title">
      <h2 id="cw-empty-title">從一份{noun}開始</h2>
      <p>{ownParty}資料填一次，之後自動沿用。</p>
      <button className="button" type="button" onClick={onCreate}>
        ＋ 新增{noun}
      </button>
    </section>
  );
}
