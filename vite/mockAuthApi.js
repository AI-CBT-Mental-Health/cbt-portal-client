/**
 * @file Vite dev plugin: mock API endpoints (/api/auth/*).
 *
 * Mục đích: HTML trong iframe gọi fetch('/api/auth/login') mà không cần BE.
 * Chỉ hoạt động khi `npm run dev`. Khi build production, các endpoint này
 * không tồn tại — cần BE thật.
 *
 * Demo accounts (mock mode):
 *  - client@cbt.vn     → role=client
 *  - therapist@cbt.vn  → role=therapist
 *  - supervisor@cbt.vn → role=supervisor
 *  - admin@cbt.vn      → role=admin
 */
const DEMO_ACCOUNTS = {
  'client@cbt.vn': { id: 'c-001', fullName: 'Nguyễn Minh Anh', role: 'client' },
  'therapist@cbt.vn': { id: 't-001', fullName: 'TS. Trần Thanh Hà', role: 'therapist', specialty: 'Trầm cảm & Lo âu' },
  'supervisor@cbt.vn': { id: 's-001', fullName: 'PGS. Lê Hoàng Yến', role: 'supervisor' },
  'admin@cbt.vn': { id: 'a-001', fullName: 'Quản trị hệ thống', role: 'admin' },
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => { data += chunk })
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}) } catch (e) { reject(e) }
    })
    req.on('error', reject)
  })
}

function send(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

export function mockAuthApi() {
  return {
    name: 'mock-auth-api',
    configureServer(server) {
      server.middlewares.use('/api/auth/login', async (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
        try {
          const body = await readBody(req)
          const key = String(body.email || '').trim().toLowerCase()
          const user = DEMO_ACCOUNTS[key]
          if (!user) {
            return send(res, 401, {
              error: 'Email không tồn tại. Thử: client@cbt.vn, therapist@cbt.vn, supervisor@cbt.vn, admin@cbt.vn',
            })
          }
          return send(res, 200, { user: { email: key, ...user }, token: 'mock-' + Date.now() })
        } catch (e) {
          return send(res, 400, { error: e.message })
        }
      })

      server.middlewares.use('/api/auth/register', async (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
        try {
          const body = await readBody(req)
          if (!body.email || !body.fullName || !body.password) {
            return send(res, 400, { error: 'Vui lòng nhập đầy đủ họ tên, email, mật khẩu' })
          }
          if (body.password.length < 6) {
            return send(res, 400, { error: 'Mật khẩu phải ít nhất 6 ký tự' })
          }
          if (!['client', 'therapist'].includes(body.role)) {
            return send(res, 400, { error: 'Role không hợp lệ (chỉ chấp nhận client hoặc therapist)' })
          }
          const key = String(body.email).trim().toLowerCase()
          if (DEMO_ACCOUNTS[key]) {
            return send(res, 409, { error: 'Email đã được đăng ký' })
          }
          const user = {
            id: `${body.role === 'therapist' ? 't' : 'c'}-${Date.now()}`,
            email: key,
            fullName: body.fullName,
            role: body.role,
            ...(body.specialty ? { specialty: body.specialty } : {}),
          }
          return send(res, 200, { user, token: 'mock-' + Date.now() })
        } catch (e) {
          return send(res, 400, { error: e.message })
        }
      })
    },
  }
}
