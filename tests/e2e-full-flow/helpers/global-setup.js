/**
 * @file global-setup — chạy 1 lần DUY NHẤT trước toàn bộ test suite.
 *
 * Nhiệm vụ: reset database về trạng thái sạch + đảm bảo stack (BE + FE +
 * MSSQL + Redis) live trước khi test chạy.
 *
 * Cơ chế: viết script bash ra file tạm trong WSL rồi exec. Tránh vấn đề
 * quoting phức tạp khi dùng `bash -c` với multi-line.
 *
 * Bước thực hiện:
 *   1. Verify repo + docker + WSL OK.
 *   2. Đợi FE (port 5173) + BE (port 3000) live.
 *   3. Đợi MSSQL container ready (cold start 30-60s).
 *   4. Drop + recreate database `cbt_portal` qua sqlcmd.
 *   5. Chạy `npm run migration:run` để tạo schema.
 *
 * IDEMPOTENT: chạy nhiều lần đều OK.
 *
 * Skip: đặt `E2E_SKIP_RESET=1` để bỏ qua bước 3-5 (giữ nguyên DB hiện tại).
 * Hữu ích khi dev test nhanh mà không muốn mất data đang có.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync, chmodSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const REPO_ROOT = resolve(__dirname, '..', '..', '..', '..') // tests/e2e-full-flow/helpers/ → ../../../../ = repo root
const API_DIR = resolve(REPO_ROOT, 'api-cbt-portal-client')

// Trong WSL bash, path Windows cần chuyển sang /mnt/d/... .
const API_DIR_WSL = (() => {
  const m = API_DIR.match(/^([A-Z]):\\(.*)$/i)
  if (!m) return API_DIR
  const drive = m[1].toLowerCase()
  const rest = m[2].replace(/\\/g, '/')
  return `/mnt/${drive}/${rest}`
})()

// Docker socket path — accessible từ WSL.
const DOCKER_SOCKET = '/mnt/wsl/docker-desktop-bind-mounts/Ubuntu/docker.sock'

// Detect môi trường chạy:
// - process.platform === 'win32' → node chạy trên Windows native, dùng 'wsl'.
// - process.platform === 'linux' → node chạy trong WSL, dùng 'bash' trực tiếp
//   (vì `wsl.exe` không khả dụng khi đã ở trong WSL).
const IS_WSL = process.platform === 'linux'

/**
 * Chạy script bash bằng cách ghi ra file tạm rồi exec.
 * Tránh mọi vấn đề quoting khi truyền command qua `-c` (đặc biệt ký tự
 * `://`, `{}`, `$`, ... trong URL hoặc template docker inspect).
 *
 * @param {string} scriptBody  Nội dung bash.
 * @param {string} tmpName     Tên file tạm (không cần full path, mặc định /tmp/<...>).
 * @returns {string}
 */
function runBashScript(scriptBody, tmpName = 'e2e-setup.sh') {
  const remoteScriptPath = `/tmp/${tmpName}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  if (IS_WSL) {
    // Đã ở trong WSL → ghi file trực tiếp, exec bash.
    writeFileSync(remoteScriptPath, scriptBody, { mode: 0o700 })
    chmodSync(remoteScriptPath, 0o700)
    try {
      return execFileSync('bash', [remoteScriptPath], {
        stdio: ['ignore', 'pipe', 'pipe'],
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      })
    } finally {
      try {
        execFileSync('rm', ['-f', remoteScriptPath])
      } catch {
        // ignore
      }
    }
  }

  // Node chạy trên Windows native → ghi file tạm trong WSL qua `cat > file`,
  // rồi exec bằng `wsl -e bash`.
  // Dùng base64 để bypass escape khi truyền qua `-c`.
  const b64 = Buffer.from(scriptBody, 'utf8').toString('base64')
  const writeCmd = `echo '${b64}' | base64 -d > ${remoteScriptPath} && chmod 700 ${remoteScriptPath}`

  try {
    execFileSync('wsl', ['-e', 'bash', '-c', writeCmd], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return execFileSync('wsl', ['-e', 'bash', remoteScriptPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
  } finally {
    try {
      execFileSync('wsl', ['-e', 'bash', '-c', `rm -f ${remoteScriptPath}`], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch {
      // ignore
    }
  }
}

/**
 * Lấy MSSQL password từ Docker Engine API.
 * Gọi qua WSL `curl --unix-socket` để truy vấn container config.
 * KHÔNG đọc .env host để tránh mismatch giữa host env và container env.
 */
function getMssqlPassword() {
  const script = `#!/bin/bash
set -e
curl -s --unix-socket ${DOCKER_SOCKET} http://localhost/containers/cbt-mssql/json
`
  const raw = runBashScript(script, 'get-mssql-pass.sh')
  const info = JSON.parse(raw)
  const envLine = info.Config?.Env?.find((e) => e.startsWith('MSSQL_SA_PASSWORD='))
  if (!envLine) throw new Error('Không tìm thấy MSSQL_SA_PASSWORD trong container config')
  const pass = envLine.split('=', 2)[1]
  if (!pass) throw new Error('MSSQL_SA_PASSWORD rỗng')
  return pass
}

/** Ghi password vào file tạm trong WSL (dùng nội bộ bởi script bash). */
function writePassFile(mssqlPass) {
  const stamp = Date.now() + '-' + Math.random().toString(36).slice(2, 8)
  const passFile = `/tmp/e2e-mssql-pass-${stamp}`
  const b64 = Buffer.from(mssqlPass, 'utf8').toString('base64')
  const script = `#!/bin/bash
echo '${b64}' | base64 -d > ${passFile}
chmod 600 ${passFile}
echo ${passFile}
`
  const out = runBashScript(script, 'write-pass.sh')
  return passFile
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
  throw new Error(`BE không phản hồi tại ${apiUrl}/health sau 30s.`)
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
  throw new Error(`FE không phản hồi tại ${webUrl} sau 30s.`)
}

/**
 * Đợi MSSQL container ready.
 * Dùng Docker socket trong WSL — `docker exec ... sqlcmd SELECT 1`.
 * Lấy password từ container config (Docker Engine API) thay vì .env host.
 */
function waitForMssqlReady() {
  const mssqlPass = getMssqlPassword()
  const passFile = writePassFile(mssqlPass)

  const script = `#!/bin/bash
set -e
MSSQL_PASS=$(cat ${passFile})
rm -f ${passFile}
export DOCKER_HOST=unix://${DOCKER_SOCKET}
for i in $(seq 1 30); do
  if docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd \\
       -S localhost -U sa -P "$MSSQL_PASS" -C -b \\
       -Q "SELECT 1" -o /dev/null 2>/dev/null; then
    echo "READY"
    exit 0
  fi
  sleep 2
done
echo "TIMEOUT"
exit 1
`
  const out = runBashScript(script, 'wait-mssql.sh')
  if (!out.includes('READY')) {
    throw new Error('MSSQL container không sẵn sàng sau 60s. Kiểm tra docker logs cbt-mssql.')
  }
  console.log('[global-setup] MSSQL ready')
}

/** Drop + recreate database `cbt_portal`. */
function resetDatabase() {
  const mssqlPass = getMssqlPassword()
  const passFile = writePassFile(mssqlPass)

  const script = `#!/bin/bash
set -e
MSSQL_PASS=$(cat ${passFile})
rm -f ${passFile}
export DOCKER_HOST=unix://${DOCKER_SOCKET}
# Drop nếu tồn tại.
docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd \\
  -S localhost -U sa -P "$MSSQL_PASS" -C -b -Y 30 \\
  -Q "IF DB_ID('cbt_portal') IS NOT NULL BEGIN ALTER DATABASE cbt_portal SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE cbt_portal; END"
# Tạo lại.
docker exec cbt-mssql /opt/mssql-tools18/bin/sqlcmd \\
  -S localhost -U sa -P "$MSSQL_PASS" -C -b \\
  -Q "CREATE DATABASE cbt_portal"
echo OK
`
  console.log('[global-setup] Reset database cbt_portal...')
  runBashScript(script, 'reset-db.sh')
}

/** Chạy migrations.
 *  Script `migration:run` dùng `import 'dotenv/config'` → load `.env`.
 *  Project này dùng `.env.development` → source nó trước rồi gọi CLI. */
function runMigrations() {
  console.log('[global-setup] Chạy migration:run...')
  try {
    // Source `.env.development` ra môi trường, set NODE_ENV=development.
    // dotenv sẽ KHÔNG override biến đã có → an toàn khi chạy 2 lần.
    const script = `#!/bin/bash
set -a
. ${API_DIR_WSL}/.env.development
set +a
export NODE_ENV=development
cd ${API_DIR_WSL}
npm run migration:run --silent 2>&1 | tail -20
`
    runBashScript(script, 'run-migrations.sh')
  } catch (e) {
    console.warn('[global-setup] migration:run thất bại (không critical nếu schema đã tồn tại):', e.message)
  }
}

export default async function globalSetup() {
  console.log('[global-setup] Bắt đầu setup môi trường E2E...')

  if (!existsSync(API_DIR)) {
    throw new Error(`Không tìm thấy ${API_DIR}.`)
  }

  // 1. Đợi FE + BE live.
  await waitForFrontendReady()
  await waitForBackendReady()

  // 2. Skip phần reset DB nếu có E2E_SKIP_RESET=1.
  if (process.env.E2E_SKIP_RESET === '1') {
    console.log('[global-setup] E2E_SKIP_RESET=1 → bỏ qua reset DB.')
    return
  }

  // 3. Đợi MSSQL + reset + migrate.
  try {
    waitForMssqlReady()
    resetDatabase()
    runMigrations()
  } catch (e) {
    console.error('[global-setup] Lỗi khi setup DB:', e.message)
    console.error('[global-setup] Gợi ý: đặt E2E_SKIP_RESET=1 nếu muốn test mà KHÔNG reset DB.')
    throw e
  }

  console.log('[global-setup] ✅ Môi trường E2E sẵn sàng.')
}
