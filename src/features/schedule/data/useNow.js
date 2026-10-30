import { useEffect, useState } from 'react'

/** Epoch ms hiện tại, tự cập nhật để con số đếm ngược không bị cũ khi mở trang lâu. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
