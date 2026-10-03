import { Link } from 'react-router-dom'

import { Badge, Card, CardContent } from '@/components/ui'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file AboutPage — Phase 2. Replaces public/about.html.
 */
export function AboutPage() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 4)

  return (
    <>
      <section className="bg-gradient-to-br from-[var(--color-brand-50)] to-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge variant="brand" className="mb-3">
              Về chúng tôi
            </Badge>
            <h1 className="text-4xl font-bold sm:text-5xl">Giới thiệu CBT Portal</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--color-muted)]">
              Trị liệu tâm lý cho mọi người Việt
            </p>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 md:grid-cols-2 md:items-center">
            <div>
              <img
                src="/assets/573-eduwell/images/about-left-image.png"
                alt="Về chúng tôi"
                className="w-full rounded-lg shadow-md"
              />
            </div>
            <div className="space-y-4">
              <Badge variant="info">Sứ mệnh</Badge>
              <h2 className="text-3xl font-bold">Trị liệu tâm lý <em className="bg-[var(--gradient-eduwell)] bg-clip-text text-transparent not-italic">cho mọi người Việt</em></h2>
              <p className="text-[var(--color-muted)]">
                CBT Portal ra đời với sứ mệnh phi lợi nhuận nhằm mang trị liệu nhận thức - hành vi (CBT) — phương pháp trị
                liệu tâm lý được chứng minh hiệu quả nhất thế giới — đến với mọi người Việt Nam, đặc biệt là những ai đang
                gặp khó khăn trong tiếp cận dịch vụ tâm lý chuyên nghiệp.
              </p>
              <ul className="space-y-2 text-sm">
                <li>✅ Đội ngũ tham vấn viên có chứng chỉ hành nghề</li>
                <li>✅ Phương pháp CBT dựa trên bằng chứng khoa học</li>
                <li>✅ Hỗ trợ 24/7 qua chatbot AI</li>
                <li>✅ Bảo mật thông tin tuyệt đối</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-surface-2)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge variant="info" className="mb-3">Đội ngũ</Badge>
            <h2 className="text-3xl font-bold sm:text-4xl">Tham vấn viên <em className="bg-[var(--gradient-eduwell)] bg-clip-text text-transparent not-italic">hàng đầu</em></h2>
            <p className="mt-4 text-[var(--color-muted)]">
              Tất cả tham vấn viên đều có chứng chỉ hành nghề và được đào tạo chuyên sâu về CBT.
            </p>
          </div>
          {isLoading ? (
            <p className="mt-8 text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {counselors.map((c) => (
                <Card key={c.id} className="overflow-hidden">
                  <img src={c.avatar} alt={c.fullName} className="h-48 w-full object-cover" />
                  <CardContent className="p-5">
                    <h3 className="font-semibold">{c.fullName}</h3>
                    <p className="text-sm text-[var(--color-muted)]">{c.title}</p>
                    <p className="mt-3 text-sm">⭐ {c.rating} · {c.totalSessions} phiên</p>
                    <Link to={`/counselors/${c.id}`} className="mt-3 inline-block text-sm font-medium text-[var(--color-brand-600)] hover:underline">
                      Xem chi tiết →
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}