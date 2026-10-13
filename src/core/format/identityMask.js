/**
 * Mirror của `api-cbt-portal-client/src/core/format/identityMask.ts` cho FE.
 *
 * BE là nơi quyết định mask (xem helper TS). File này dùng cho 2 việc:
 * 1. Fallback khi cùng session tab cũ cached data từ trước khi áp mask —
 *    áp lại ở client để tránh flash data thật.
 * 2. Test utility.
 *
 * Logic PHẢI khớp với helper BE; nếu BE thay đổi mask format thì cũng phải
 * cập nhật file này. Hiện BE là source of truth — FE chỉ áp lại để phòng
 * trường hợp BE chưa deploy hoặc response bị cache.
 */

/** Mask 1 chuỗi tên. "Phạm Hoàng Sơn" → "Phạm H**** S**". */
export function maskFullName(fullName) {
  if (!fullName) return null;
  const trimmed = String(fullName).trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) {
    return `${parts[0]} ${parts[1].charAt(0)}**`;
  }
  const first = parts[0];
  const middle = parts[1].charAt(0) + '****';
  const last = parts[parts.length - 1].charAt(0) + '**';
  return `${first} ${middle} ${last}`;
}

/** Lấy phần thành phố cuối cùng trong location. */
export function onlyCity(location) {
  if (!location) return null;
  const trimmed = String(location).trim();
  if (!trimmed) return null;
  if (!trimmed.includes(',')) return trimmed;
  const parts = trimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? null;
}
