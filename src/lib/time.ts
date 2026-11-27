/** 83.456 -> "1:23.456" (hoặc "1:01:23.456" nếu dài hơn 1 giờ) */
export function formatTime(sec: number, decimals = 3): string {
  if (!isFinite(sec) || sec < 0) sec = 0
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const sStr = s.toFixed(decimals).padStart(decimals ? decimals + 3 : 2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sStr}` : `${m}:${sStr}`
}

/** Chấp nhận "83.4", "1:23.4", "1:01:23" ... Trả về null nếu không hợp lệ. */
export function parseTime(text: string): number | null {
  const parts = text.trim().replace(',', '.').split(':')
  if (parts.length === 0 || parts.length > 3) return null
  let total = 0
  for (const p of parts) {
    if (!/^\d*\.?\d*$/.test(p) || p === '' || p === '.') return null
    total = total * 60 + parseFloat(p)
  }
  return isFinite(total) ? total : null
}

export function formatDuration(sec: number): string {
  return sec < 60 ? `${sec.toFixed(2)}s` : formatTime(sec, 1)
}
