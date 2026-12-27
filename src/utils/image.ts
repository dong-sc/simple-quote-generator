export const IMAGE_ERROR = '讀不到這張圖片，原本的圖片沒有變更。請改用 JPG 或 PNG。';

/** 讀取上傳的圖片並等比縮進指定大小，輸出 PNG data URL（保留透明背景）。 */
export async function resizeImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not supported.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
