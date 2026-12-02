import type { QuoteData, QuoteItem } from '../types/quote';
import { calculateItemSubtotal } from '../utils/calculation';
import { formatCurrency, parseNumberInput } from '../utils/currency';
import { createEmptyItem } from '../utils/defaultQuote';

interface QuoteItemsEditorProps {
  data: QuoteData;
  onChange: (data: QuoteData) => void;
}

export function QuoteItemsEditor({ data, onChange }: QuoteItemsEditorProps) {
  function updateItem(id: string, patch: Partial<QuoteItem>) {
    onChange({
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  }

  function addItem() {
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
      <div className="items-editor">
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
                  placeholder="可留空，例如：攝影服務、設計費、顧問費"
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
                <input
                  min="0"
                  type="number"
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(item.id, {
                      quantity: parseNumberInput(event.target.value),
                    })
                  }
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
              <label>
                單價
                <input
                  min="0"
                  type="number"
                  value={item.unitPrice}
                  onChange={(event) =>
                    updateItem(item.id, {
                      unitPrice: parseNumberInput(event.target.value),
                    })
                  }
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
              小計 {formatCurrency(calculateItemSubtotal(item), data.currency)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
