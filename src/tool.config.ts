/**
 * 這個工具自己的設定。共用元件（品牌列、系列列、頁尾計數、分享）都從這裡讀，
 * 所以共用檔案在三個工具裡可以保持一模一樣。
 * 識別色在 src/styles/tool.css。
 */
export const toolConfig = {
  /** 與 Dong Tools 總站 src/data/tools.ts 的 id 相同 */
  id: 'quote',
  /** 頁首標題 */
  title: '報價單製作',
  /** 隱私說明「詳情」裡這個工具自己的條目；共通的條目在 PrivacyNote.tsx */
  privacy: [
    '每份報價單都會自動保存在這個瀏覽器，列在「我的報價單」；只有這台裝置、這個瀏覽器讀得到。',
    '上傳的 Logo 與簽名檔會先縮小，再和報價內容一起保存在瀏覽器，不會傳到任何伺服器。',
    '「匯出備份」會下載一個 .json 檔，包含所有報價單、Logo 與簽名檔；換電腦時用「匯入備份」接回來。備份檔含簽名影像，請放在安全的位置。',
  ],
  /** 品牌列顯示的英文工具名 */
  name: 'Quote',
  url: 'https://quote.donglinphoto.com/',
  shareTitle: '報價單製作工具｜Dong Tools',
  shareText:
    '不用登入、不需安裝，打開就能快速產生可列印、可另存 PDF 的報價單。推薦給自由工作者與小型工作室。',
  /** Abacus 計數 namespace，與 tools.ts 的 counterNamespace 相同 */
  counterNamespace: 'donglinphoto-quote',
  counterText: (count: string) => `已幫 ${count} 位接案者算過「會不會開太便宜」`,
};
