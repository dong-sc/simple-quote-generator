// 文字與連結和 Dong Tools 總站 src/data/tools.ts 的 author 一致；只在網頁上顯示，不會印進文件。
export function AuthorPromoSection() {
  return (
    <section className="author-promo-section" aria-labelledby="author-promo-title">
      <div className="author-promo-card">
        <h2 id="author-promo-title">
          <span className="author-promo-label">Dong Lin Photo</span>
          做這些工具的人，平常在拍照。
        </h2>
        <div className="author-promo-actions">
          <a
            className="button small"
            href="https://donglinphoto.com/works"
            target="_blank"
            rel="noopener noreferrer"
          >
            看攝影作品
            <span className="sr-only">（另開新分頁）</span>
          </a>
          <a
            className="button quiet small"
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
