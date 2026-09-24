/**
 * Domain layer cho feature articles.
 * Pure functions — KHÔNG import React, KHÔNG import Firebase.
 */

/**
 * Format timestamp (ms) sang chuỗi ngày kiểu Việt Nam (dd/MM/yyyy).
 *
 * @param {number|string|Date} ts - timestamp epoch ms hoặc Date
 * @returns {string}
 */
export const formatArticleDate = (ts) => new Date(ts).toLocaleDateString("vi-VN");

/**
 * Kiểm tra chuỗi có phải URL http/https hợp lệ.
 *
 * @param {string|null|undefined} u
 * @returns {boolean}
 */
export const isHttpUrl = (u) => /^https?:\/\//i.test(u ?? "");

/**
 * Lấy danh sách bài viết liên quan tới bài hiện tại.
 * Ưu tiên cùng category, sau đó sắp theo `ts` giảm dần.
 *
 * @param {{id: string, category: string, ts: number, published: boolean}} article
 * @param {Array<{id: string, category: string, ts: number, published: boolean}>} articles
 * @param {number} [limit=3]
 * @returns {Array}
 */
export function relatedArticles(article, articles, limit = 3) {
  return articles
    .filter((a) => a.id !== article.id && a.published)
    .sort(
      (a, b) =>
        (b.category === article.category) - (a.category === article.category) ||
        b.ts - a.ts
    )
    .slice(0, limit);
}
