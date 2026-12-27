import { useEffect, useRef, useState } from 'react';
import { IMAGE_ERROR, resizeImage } from '../utils/image';

interface ImageFileInputProps {
  label: string;
  maxWidth: number;
  maxHeight: number;
  /** 收到縮好的圖片（data URL）。讀取失敗時不會呼叫，原本的圖片保留。 */
  onImage: (dataUrl: string) => void;
}

// 圖片上傳欄位：Logo 與簽名檔共用。
export function ImageFileInput({ label, maxWidth, maxHeight, onImage }: ImageFileInputProps) {
  const [error, setError] = useState('');
  // 讀圖需要一點時間，完成時要用最新的 onImage，才不會蓋掉這段期間的輸入。
  const latest = useRef(onImage);
  useEffect(() => {
    latest.current = onImage;
  }, [onImage]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await resizeImage(file, maxWidth, maxHeight);
      setError('');
      latest.current(dataUrl);
    } catch {
      setError(IMAGE_ERROR);
    }
  }

  return (
    <>
      <label>
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            // 清掉選取值，移除後才能再選同一個檔案。
            event.currentTarget.value = '';
            void handleFile(file);
          }}
        />
      </label>
      {error ? (
        <p className="upload-note is-error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
