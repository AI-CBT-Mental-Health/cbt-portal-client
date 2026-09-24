import { useEffect } from "react";
import { ChevronRight, X } from "lucide-react";
import { formatArticleDate, isHttpUrl, relatedArticles } from "../domain/articles";

/**
 * Inline Badge (chỉ dùng nội bộ ArticleReader).
 * Tách khỏi `Badge` dùng chung trong App.jsx để feature này tự chứa.
 */
function ReaderBadge({ tone = "primary", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/**
 * Modal đọc chi tiết 1 bài viết.
 *
 * Props:
 *  - article: bài viết đang mở (đối tượng đầy đủ)
 *  - articles: danh sách bài viết đã published (dùng để gợi ý liên quan)
 *  - onSelect: nhận id khi user click bài liên quan
 *  - onClose: đóng modal
 *
 * Hành vi:
 *  - Click overlay hoặc nút X → đóng
 *  - Nhấn Escape → đóng
 *  - Mount → khóa scroll body, unmount → restore
 *  - Nội dung dài: modal KHÔNG giãn quá viewport, content tự cuộn nội bộ
 */
export default function ArticleReader({ article, articles, onSelect, onClose }) {
  const related = relatedArticles(article, articles);

  // Khóa scroll body khi mở, restore khi đóng
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Đóng bằng phím Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="news-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <article className="news-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-soft"
          aria-label="Đóng"
        >
          <X size={20} />
        </button>

        <header className="news-modal-header">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <ReaderBadge tone="primary">{article.category}</ReaderBadge>
            {!article.published && <ReaderBadge tone="accent">Bản nháp</ReaderBadge>}
            <span className="text-xs text-soft">
              {formatArticleDate(article.ts)} · {article.authorName}
            </span>
          </div>
          <h2 className="text-xl font-medium text-ink mb-3">{article.title}</h2>
          <p className="text-soft mb-4">{article.summary}</p>
        </header>

        <div className="news-body">{article.content}</div>

        {isHttpUrl(article.sourceUrl) && (
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-sm inline-block mt-4"
          >
            Xem nguồn tham khảo
          </a>
        )}

        {related.length > 0 && (
          <footer className="news-modal-footer">
            <div className="font-medium text-ink text-sm mb-2">Bài viết liên quan</div>
            <ul className="space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(r.id)}
                    className="text-left text-sm text-primary flex items-center gap-1"
                  >
                    <ChevronRight size={14} /> {r.title}
                  </button>
                </li>
              ))}
            </ul>
          </footer>
        )}
      </article>
    </div>
  );
}
