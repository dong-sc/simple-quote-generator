import { useState, type ReactNode } from 'react';

interface CollapsibleFieldGroupProps {
  title: string;
  children: ReactNode;
}

// 用 details／summary：summary 不是表單控制項，文件鎖定（fieldset disabled）時仍可展開查看。
export function CollapsibleFieldGroup({
  title,
  children,
}: CollapsibleFieldGroupProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <details
      className="collapsible-field-group span-two"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="collapsible-field-toggle">
        <span className="collapsible-field-icon" aria-hidden="true">
          {isOpen ? '⌃' : '⌄'}
        </span>
        <span>{title}</span>
      </summary>
      <div className="collapsible-field-content">{children}</div>
    </details>
  );
}
