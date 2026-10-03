/**
 * @file mockApiAdapter — wraps public/js/mockApi.js thành async function thuần,
 * tránh leak global `window.CBTai` ra React layer.
 *
 * Single source of mock data: `/data/{resource}.json` được Vite serve từ
 * `public/data/*.json`. Khi tích hợp BE thật, chỉ cần tắt `VITE_USE_MOCK`
 * — httpClient sẽ bỏ qua adapter và gọi axios.
 */

const CACHE = /** @type {Record<string, any>} */ ({})

/**
 * Lấy data theo resource name. Cache in-memory trong 1 session.
 * @param {string} resource
 * @returns {Promise<any>}
 */
export async function getMockData(resource) {
  if (CACHE[resource]) return CACHE[resource]
  try {
    const res = await fetch(`/data/${resource}.json`)
    if (!res.ok) throw new Error(`Mock data not found: ${resource}`)
    const data = await res.json()
    CACHE[resource] = data
    return data
  } catch (err) {
    console.error('[mockApiAdapter]', err)
    // Trả object rỗng để UI không crash; KHÔNG cache fail.
    return {}
  }
}

/**
 * Adapter — nhận resource + opts, trả Promise<data>.
 *
 * Hiện tại chỉ support GET (mock); POST/PUT/DELETE trong mock mode chỉ ghi
 * vào localStorage hoặc in-memory state.
 *
 * @param {string} resource
 * @param {{ method?: string, body?: any }} [opts]
 */
export async function mockApiAdapter(resource, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase()
  if (method === 'GET') {
    return getMockData(resource)
  }
  // Mutations: chỉ log + resolve; UI optimistic update có thể thêm sau
  console.warn(`[mockApiAdapter] mock ${method} /${resource} noop`, opts.body)
  return { ok: true, mock: true }
}

/** Force clear cache (testing only) */
export function clearMockCache() {
  for (const k of Object.keys(CACHE)) delete CACHE[k]
}