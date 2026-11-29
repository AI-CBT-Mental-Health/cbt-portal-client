import { Link } from 'react-router-dom'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui'

/** Open the client's program to assign a file submission in its clinical context. */
export function AssignDialog({ clientId }) {
  return (
    <Button asChild size="sm" variant="brand" data-testid="btn-assign-open">
      <Link to={`/therapist/clients/${encodeURIComponent(clientId)}/courses`}>
        <Send size={16} /> Giao bài
      </Link>
    </Button>
  )
}
