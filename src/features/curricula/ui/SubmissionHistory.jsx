import { SubmissionFiles } from './SubmissionFiles'

import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'

export function SubmissionHistory({ exerciseId, versions, files, rubric }) {
  return (
    <details className="space-y-3">
      <summary>Lịch sử {versions.length} lần nộp</summary>
      {versions.map((version) => {
        const review = version.review
        const attached = (version.answer.attachments || [])
          .map((item) => files.find((file) => file.id === item.id))
          .filter(Boolean)
        return (
          <article key={version.id} className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h4 className="font-medium">
              Lần {version.version} · {new Date(version.submittedAt).toLocaleString('vi-VN')}
            </h4>
            {version.answer.html ? (
              <div
                className="article-content"
                dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(version.answer.html) }}
              />
            ) : (
              <p className="whitespace-pre-wrap">{version.answer.text}</p>
            )}
            <SubmissionFiles key={version.id} exerciseId={exerciseId} files={attached} readOnly />
            {review && (
              <div className="space-y-2">
                <p>
                  {review.action === 'publish'
                    ? `Điểm bài thực hành: ${review.score}/100`
                    : 'Yêu cầu nộp lại bài'}
                </p>
                <p className="whitespace-pre-wrap">{review.feedback}</p>
                {review.action === 'publish' && (
                  <ul>
                    {review.criteria.map((grade) => {
                      const criterion = rubric.find((item) => item.id === grade.id)
                      return (
                        <li key={grade.id}>
                          {criterion?.label || grade.id}: {grade.score}/{criterion?.maxScore}
                        </li>
                      )
                    })}
                  </ul>
                )}
                <ul>
                  {review.comments.map((comment, index) => (
                    <li key={index}>
                      {files.find((file) => file.id === comment.fileId)?.name} · {comment.location}:{' '}
                      {comment.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        )
      })}
    </details>
  )
}
