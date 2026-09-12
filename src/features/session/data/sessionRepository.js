/**
 * @file Repository = cổng giao tiếp với backend cho entity Session.
 *
 * Quy tắc: Component KHÔNG được gọi `httpClient` trực tiếp; chỉ gọi repository.
 * Mapping endpoint giả định (cần khớp backend):
 * - GET    /sessions                  -> Session[]
 * - GET    /sessions/:id              -> Session
 * - POST   /sessions                  -> Session
 * - POST   /sessions/:id/messages     -> Message
 * - POST   /sessions/:id/close        -> Session
 */
import { httpClient } from '@/core/http/httpClient'

export const sessionRepository = {
  /** @returns {Promise<Session[]>} */
  list: () => httpClient.get('/sessions').then((r) => r.data),

  /** @param {string} id @returns {Promise<Session>} */
  getById: (id) => httpClient.get(`/sessions/${id}`).then((r) => r.data),

  /** @param {Partial<Session>} payload @returns {Promise<Session>} */
  create: (payload) => httpClient.post('/sessions', payload).then((r) => r.data),

  /** @param {{id:string, content:string}} args */
  sendMessage: ({ id, content }) =>
    httpClient.post(`/sessions/${id}/messages`, { content }).then((r) => r.data),

  /** @param {string} id */
  close: (id) => httpClient.post(`/sessions/${id}/close`).then((r) => r.data),
}
