import { ArrowRight, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCourses } from '@/features/home/data/useHomeData'

export function CoursesTabs() {
  const { data: courses = [] } = useCourses()
  const featured = courses.filter((course) => course.image).slice(0, 4)
  if (!featured.length) return null
  return (
    <section className="mind-home-courses" aria-label="Chương trình trị liệu">
      <div className="care-container">
        <div className="mind-home-section-heading">
          <div><p className="mind-home-eyebrow">LỘ TRÌNH CÓ HƯỚNG DẪN</p><h2>Khám phá chương trình CBT</h2><p>Các bước thực hành cụ thể, cùng mục tiêu và thời lượng rõ ràng.</p></div>
          <Link to="/counselors">Tìm người hướng dẫn <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <ul className="mind-home-course-grid">
          {featured.map((course) => (
            <li key={course.id}>
              <Link to="/register" className="mind-home-course-card">
                <img src={toCdnUrl(course.image, { w: 640, h: 360, crop: 'fill' })} alt="" loading="lazy" width="640" height="360" />
                <div className="mind-home-course-body">
                  <p className="mind-home-course-provider">MIND · Chương trình CBT</p>
                  <h3>{course.title}</h3>
                  <p className="mind-home-course-description">{course.description || course.subtitle}</p>
                  <div className="mind-home-course-meta"><span><Clock size={14} aria-hidden="true" /> {course.duration || `${course.sessions} buổi`}</span><span>{course.level || 'Có hướng dẫn'}</span></div>
                  <div className="mind-home-course-footer"><span>{course.priceLabel || 'Tìm hiểu chương trình'}</span><ArrowRight size={18} aria-hidden="true" /></div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
