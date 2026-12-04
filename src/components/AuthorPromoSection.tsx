// 文字與連結和 Dong Tools 總站 src/data/tools.ts 的 author 一致；只在網頁上顯示，不會印進文件。
export function AuthorPromoSection() {
  return (
    <section className="author-promo-section" aria-labelledby="author-promo-title">
      <div className="author-promo-card">
        <div className="author-promo-content">
          <p className="author-promo-label">Dong Lin Photo</p>

          <h2 id="author-promo-title">做這些工具的人，平常在拍照。</h2>

          <p>
            主要拍活動、舞台與記者會現場。報價、請款這些事重複久了，就順手寫成工具，
            把麻煩處理掉，剩下的時間拿去把照片拍好。
          </p>

          <p>如果你正在找攝影師，或想聊聊拍攝合作，從這裡開始。</p>
        </div>

        <div className="author-promo-actions">
          <a
            className="button"
            href="https://donglinphoto.com/works"
            target="_blank"
            rel="noopener noreferrer"
          >
            看攝影作品
            <span className="sr-only">（另開新分頁）</span>
          </a>
          <a
            className="button quiet"
            href="https://donglinphoto.com/booking"
            target="_blank"
            rel="noopener noreferrer"
          >
            談拍攝合作
            <span className="sr-only">（另開新分頁）</span>
          </a>
        </div>
      </div>
    </section>
  );
}
