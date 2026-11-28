import { ArrowRight, BarChart3, BookOpen, MessageCircle, PenLine } from 'lucide-react'
import { Link } from 'react-router-dom'

const TILES = [
  {
    to: '/client/sessions?tab=mine',
    label: 'Bài tập CBT',
    sub: 'Hiểu suy nghĩ, thay đổi từng bước',
    kind: 'Thực hành có hướng dẫn',
    icon: BookOpen,
    image: '/images/dashboard/cbt-guided-writing.webp',
    tag: 'Theo lộ trình của bạn',
  },
  {
    to: '/client/mood',
    label: 'Nhật ký tâm trạng',
    sub: 'Cho cảm xúc một khoảng lặng',
    kind: 'Chăm sóc mỗi ngày',
    icon: PenLine,
    image: '/images/dashboard/mood-reflection.webp',
    tag: 'Một phút cho bản thân',
  },
  {
    to: '/client/screening',
    label: 'Làm lại sàng lọc',
    sub: 'Nhìn lại sức khỏe tinh thần',
    kind: 'PHQ-9 · GAD-7',
    icon: BarChart3,
    image: '/images/dashboard/screening-personal-notes.webp',
    tag: 'Theo dõi tiến triển',
  },
  {
    to: '/client/chat/ai',
    label: 'Trò chuyện với AI',
    sub: 'Một nơi để bắt đầu chia sẻ',
    kind: 'Hỗ trợ tự chăm sóc',
    icon: MessageCircle,
    image: '/images/dashboard/chat-reaching-out.webp',
    tag: 'Luôn sẵn sàng, 24/7',
  },
]

export function FeaturedTiles() {
  return (
    <ul className="care-card-grid" role="list">
      {TILES.map(({ to, label, sub, kind, icon: Icon, image, tag }) => (
        <li key={to}>
          <Link to={to} className="care-content-card group">
            <div className="care-card-image">
              <img src={image} alt="" width="480" height="300" loading="lazy" />
              <span className="care-card-image-label">
                <Icon size={14} aria-hidden="true" /> MIND · CBT
              </span>
            </div>
            <div className="care-card-body">
              <span className="care-card-kind">{kind}</span>
              <h3>{label}</h3>
              <p>{sub}</p>
              <div className="care-card-footer">
                <span>{tag}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
