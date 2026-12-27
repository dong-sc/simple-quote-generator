import { useEffect, useRef, useState, type PointerEvent } from 'react';

interface HoldButtonProps {
  className?: string;
  /** 平常的文字，例如「刪除」 */
  label: string;
  /** 按住時的文字，例如「按住刪除」 */
  holdingLabel: string;
  /** 按住滿時間後執行，不再跳確認視窗 */
  onHoldComplete: () => void;
  /** 鍵盤或輔助工具觸發時執行（通常是會跳確認視窗的同一個動作） */
  onPress: () => void;
}

const HOLD_MS = 900;
/** 點一下就放開時，提示「按住刪除」停留的時間 */
const HINT_MS = 1800;

// 按住確認：按住約一秒、底色填滿後才執行，取代確認視窗。鍵盤操作維持原本的確認流程。
export function HoldButton({
  className = 'button',
  label,
  holdingLabel,
  onHoldComplete,
  onPress,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hintTimer = useRef<number | undefined>(undefined);
  const viaPointer = useRef(false);

  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(hintTimer.current);
    },
    [],
  );

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    viaPointer.current = true;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      cancel();
      onHoldComplete();
    }, HOLD_MS);
  };

  return (
    <button
      className={`${className} cw-hold${holding ? ' is-holding' : ''}`}
      type="button"
      title={`按住${label}`}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={() => {
        viaPointer.current = false;
      }}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        // 滑鼠或觸控的點一下不執行，改提示要按住；鍵盤與輔助工具走確認流程。
        if (viaPointer.current) {
          viaPointer.current = false;
          setHint(true);
          window.clearTimeout(hintTimer.current);
          hintTimer.current = window.setTimeout(() => setHint(false), HINT_MS);
          return;
        }
        onPress();
      }}
    >
      <span className="cw-hold-fill" aria-hidden="true" />
      <span className="cw-hold-label">{holding || hint ? holdingLabel : label}</span>
    </button>
  );
}
