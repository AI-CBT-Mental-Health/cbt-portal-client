/**
 * @file Repository cho auth. Mọi HTTP call liên quan đến auth đều đi qua đây.
 * KHÔNG gọi trực tiếp httpClient từ component/hook — luôn qua repository.
 *
 * Mapping endpoint (cần khớp với backend):
 * - POST /auth/login    -> AuthSession
 * - POST /auth/register -> AuthSession
 * - GET  /auth/me       -> User
 * - POST /auth/logout   -> void
 */
import { httpClient } from '@/core/http/httpClient'

export const authRepository = {
  /** @param {{email:string, password:string}} credentials */
  login: (credentials) => httpClient.post('/auth/login', credentials).then((r) => r.data),

  /** @param {{email:string, password:string, fullName:string, role:string}} payload */
  register: (payload) => httpClient.post('/auth/register', payload).then((r) => r.data),

  /** @returns {Promise<User>} */
  me: () => httpClient.get('/auth/me').then((r) => r.data),

  logout: () => httpClient.post('/auth/logout').then((r) => r.data),
}
