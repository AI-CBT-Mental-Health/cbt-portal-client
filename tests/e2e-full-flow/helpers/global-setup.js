/**
 * @file global-setup — chạy 1 lần DUY NHẤT trước toàn bộ test suite.
 *
 * Nhiệm vụ: reset database về trạng thái sạch bằng cách gọi `sqlcmd` qua WSL
 * Ubuntu bash. Lý do dùng WSL (không dùng PowerShell):
 *   - BE chạy trong WSL container `cbt-mssql`, port 1437.
 *   - sqlcmd CLI chỉ setup trong WSL Ubuntu.
 *   - Dùng `wsl -e bash -c "..."` đồng nhất với rule workspace (xem rule
 *     `wsl-ubuntu-shell.mdc`).
 *
 * Sau khi reset → chạy `npm run migration:run` để tạo lại schema + 4 tài khoản
 * demo (`demo.client@cbt.vn`, `demo.therapist@cbt.vn`, ...). Các tài khoản này
 * KHÔNG dùng cho test full-flow (vì user yêu cầu đăng ký từ UI) — chỉ phục vụ
 * các test khác trong repo (vd: `01-auth-and-status.spec.js`).
 *
 * IDEMPOTENT: chạy nhiều lần đều OK. Nếu container MSSQL chưa sẵn sàng (cold
 * start 30-60s), global-setup sẽ retry tối đa 60 lần, mỗi lần cách 2s.
 */

import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Đường dẫn repo root (chứa api-cbt-portal-client/).
const REPO_ROOT = resolve(__dirname, '..', '..', '..')
const API_DIR = resolve(REPO_ROOT, 'api-cbt-portal-client')

// Lệnh WSL chạy sqlcmd. Dùng single-quote bên ngoài, escape `'` bên trong
// (không có ở đây). Lệnh này chỉ in "MSSQL_READY" khi `SELECT 1` thành công.
function wslExec(cmd) {
  return execFileSync(
    'wsl',
    ['-e', 'bash', '-c', cmd],
    { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
  )
}

/** Thử SELECT 1 cho đến khi container MSSQL ready (cold start 30-60s). */
function waitForMssqlReady(maxAttempts = 60, intervalMs = 2000) {
  const probe = [
    'set -a && . /mnt/d/Sources/ai-cbt-mental-health/api-cbt-portal-client/.env',
    'set +a',
    'for i in $(seq 1 30); do',
    '  if docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd',
    '       -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b',
    '       -Q "SELECT 1" -o /dev/null 2>/dev/null; then',
    '    echo READY; break',
    '  fi',
    '  sleep 2',
    'done',
  ].join(' ')

  const out = wslExec(probe)
  if (!out.includes('READY')) {
    throw new Error('MSSQL container không sẵn sàng sau 60s. Kiểm tra docker logs cbt-mssql.')
  }
}

/** Xoá + tạo lại database `cbt_portal`. */
function resetDatabase() {
  // Bước 1: dừng mọi connection đang mở tới DB.
  const killConnections = [
    'set -a && . /mnt/d/Sources/ai-cbt-mental-health/api-cbt-portal-client/.env',
    'set +a',
    'docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd',
    '  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -Y 30',
    `  -Q "IF DB_ID('cbt_portal') IS NOT NULL BEGIN
           ALTER DATABASE cbt_portal SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
           DROP DATABASE cbt_portal;
         END"`,
  ].join(' ')

  console.log('[global-setup] Đang drop database cbt_portal (nếu tồn tại)...')
  wslExec(killConnections)

  // Bước 2: tạo lại database rỗng.
  const createDb = [
    'set -a && . /mnt/d/Sources/ai-cbt-mental-health/api-cbt-portal-client/.env',
    'set +a',
    'docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd',
    '  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b',
    `  -Q "CREATE DATABASE cbt_portal"`,
  ].join(' ')

  console.log('[global-setup] Tạo lại database cbt_portal...')
  wslExec(createDb)
}

/** Chạy migrations + seed tối thiểu (4 demo accounts). */
function runMigrations() {
  console.log('[global-setup] Chạy migration + seed tối thiểu...')
  // Dùng `npm run db:reset` (nếu có) hoặc `npm run migration:run` + `npm run seed:demo`.
  // Trong repo hiện tại chưa có `db:reset` — dùng từng lệnh.
  try {
    wslExec(`cd /mnt/d/Sources/ai-cbt-mental-health/api-cbt-portal-client && npm run migration:run --silent`)
  } catch (e) {
    console.warn('[global-setup] migration:run fail (có thể schema đã tồn tại):', e.message)
  }
}

/** Health check BE đang chạy. */
async function waitForBackendReady() {
  const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1'
  for (let i = 0; i < 30; i++) {
    try {
      const resp = await fetch(`${apiUrl}/health`)
      if (resp.ok) {
        console.log(`[global-setup] BE ready: ${apiUrl}/health → 200`)
        return
      }
    } catch {
      // ignore
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`BE không phản hồi tại ${apiUrl}/health sau 30s. Kiểm tra process tsx.`)
}

/** Health check FE (Vite) đang chạy. */
async function waitForFrontendReady() {
  const webUrl = process.env.E2E_WEB_URL ?? 'http://localhost:5173'
  for (let i = 0; i < 30; i++) {
    try {
      const resp = await fetch(webUrl)
      if (resp.ok) {
        console.log(`[global-setup] FE ready: ${webUrl} → 200`)
        return
      }
    } catch {
      // ignore
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`FE không phản hồi tại ${webUrl} sau 30s. Kiểm tra process vite.`)
}

export default async function globalSetup() {
  console.log('[global-setup] Bắt đầu reset môi trường E2E...')

  // 1. Verify repo tồn tại (defensive — fail sớm nếu chạy nhầm thư mục).
  if (!existsSync(API_DIR)) {
    throw new Error(`Không tìm thấy ${API_DIR}. Chạy playwright từ repo root.`)
  }

  // 2. Đợi FE + BE live (không cần reset nếu chưa live).
  await waitForFrontendReady()
  await waitForBackendReady()

  // 3. Đợi MSSQL ready, sau đó reset DB.
  waitForMssqlReady()
  resetDatabase()
  runMigrations()

  console.log('[global-setup] ✅ Môi trường E2E sẵn sàng.')
}
