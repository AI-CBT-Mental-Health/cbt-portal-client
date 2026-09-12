import { Sparkles } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * Panel hiển thị gợi ý CBT cho nhà trị liệu.
 * Trong bản setup, panel này hiển thị mock data từ analyzeMessageUseCase.
 *
 * @param {Object} props
 * @param {string} props.sessionId
 */
export function AiSuggestionPanel({ sessionId }) {
  // TODO: thay bằng query thật lấy analysis từ BE.
  const mockSuggestion = {
    cognitiveDistortions: ['catastrophizing', 'overgeneralization'],
    emotions: ['anxiety', 'sadness'],
    riskScore: 0.3,
    cbtSuggestions: [
      'Hỏi về bằng chứng ủng hộ / ngược lại suy nghĩ tự động.',
      'Đề xuất viết lại suy nghĩ theo hướng trung lập hơn.',
      'Ghi nhận cảm xúc trước và sau khi thử thách suy nghĩ.',
    ],
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Sparkles className="h-4 w-4" />
        <CardTitle className="text-base">Gợi ý CBT</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <div className="font-medium">Sai lệch nhận thức</div>
          <div className="text-muted-foreground">
            {mockSuggestion.cognitiveDistortions.join(', ')}
          </div>
        </div>
        <div>
          <div className="font-medium">Cảm xúc</div>
          <div className="text-muted-foreground">{mockSuggestion.emotions.join(', ')}</div>
        </div>
        <div>
          <div className="font-medium">Mức độ rủi ro</div>
          <div className="text-muted-foreground">
            {(mockSuggestion.riskScore * 100).toFixed(0)}%
          </div>
        </div>
        <div>
          <div className="font-medium">Gợi ý</div>
          <ul className="ml-4 list-disc text-muted-foreground">
            {mockSuggestion.cbtSuggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="pt-2 text-xs text-muted-foreground">Session: {sessionId}</div>
      </CardContent>
    </Card>
  )
}
