# 報價單製作工具 Simple Quote Generator

一個給自由工作者與小型工作室使用的簡易報價單製作工具。

不用登入、不需安裝、不需要後端。
打開網頁，填寫報價資訊，即可產生一份乾淨、可列印、可另存 PDF 的報價單。

這個工具的目標不是取代大型財務或專案管理系統，而是把大家原本就會做、但很煩的報價單製作流程，變成更低門檻的小工具。

## 專案特色

- 純前端工具，不需要後端、資料庫或帳號系統
- 使用填格子的方式輸入報價單內容
- 即時產生正式文件風格的報價單預覽
- 支援列印與透過瀏覽器另存 PDF
- 支援複製文字版報價內容
- 可保存多份報價單，依日期列在「我的報價單」；新增時沿用最近一份的報價方資料
- 「複製成新報價單」、「標記已送出」鎖定內容
- 匯出備份／匯入備份（JSON，含 Logo 與簽名檔；匯入時略過已存在的報價單）
- 使用 localStorage 自動保存（`dong-tools:quote:v2`，第一次載入會把舊版單份草稿轉成第一份報價單）
- 依系統設定自動切換深色模式；預覽紙張與列印維持白底
- 支援 TWD / USD / JPY / HKD / CNY
- 支援實報實銷資訊與預估總額
- UI 文案使用繁體中文

## 適合誰使用

- 自由工作者
- 小型工作室
- 接案者
- 設計師、攝影師、剪輯師
- 顧問、講師與服務型工作者
- 需要快速產生報價單的人

## 功能列表

- 報價單標題、編號、日期、有效期限與幣別設定
- 報價方資訊欄位
- 客戶資訊欄位
- 多筆報價項目新增、刪除與編輯
- 自動計算服務費小計、折扣、稅額與本次報價小計
- 可勾選是否套用折扣；關閉時不扣款，預覽、列印／PDF、文字版與 Excel 都隱藏折扣列，並保留已填金額
- 稅率可設定為 0%，並顯示未稅 / 免稅
- 金額千分位與幣別格式化
- 付款方式、交付說明、備註與條款欄位
- 條款範本快速加入
- 列印時只顯示報價單內容
- 可關閉雙方簽名簽章欄位，預覽與列印／PDF 同步隱藏，已上傳簽名檔會保留
- 頁尾「清除此工具的本機紀錄」：確認後清除這個瀏覽器保存的所有文件（含舊版草稿）
- 報價單日期以民國年列印（例如 115 年 12 月 2 日）

## 實報實銷功能說明

本工具支援「實報實銷」欄位，適合交通、住宿、材料、代墊費等需要依實際支出另行請款的情境。
實報實銷可選擇是否填寫預估金額。
若填寫預估金額，系統會額外顯示「預估總額」。
若不填寫，則顯示為「另計」。

實報實銷金額不會列入服務費小計，也不參與稅額計算，避免代墊費與服務報價混在一起。

## 隱私說明

本工具不需要登入，也不會將資料上傳到任何伺服器。
資料只存在這台裝置的瀏覽器（localStorage），不會上傳。
換裝置或清除瀏覽器資料前，請先用「匯出備份」留存。
按下頁尾的「清除此工具的本機紀錄」並確認後，所有報價單會從瀏覽器中移除，無法復原。

## 本機開發方式

```bash
npm install
npm run dev
```

開發伺服器啟動後，依終端機顯示的網址開啟瀏覽器即可。

## 建置

```bash
npm run build
```

## GitHub Pages 部署方式

本專案已包含 GitHub Actions workflow：`.github/workflows/deploy.yml`。

使用方式：

1. 將程式推送到 GitHub repository。
2. 到 repository 的 Settings → Pages。
3. Source 選擇 GitHub Actions。
4. push 到 `main` branch 後會自動執行 build 並部署 `dist`。

部署到 GitHub Pages 時，`vite.config.ts` 使用：

```ts
base: "/simple-quote-generator/"
```

若你的 repository 名稱不同，請同步調整 base 路徑。

## Vercel 部署方式

Vercel 可直接匯入此 repository 並使用預設 Vite 設定部署。

若部署到 Vercel 根路徑，`vite.config.ts` 可視情況改為：

```ts
base: "/"
```

## 授權

© 2026 Dong Lin Photo，保留所有權利。原始碼公開僅供閱覽，未經書面同意不得複製、修改、散布或商用。詳見 [LICENSE](LICENSE)。

## 支持專案

如果這個工具對你有幫助，未來可以透過以下方式支持專案：

- Give me a Boba：https://donglinphoto.bobaboba.me
- GitHub Sponsors：placeholder

### 設定 Give me a Boba / GitHub Sponsors

支持連結集中放在 `src/utils/projectLinks.ts`。

建立 Give me a Boba 或 GitHub Sponsors 後，將對應網址填入：

```ts
export const bobaSponsorUrl = "https://donglinphoto.bobaboba.me";
export const githubSponsorsUrl = "https://github.com/sponsors/your-account";
```

若兩者都留空，網站會顯示「支持連結準備中」。

### 社群分享連結

網站底部已提供「分享這個工具」與「複製分享連結」。
分享文字與正式網址同樣集中在 `src/utils/projectLinks.ts`，可依專案語氣調整。


## 靜態 HTML

`npm run build` 會把同一個 React 表單的空白預設狀態預先輸出至 HTML，讓工具標題、欄位與相關工具連結可直接讀取並穩定首屏版面。預先輸出的表單在 JavaScript 還原本機草稿前不可輸入；建置不讀取瀏覽器草稿或使用者檔案，也不需要伺服器 runtime。

## Casework 共用檔

`casework-shared.json` 列出的檔案（共用元件、儲存、樣式、設定與 workflow）是 Casework 共用檔的複本，正本在 [dong-tools-suite/shared/casework-react](https://github.com/dong-sc/dong-tools-suite/tree/main/shared/casework-react)。要改請到那裡改，再執行 `npm run casework:sync` 同步到三個工具；直接在這裡改會讓 `npm test` 失敗。這個工具自己的名稱、網址與識別色在 `src/tool.config.ts`、`src/styles/tool.css`。
