/**
 * @file Auth data access — compat shim.
 *
 * Trước đây file này chứa toàn bộ logic mock (demo accounts, đăng nhập giả,
 * lưu user vào localStorage). Sau khi nối BE thật, toàn bộ logic đó không còn
 * dùng nữa nên đã xoá.
 *
 * Giữ lại hai hàm `getCurrentUser` / `setCurrentUser` vì có ~30 call site đang
 * import trực tiếp từ đây. Chúng giờ là shim bọc quanh `authStore` (Zustand
 * persist), nên các call site đó không phải sửa gì.
 *
 * Luồng đăng nhập thật nằm ở `src/features/auth/data/*` — gọi `/auth/login`,
 * `/auth/register`, `/auth/logout`, `/auth/me`.
 */
export { getCurrentUser, setCurrentUser } from '@/stores/authStore'
