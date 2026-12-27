import { useState } from 'react';
import { cleanNumberText, parseNumberText } from '../utils/number';

interface NumberInputProps {
  value: number | '';
  onValue: (value: number | '') => void;
  /** 只收整數（天數、次數）。 */
  integer?: boolean;
}

// 數字欄位。不用 type="number"：滑鼠滾輪會偷改金額，貼上「15,000」也可能整個變空白。
export function NumberInput({ value, onValue, integer = false }: NumberInputProps) {
  // 輸入途中保留原文字（例如「12.」），離開欄位後改顯示實際數值。
  const [draft, setDraft] = useState<string | null>(null);

  function commit(text: string) {
    setDraft(cleanNumberText(text, integer));
    onValue(parseNumberText(text, integer));
  }

  return (
    <input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      value={draft ?? String(value)}
      onChange={(event) => {
        // 中文輸入法組字中先不整理，選字完成再處理。
        if ((event.nativeEvent as InputEvent).isComposing) setDraft(event.target.value);
        else commit(event.target.value);
      }}
      onCompositionEnd={(event) => commit(event.currentTarget.value)}
      onBlur={() => setDraft(null)}
    />
  );
}
