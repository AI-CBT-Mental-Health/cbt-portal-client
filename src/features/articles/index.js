// Public API của feature articles.
// Bên ngoài chỉ import từ đây để đảm bảo internal structure có thể refactor tự do.
export { default as ArticleReader } from "./ui/ArticleReader";
export {
  relatedArticles,
  formatArticleDate,
  isHttpUrl,
} from "./domain/articles";
