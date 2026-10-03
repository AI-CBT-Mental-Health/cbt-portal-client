/**
 * @file Mock API wrapper — load JSON từ /data/*.json với delay giả lập.
 * Đơn giản hoá: trả về Promise<data>; mọi HTML dùng await mockApi.get('counselors').
 */
(function (global) {
  'use strict'

  const CACHE = {}

  function get(name) {
    if (CACHE[name]) return Promise.resolve(CACHE[name])
    return fetch(`/data/${name}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Mock data not found: ${name}`)
        return r.json()
      })
      .then((data) => {
        CACHE[name] = data
        return data
      })
      .catch((err) => {
        console.error('[mockApi]', err)
        // Trả về object rỗng để UI không crash
        // Lưu ý: KHÔNG cache kết quả fail để user có thể retry bằng cách refresh
        return {}
      })
  }

  function delay(ms) {
    return new Promise((r) => setTimeout(r, ms))
  }

  global.CBTai = global.CBTai || {}
  global.CBTai.api = { get, delay }
})(window)
