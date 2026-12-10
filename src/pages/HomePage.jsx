import { ArrowRight, BookOpen, ClipboardCheck, HeartHandshake, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  CoursesTabs,
  CrisisBanner,
  FaqAccordion,
  ServicesGrid,
  SmartImage,
  StatsRow,
  TeamGrid,
} from '@/components/ui'

const GOALS = [
  {
    title: 'Hiểu cảm xúc của mình',
    description: 'Bắt đầu với câu chuyện của bạn.',
    to: '/register',
    icon: ClipboardCheck,
  },
  {
    title: 'Tìm người đồng hành',
    description: 'Kết nối với tham vấn viên phù hợp.',
    to: '/counselors',
    icon: HeartHandshake,
  },
  {
    title: 'Xây dựng thói quen tốt',
    description: 'Khám phá bài tập và kiến thức CBT.',
    to: '/articles',
    icon: BookOpen,
  },
]

export function HomePage() {
  return (
    <div className="mind-home">
      <section className="mind-home-hero" aria-labelledby="home-hero-title">
        <div className="care-container mind-home-hero-grid">
          <div className="mind-home-intro">
            <p className="mind-home-eyebrow">MIND · TRỊ LIỆU NHẬN THỨC HÀNH VI</p>
            <h1 id="home-hero-title">
              Một bước nhỏ hôm nay.
              <br />
              <span>Một thay đổi cho chính bạn.</span>
            </h1>
            <p className="mind-home-lead">
              Hiểu cảm xúc, thực hành kỹ năng CBT và tìm người đồng hành. Bắt đầu hành trình chăm
              sóc tinh thần theo nhịp riêng của bạn.
            </p>
            <div className="mind-home-actions">
              <Link to="/register" className="mind-home-button">
                Bắt đầu miễn phí <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/counselors" className="mind-home-button mind-home-button-outline">
                Khám phá tham vấn viên
              </Link>
            </div>
            <p className="mind-home-reassurance">
              <ShieldCheck size={17} aria-hidden="true" /> Không gian riêng tư. Có người đồng hành.
            </p>
          </div>
          <div className="mind-home-photo">
            <SmartImage name="atmosphere-cozy" priority sizes="(min-width: 1024px) 560px, 100vw" />
            <div className="mind-home-photo-note">
              <span>CHĂM SÓC BẢN THÂN, TỪNG NGÀY</span>
              <p>Không cần phải biết hết mọi câu trả lời để bắt đầu.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mind-home-goals" aria-labelledby="home-goals-title">
        <div className="care-container">
          <div className="mind-home-section-heading">
            <div>
              <p className="mind-home-eyebrow">BẮT ĐẦU TỪ ĐIỀU BẠN CẦN</p>
              <h2 id="home-goals-title">Hôm nay, bạn muốn chăm sóc mình thế nào?</h2>
            </div>
            <Link to="/about">
              Tìm hiểu về MIND <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="mind-home-goal-grid">
            {GOALS.map(({ title, description, to, icon: Icon }) => (
              <Link to={to} key={title} className="mind-home-goal">
                <Icon size={25} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ServicesGrid />
      <CoursesTabs />
      <section className="mind-home-journey" aria-labelledby="home-journey-title">
        <div className="care-container">
          <div className="mind-home-section-heading">
            <div>
              <p className="mind-home-eyebrow">RÕ RÀNG Ở MỖI BƯỚC</p>
              <h2 id="home-journey-title">Một hành trình phù hợp với bạn</h2>
            </div>
          </div>
          <ol className="mind-home-step-grid">
            {[
              [
                'Hiểu điểm bắt đầu',
                'Tạo tài khoản và hoàn thành đánh giá để hiểu thêm về tình trạng hiện tại.',
              ],
              [
                'Chọn cách đồng hành',
                'Trao đổi với tham vấn viên và cùng xây dựng mục tiêu phù hợp.',
              ],
              [
                'Thực hành từng ngày',
                'Thực hiện bài tập CBT, ghi lại cảm xúc và theo dõi sự thay đổi của bạn.',
              ],
            ].map(([title, description], index) => (
              <li key={title}>
                <span className="mind-home-step-number">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <TeamGrid nicknameOnly />
      <StatsRow />
      <section className="mind-home-faq" aria-label="Câu hỏi thường gặp">
        <FaqAccordion />
      </section>
      <section className="mind-home-final" aria-labelledby="home-final-title">
        <div className="care-container">
          <div>
            <p className="mind-home-eyebrow">BẮT ĐẦU CÙNG MIND</p>
            <h2 id="home-final-title">Dành một chút thời gian cho chính mình.</h2>
            <p>Bắt đầu với bài đánh giá miễn phí, rồi chọn bước tiếp theo phù hợp với bạn.</p>
          </div>
          <Link to="/register" className="mind-home-button">
            Tạo tài khoản miễn phí <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <div id="crisis" className="scroll-mt-24">
        <CrisisBanner />
      </div>
    </div>
  )
}
