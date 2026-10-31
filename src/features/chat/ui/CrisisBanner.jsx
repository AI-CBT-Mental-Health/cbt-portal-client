import { Alert } from '@/components/ui'

/**
 * @file Crisis hotline banner — hiển thị khi crisis severity >= medium.
 */
export function CrisisBanner({ severity = 'medium' }) {
  if (severity === 'none' || severity === 'low') return null
  return (
    <Alert variant="error" className="mb-4">
      <h3 className="font-semibold">🆘 Hỗ trợ khẩn cấp</h3>
      <p className="mt-1 text-sm">Nếu bạn hoặc ai đó đang trong khủng hoảng, hãy gọi ngay:</p>
      <ul className="mt-2 space-y-1 text-sm">
        <li>
          <strong>111</strong> — Tổng đài quốc gia bảo vệ trẻ em
        </li>
        <li>
          <strong>115</strong> — Cấp cứu y tế
        </li>
        <li>
          <strong>1900 6868</strong> — Đường dây tư vấn tâm lý
        </li>
      </ul>
    </Alert>
  )
}
