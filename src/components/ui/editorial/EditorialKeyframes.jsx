/**
 * @file EditorialKeyframes — single source cho keyframes editorial.
 *
 * Trước đây mỗi client page khai báo lại `<style>{ @keyframes ed-rise ... }</style>`
 * inline. Component này render đúng 1 lần, auto-inject qua client side. Khi
 * layout render (<DashboardShell>), React sẽ tự dedupe nếu cùng element, nhưng
 * để chắc chắn — đặt vào <head> qua React Portal cũng OK. Ta dùng cách đơn
 * giản: render inline style trong component, browser dedupe cùng CSSOM.
 *
 * Phải đặt SAU global CSS resets (Tailwind) và TRƯỚC page content để animation
 * `both` không nhảy khi load. Cách dùng: import + render 1 lần trong layout.
 *
 * Triết lý: editorial animation rất nhẹ — `ed-rise` 8px translateY 0.55s
 * cubic-bezier(0.2, 0.7, 0.2, 1); `ed-pulse` chỉ áp dụng cho dot trạng thái.
 */
export function EditorialKeyframes() {
  return (
    <style>{`
      @keyframes ed-rise {
        from { opacity: 0; transform: translateY(8px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes ed-fade {
        from { opacity: 0; } to { opacity: 1; }
      }
      @keyframes ed-pulse {
        0%, 100% { opacity: 0.7; }
        50%      { opacity: 1; }
      }
      .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
      .ed-fade { animation: ed-fade 0.6s ease-out both; }
      .ed-pulse { animation: ed-pulse 1.8s ease-in-out infinite; }
    `}</style>
  )
}
