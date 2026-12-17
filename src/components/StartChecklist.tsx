import { useEffect, useState } from 'react';

interface StartChecklistProps {
  /** 我方的稱呼，例如「報價方」 */
  ownParty: string;
  /** 對象未填時的顯示，例如「未填客戶」；步驟名稱取「未填」後面的字 */
  counterpartyFallback: string;
  /** 我方資料是否已填 */
  ownDone: boolean;
  /** 對象是否已填 */
  counterpartyDone: boolean;
  /** 目前有幾份文件；超過一份代表已經會用，不再顯示 */
  documentCount: number;
  /** 記住「已完成」用的 localStorage 鍵，通常是文件的 storageKey */
  storageKey: string;
}

const RADIUS = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function readDone(key: string) {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeDone(key: string) {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // 寫不進去時，下次開啟會再顯示一次，不影響文件。
  }
}

// 第一份文件的開始清單：三步做完（或按「略過」）後不再出現。只記一個旗標，不存文件內容。
export function StartChecklist({
  ownParty,
  counterpartyFallback,
  ownDone,
  counterpartyDone,
  documentCount,
  storageKey,
}: StartChecklistProps) {
  const flagKey = `${storageKey}:started`;
  const [printed, setPrinted] = useState(false);
  const [finished, setFinished] = useState(true);

  useEffect(() => {
    setFinished(readDone(flagKey));
    const onPrint = () => setPrinted(true);
    window.addEventListener('beforeprint', onPrint);
    return () => window.removeEventListener('beforeprint', onPrint);
  }, [flagKey]);

  const counterparty = counterpartyFallback.replace(/^未填/, '') || '對象';
  const steps = [
    { label: `填${ownParty}資料`, done: ownDone },
    { label: `填${counterparty}`, done: counterpartyDone },
    { label: '輸出 PDF', done: printed },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  const allDone = doneCount === steps.length;

  useEffect(() => {
    if (allDone) writeDone(flagKey);
  }, [allDone, flagKey]);

  if (finished || documentCount > 1) return null;

  const dismiss = () => {
    writeDone(flagKey);
    setFinished(true);
  };

  return (
    <section className="cw-start" aria-label="開始清單">
      <svg className="cw-start-ring" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <circle cx="12" cy="12" r={RADIUS} />
        <circle
          className="cw-start-ring-fill"
          cx="12"
          cy="12"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - doneCount / steps.length)}
        />
      </svg>
      <p className="cw-start-count" role="status">
        {allDone ? '完成' : `開始 ${doneCount}/${steps.length}`}
      </p>
      <ol className="cw-start-steps">
        {steps.map((step) => (
          <li key={step.label} className={step.done ? 'is-done' : undefined}>
            <span aria-hidden="true">{step.done ? '✓' : '○'}</span>
            {step.label}
            <span className="sr-only">{step.done ? '（已完成）' : '（未完成）'}</span>
          </li>
        ))}
      </ol>
      <button className="button quiet small" type="button" onClick={dismiss}>
        {allDone ? '收起' : '略過'}
      </button>
    </section>
  );
}
