import { ToolGuideFrame } from './ToolGuideFrame';

// 使用說明與常見問題。放在 React 裡，讓頁尾能排在最後；建置時會一起預先輸出成靜態 HTML。
export function ToolGuide() {
  return (
    <ToolGuideFrame label="報價單製作使用說明">
      <h2>報價單製作可以做什麼？</h2>
      <p>
        適合接案者與工作室製作服務報價：整理項目、數量、費用、折扣、稅額及實報實銷，再輸出給客戶。
      </p>
      <h2>三步使用方法</h2>
      <ol>
        <li>按「新增報價單」，填寫報價方、客戶與報價日期。報價方資料之後新增時會自動沿用。</li>
        <li>加入服務項目，核對單價、數量、折扣、稅率與付款條件。</li>
        <li>
          檢查預覽，列印或另存 PDF，也可複製文字版、匯出 Excel 資料表。送出後按「標記已送出」，內容就會鎖定。
        </li>
      </ol>
      <h2>常見問題</h2>
      <details>
        <summary>如何存成 PDF？</summary>
        <p>
          按「列印／另存 PDF」，在瀏覽器列印視窗選擇「儲存為 PDF」，送出前先核對預覽與分頁。
        </p>
      </details>
      <details>
        <summary>可以保存好幾份報價單嗎？</summary>
        <p>
          可以。每份報價單都列在「我的報價單」，依日期新到舊排列，點一下就能切換。「複製成新報價單」會整份複製，日期改為今天、編號清空；「新增報價單」只沿用最近一份的報價方資料。
        </p>
      </details>
      <details>
        <summary>怎麼備份，或換一台電腦繼續用？</summary>
        <p>
          按「匯出備份」下載 .json 檔，到另一台電腦或瀏覽器按「匯入備份」。已經存在的報價單會略過，不會被覆蓋。資料只存在瀏覽器，清除瀏覽器資料前請先匯出備份。
        </p>
      </details>
      <details>
        <summary>「標記已送出」有什麼用？</summary>
        <p>
          標記後表單會鎖定，避免改到已經給客戶的內容，仍然可以列印。之後要修改，按「恢復編輯」即可。
        </p>
      </details>
      <details>
        <summary>實報實銷會算進服務費嗎？</summary>
        <p>
          實報實銷分開列示，不列入服務費小計或稅額計算；填寫預估金額時會另外顯示預估總額。
        </p>
      </details>
      <details>
        <summary>日期為什麼是民國年？</summary>
        <p>報價單上的日期統一用民國年，例如「115 年 12 月 2 日」，和台灣常見的請款、領據文件一致。</p>
      </details>
      <details>
        <summary>這個工具是誰做的？要付費嗎？</summary>
        <p>
          由 Dong Lin Photo（楊東霖攝影）製作，免費使用，不需註冊。平常主要拍活動、舞台與記者會，接案的報價、請款這些事重複久了，就寫成工具分享出來。需要活動攝影時，可以到{' '}
          <a href="https://donglinphoto.com" target="_blank" rel="noopener">
            donglinphoto.com
            <span className="sr-only">（另開新分頁）</span>
          </a>{' '}
          看作品與預約。
        </p>
      </details>
      <p>
        <a href="https://tools.donglinphoto.com/" target="_blank" rel="noopener">
          查看 Dong Tools 的照片排版、報價與文件工具
          <span className="sr-only">（另開新分頁）</span>
        </a>
      </p>
    </ToolGuideFrame>
  );
}
