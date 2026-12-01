import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui'
import { useMyConnectionRequests } from '@/features/connection-requests/data/useConnectionRequests'
import { SupervisorChatCard } from '@/features/chat/ui/SupervisorChatCard'
import { useAiCounselorRecommendations } from '@/features/counselors/data/useCounselors'
import { CompareSheet } from '@/features/counselors/ui/CompareSheet'
import { CounselorRow } from '@/features/counselors/ui/CounselorRow'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

const MAX_COMPARE = 3
const NOTICES = {
  ai_unavailable: [
    'AI hiện không hoạt động',
    'AI chưa thể tạo gợi ý hợp lệ. Đây là sự cố phân tích của AI, chưa thể kết luận rằng không có chuyên gia phù hợp. Bạn có thể thử lại hoặc nhờ giám sát viên hỗ trợ.',
  ],
  no_match: [
    'Chưa có chuyên gia phù hợp',
    'Hiện không có chuyên gia đáp ứng nhu cầu đánh giá trong danh sách có thể lựa chọn. Đây không phải lỗi AI. Bạn có thể nhờ giám sát viên tìm người phù hợp; không nên chọn người khác chuyên môn chỉ để đặt lịch.',
  ],
  intake_required: [
    'Bạn cần hoàn tất đánh giá ban đầu',
    'Hãy hoàn thành bài đánh giá để AI có cơ sở lựa chọn chuyên gia phù hợp với nhu cầu của bạn.',
  ],
}

export function ClientCounselorsPage() {
  const { data, isLoading, isFetching, isError, refetch } = useAiCounselorRecommendations()
  const { data: connectionData } = useMyConnectionRequests()
  const connected = connectionData?.requests?.find(
    (r) =>
      ['approved', 'accepted'].includes(r.status) &&
      (!connectionData.assignedCounselorId || r.counselorId === connectionData.assignedCounselorId),
  )
  const suggestions = connectionData?.requests?.filter((r) => r.status === 'awaiting_client') ?? []
  const [compareIds, setCompareIds] = useState([])
  const [showCompare, setShowCompare] = useState(false)
  const loading = isLoading || isFetching
  const recommendations = !isError && data?.status === 'ready' ? (data.counselors ?? []) : []
  const others = !isError && data?.status !== 'intake_required' ? (data?.otherCounselors ?? []) : []
  const all = [...recommendations, ...others]
  const compareList = all.filter((c) => compareIds.includes(c.id))
  const notice = isError
    ? [
        'Không tải được kết quả gợi ý',
        'Kết nối tới hệ thống gặp sự cố. Chưa thể xác định AI có hoạt động hay có chuyên gia phù hợp. Vui lòng thử tải lại.',
      ]
    : NOTICES[data?.status]
  const toggleCompare = (id) =>
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((value) => value !== id)
        : prev.length < MAX_COMPARE
          ? [...prev, id]
          : prev,
    )

  return (
    <div className="relative mx-auto w-full max-w-4xl space-y-8 py-6 pb-28 sm:py-8">
      <ClientPageHeader
        title="Người phù hợp với bạn"
        description="AI lựa chọn tối đa 3 chuyên gia dựa trên hồ sơ đánh giá và kết quả PHQ-9 mới nhất của bạn, rồi giải thích riêng cho từng người. Khi bạn làm lại đánh giá, gợi ý sẽ được cập nhật theo kết quả mới."
      />
      {connected || connectionData?.assignedCounselorId ? (
        <section
          className="cbt-surface border-brand-200 bg-brand-50 p-5"
          aria-label="Tham vấn viên đang đồng hành"
        >
          <p className="text-xs font-semibold text-brand-700">ĐÃ ĐƯỢC GIÁM SÁT VIÊN DUYỆT</p>
          <h2 className="mt-2 text-xl font-semibold">
            {connected?.counselorName || 'Bạn đã có tham vấn viên đồng hành'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Bạn đã được kết nối, không cần gửi lại yêu cầu. Nếu muốn thay đổi người đồng hành, hãy
            trao đổi với giám sát viên trước.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="brand">
              <Link to="/client/chat">Mở tin nhắn</Link>
            </Button>
            <Button asChild variant="outline">
              <Link
                to={`/client/counselors/${connectionData.assignedCounselorId || connected.counselorId}`}
              >
                Xem hồ sơ
              </Link>
            </Button>
          </div>
        </section>
      ) : null}
      {suggestions.length ? (
        <section
          className="cbt-surface border-sky-200 bg-sky-50 p-5"
          aria-label="Đề xuất từ giám sát viên"
        >
          <h2 className="text-lg font-semibold">Giám sát viên đang chờ bạn xác nhận</h2>
          {suggestions.map((r) => (
            <div key={r.id} className="mt-3">
              <p className="font-medium">{r.counselorName}</p>
              <p className="mt-1 text-sm text-slate-600">
                {r.reviewNote ||
                  'Xem hồ sơ và quyết định xem người đồng hành này có phù hợp với bạn.'}
              </p>
            </div>
          ))}
          <Button asChild variant="brand" className="mt-4">
            <Link to="/client/my-requests">Xem đề xuất và phản hồi</Link>
          </Button>
        </section>
      ) : null}
      {loading ? (
        <p role="status" className="cbt-surface p-6 text-slate-600">
          AI đang chọn tối đa 3 chuyên gia phù hợp nhất và giải thích cho bạn…
        </p>
      ) : notice ? (
        <section role="status" className="cbt-surface bg-amber-50 p-6 text-amber-950">
          <h2 className="text-lg font-semibold">{notice[0]}</h2>
          <p className="mt-2 text-sm leading-relaxed">{notice[1]}</p>
          {data?.status === 'intake_required' && !isError ? (
            <Link to="/client/intake" className="mt-4 inline-block font-semibold underline">
              Làm bài đánh giá ban đầu
            </Link>
          ) : isError || data?.status === 'ai_unavailable' ? (
            <Button variant="outline" className="mt-4" onClick={() => refetch()}>
              Thử lại gợi ý AI
            </Button>
          ) : null}
        </section>
      ) : null}
      <SupervisorChatCard />
      {!loading && recommendations.length > 0 ? (
        <section aria-label="Chuyên gia do AI đề xuất">
          <h2 className="text-2xl font-bold text-slate-900">
            {recommendations.length} chuyên gia phù hợp nhất do AI đề xuất
          </h2>
          <p className="mt-2 mb-4 text-sm text-slate-600">
            {recommendations.length < 3 ? 'Hiện chỉ có số lượng chuyên gia phù hợp như trên. ' : ''}
            Gợi ý hỗ trợ bạn lựa chọn; giám sát viên sẽ xem xét trước khi kết nối.
          </p>
          {data.specialtyNeeded?.length > 0 ? (
            <p className="mb-4 text-sm text-brand-700">
              Chuyên môn cần tìm: {data.specialtyNeeded.join(' · ')}
            </p>
          ) : null}
          <ScrollView
            label="Chuyên gia do AI đề xuất"
            items={recommendations}
            renderPage={(rows, _pageIndex, offset) => (
              <ol role="list" className="space-y-4">
                {rows.map((c, index) => (
                  <CounselorRow
                    key={c.id}
                    counselor={c}
                    recommendationRank={offset + index + 1}
                    isComparing={compareIds.includes(c.id)}
                    onToggleCompare={() => toggleCompare(c.id)}
                  />
                ))}
              </ol>
            )}
          />
        </section>
      ) : null}
      {!loading && others.length > 0 ? (
        <section aria-label="Chuyên gia ngoài gợi ý AI">
          <h2 className="text-2xl font-bold text-slate-900">Chuyên gia khác và chuyên môn</h2>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-amber-800">
            Những người dưới đây không thuộc gợi ý phù hợp của AI. Họ có thể thuộc chuyên khoa khác
            hoặc chưa đáp ứng nhu cầu đánh giá của bạn. Hãy đọc chuyên môn và nhờ giám sát viên xác
            nhận trước khi yêu cầu kết nối.
          </p>
          <ScrollView
            label="Chuyên gia ngoài gợi ý AI"
            items={others}
            renderPage={(rows) => (
              <ol role="list" className="cbt-surface divide-y divide-slate-900/[0.06]">
                {rows.map((c) => (
                  <CounselorRow
                    key={c.id}
                    counselor={c}
                    isFallback
                    isComparing={compareIds.includes(c.id)}
                    onToggleCompare={() => toggleCompare(c.id)}
                  />
                ))}
              </ol>
            )}
          />
        </section>
      ) : null}
      {compareIds.length > 0 ? (
        <div className="fixed bottom-4 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
          <span className="text-sm">
            Đã chọn {compareIds.length}/{MAX_COMPARE}
          </span>
          <Button variant="ghost" onClick={() => setCompareIds([])}>
            Xoá hết
          </Button>
          <Button
            variant="brand"
            disabled={compareList.length < 2}
            onClick={() => setShowCompare(true)}
          >
            So sánh
          </Button>
        </div>
      ) : null}
      {showCompare && compareList.length > 1 ? (
        <CompareSheet counselors={compareList} onClose={() => setShowCompare(false)} />
      ) : null}
    </div>
  )
}
