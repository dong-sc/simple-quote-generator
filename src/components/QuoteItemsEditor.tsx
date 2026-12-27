import { useEffect, useRef } from 'react';
import { NumberInput } from './NumberInput';
import type { QuoteData, QuoteItem } from '../types/quote';
import { calculateItemSubtotal } from '../utils/calculation';
import { formatCurrency } from '../utils/currency';
import { createEmptyItem } from '../utils/defaultQuote';

interface QuoteItemsEditorProps {
  data: QuoteData;
  onChange: (data: QuoteData) => void;
}

export function QuoteItemsEditor({ data, onChange }: QuoteItemsEditorProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const focusNew = useRef(false);

  // 新增品項後，游標直接移到新的那一張。
  useEffect(() => {
    if (!focusNew.current) return;
    focusNew.current = false;
    listRef.current?.querySelector<HTMLElement>('.item-card:last-child input')?.focus();
  }, [data.items.length]);

  function updateItem(id: string, patch: Partial<QuoteItem>) {
    onChange({
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  }

  function addItem() {
    focusNew.current = true;
    onChange({ ...data, items: [...data.items, createEmptyItem()] });
  }

  function removeItem(target: QuoteItem, index: number) {
    const hasContent =
      target.category.trim() ||
      target.name.trim() ||
      target.description.trim() ||
      Number(target.unitPrice) > 0;
    const label = target.name.trim() || `品項 ${index + 1}`;
    if (hasContent && !window.confirm(`刪除「${label}」？這一列的內容會清掉，無法復原。`)) {
      return;
    }
    const nextItems = data.items.filter((item) => item.id !== target.id);
    onChange({ ...data, items: nextItems.length > 0 ? nextItems : [createEmptyItem()] });
  }

  return (
    <section className="form-section">
      <div className="section-title-row">
        <h2>報價項目</h2>
        <button className="button small" type="button" onClick={addItem}>
          新增品項
        </button>
      </div>
      <div className="items-editor" ref={listRef}>
        {data.items.map((item, index) => (
          <article className="item-card" key={item.id}>
            <div className="item-card-header">
              <strong>品項 {index + 1}</strong>
              <button
                className="button quiet danger small"
                type="button"
                onClick={() => removeItem(item, index)}
              >
                刪除
              </button>
            </div>
            <div className="field-grid item-grid">
              <label className="wide-field">
                類別
                <input
                  value={item.category}
                  onChange={(event) =>
                    updateItem(item.id, { category: event.target.value })
                  }
                  placeholder="例如：攝影服務、設計費、顧問費"
                />
              </label>
              <label className="wide-field">
                品項名稱
                <input
                  value={item.name}
                  onChange={(event) => updateItem(item.id, { name: event.target.value })}
                />
              </label>
              <label>
                數量
                <NumberInput
                  value={item.quantity}
                  onValue={(value) => updateItem(item.id, { quantity: value })}
                />
              </label>
              <label>
                單位
                <input
                  value={item.unit}
                  onChange={(event) => updateItem(item.id, { unit: event.target.value })}
                  placeholder="式"
                />
              </label>
              <label className="item-price-field">
                單價
                <NumberInput
                  value={item.unitPrice}
                  onValue={(value) => updateItem(item.id, { unitPrice: value })}
                />
              </label>
              <label className="wide-field">
                說明
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(event) =>
                    updateItem(item.id, { description: event.target.value })
                  }
                />
              </label>
            </div>
            <p className="item-subtotal">
              小計 {formatCurrency(calculateItemSubtotal(item, data.currency), data.currency)}
            </p>
          </article>
        ))}
      </div>
      <button className="button items-add-more" type="button" onClick={addItem}>
        ＋ 再加一個品項
      </button>
    </section>
  );
}
