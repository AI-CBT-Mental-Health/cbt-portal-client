import { ArrowRight, CalendarDays, HeartHandshake } from 'lucide-react'
import { Link } from 'react-router-dom'

import { formatDateTime } from '@/core/format'

export function DashboardHero({ dateLabel, greeting, nextSession }) {
  return (
    <section aria-label="Chào mừng" className="care-welcome">
      <div className="care-welcome-heading">
        <div>
          <p className="care-eyebrow">HÀNH TRÌNH CHĂM SÓC CỦA BẠN</p>
          <h1>{greeting}</h1>
          <p>Mỗi bước nhỏ hôm nay đều có ý nghĩa. Hãy bắt đầu theo nhịp của bạn.</p>
        </div>
        <span className="care-date">{dateLabel}</span>
      </div>
      <div className="care-intention-banner">
        <span className="care-intention-icon">
          <HeartHandshake size={27} aria-hidden="true" />
        </span>
        <div className="flex-1">
          <h2>Hôm nay bạn cảm thấy thế nào?</h2>
          <p>Dành một phút lắng nghe và ghi lại cảm xúc của mình.</p>
        </div>
        <Link to="/client/mood" className="care-primary-link">
          Ghi tâm trạng hôm nay <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="care-section-heading">
        <h2>Tiếp tục hành trình của bạn</h2>
        <Link to="/client/sessions">
          Chương trình của tôi <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="care-resume-grid">
        <Link to="/client/sessions?tab=mine" className="care-resume-card">
          <img src="/images/dashboard/welcome-mindful-pause.webp" width="112" height="86" alt="" />
          <div>
            <span>KHÔNG GIAN THỰC HÀNH</span>
            <h3>Chương trình và bài tập của bạn</h3>
            <p>Tiếp nối lộ trình cùng tham vấn viên</p>
          </div>
          <ArrowRight size={19} aria-hidden="true" />
        </Link>
        <aside aria-label="Buổi hẹn kế tiếp" className="care-resume-card">
          <span className="care-calendar-icon">
            <CalendarDays size={29} aria-hidden="true" />
          </span>
          <div>
            <span>BUỔI HẸN KẾ TIẾP</span>
            <h3>{nextSession?.title || 'Chưa có buổi hẹn nào sắp tới.'}</h3>
            <p>
              {nextSession
                ? formatDateTime(nextSession.scheduledAt)
                : 'Kết nối để được đồng hành theo nhu cầu của bạn.'}
            </p>
            <Link
              to={nextSession ? '/client/sessions' : '/client/counselors'}
              className="care-text-link"
            >
              {nextSession ? 'Xem lịch' : 'Tìm tham vấn viên'}{' '}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}
