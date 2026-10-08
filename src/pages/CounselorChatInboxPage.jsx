/**
 * CounselorChatInboxPage — list thread cua counselor.
 *
 * Route: /therapist/chat
 * - Sidebar: ChatInboxList (threads cua counselor)
 * - Main: Outlet (render <CounselorChatThreadPage /> khi co :threadId)
 */
import { Outlet } from 'react-router-dom'

import { ChatInboxList } from '@/features/chat/ui/ChatInboxList'

export function CounselorChatInboxPage() {
  return (
    <div className="flex h-[calc(100vh-4rem)]">
      <aside className="w-80 flex-shrink-0 border-r bg-white">
        <div className="border-b bg-gray-50 px-4 py-3">
          <h1 className="text-base font-semibold">Hộp thư chat</h1>
          <p className="mt-0.5 text-xs text-gray-500">Tin nhắn từ bệnh nhân</p>
        </div>
        <div className="overflow-y-auto">
          <ChatInboxList />
        </div>
      </aside>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
