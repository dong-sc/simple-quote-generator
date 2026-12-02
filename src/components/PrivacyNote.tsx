export function PrivacyNote() {
  return (
    <section className="cw-privacy" aria-label="資料處理說明">
      <p>
        <b>資料只存在這台裝置的瀏覽器，不會上傳。</b>
        不用登入；換裝置或清除瀏覽器資料就會消失，重要內容請另存 PDF 或匯出 Excel 留存。
      </p>
      <details>
        <summary>資料怎麼處理、要注意什麼</summary>
        <ul>
          <li>填寫內容會自動保存在這個瀏覽器，只有這台裝置、這個瀏覽器讀得到。</li>
          <li>上傳的 Logo 與簽名檔會先縮小，再和報價內容一起保存在瀏覽器，不會傳到任何伺服器。</li>
          <li>
            同時在兩個分頁編輯時，這一頁不會覆寫另一頁已保存的內容；畫面會提醒你先列印或複製文字版。
          </li>
          <li>在共用電腦上用完，請按頁尾的「清除此工具的本機紀錄」。</li>
          <li>頁面只會送出一次匿名的使用次數，不包含任何填寫內容。</li>
        </ul>
      </details>
    </section>
  );
}
