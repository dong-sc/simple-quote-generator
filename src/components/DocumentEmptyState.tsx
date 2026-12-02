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
      <p>
        {ownParty}資料填一次就好，之後新增的{noun}會自動沿用。
        <br />
        有備份檔的話，可以用工具列的「匯入備份」接著做。
      </p>
      <button className="button" type="button" onClick={onCreate}>
        ＋ 新增{noun}
      </button>
    </section>
  );
}
