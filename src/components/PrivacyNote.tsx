import { toolConfig } from '../tool.config';

// 隱私說明（§4）：一行摘要，細節收在「詳情」裡；各工具的條目在 tool.config.ts。
const common = [
  '不用登入；換裝置或清除瀏覽器資料就會消失，重要內容請先匯出備份。',
  '同時在兩個分頁編輯時，這一頁不會覆寫另一頁已保存的內容；畫面會提醒你先匯出備份，再重新載入。',
  '在共用電腦上用完，請按頁尾的「清除此工具的本機紀錄」。',
  '頁面只會送出一次匿名的使用次數，不包含任何填寫內容。',
];

export function PrivacyNote() {
  return (
    <details className="cw-privacy">
      <summary>
        資料只存在這台裝置，不上傳
        <span className="cw-info" aria-hidden="true">
          i
        </span>
        <span className="sr-only">（展開資料處理說明）</span>
      </summary>
      <ul>
        {[...toolConfig.privacy, ...common].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  );
}
