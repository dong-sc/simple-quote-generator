import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

// 即時預覽：A4 文件以 transform: scale() 縮成欄寬，保持比例（docs/casework-design.md §7.5）。
// 手機寬度（≤760px）不縮放，改用預覽紙張的手機版排版，字才讀得清楚。
const A4_WIDTH_PX = (210 / 25.4) * 96;
const MOBILE_QUERY = '(max-width: 760px)';

export function PreviewScaler({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const page = pageRef.current;
    if (!frame || !page || typeof ResizeObserver === 'undefined') return;
    const mobile = window.matchMedia(MOBILE_QUERY);

    const measure = () => {
      if (mobile.matches) {
        setFit(null);
        return;
      }
      const scale = Math.min(1, frame.clientWidth / A4_WIDTH_PX);
      const height = Math.ceil(page.offsetHeight * scale);
      setFit((current) =>
        current && Math.abs(current.scale - scale) < 0.001 && current.height === height
          ? current
          : { scale, height },
      );
    };

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(page);
    mobile.addEventListener('change', measure);
    measure();
    return () => {
      observer.disconnect();
      mobile.removeEventListener('change', measure);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className={fit ? 'cw-preview-frame is-scaled' : 'cw-preview-frame'}
      style={fit ? { height: fit.height } : undefined}
    >
      <div
        ref={pageRef}
        className="cw-preview-page"
        style={fit ? { transform: `scale(${fit.scale})` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
