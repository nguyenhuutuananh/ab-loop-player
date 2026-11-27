export interface Peaks {
  /** min/max xen kẽ: [min0, max0, min1, max1, ...], đã chuẩn hoá về [-1, 1] */
  data: Float32Array
  /** số "bucket" mỗi giây */
  perSecond: number
}

/** Tính đỉnh sóng âm (gộp các kênh) với độ phân giải ~ 400 bucket/giây. */
export function computePeaks(buffer: AudioBuffer, targetPerSecond = 400): Peaks {
  const spb = Math.max(1, Math.round(buffer.sampleRate / targetPerSecond))
  const n = Math.ceil(buffer.length / spb)
  const data = new Float32Array(n * 2)
  const chans: Float32Array[] = []
  for (let c = 0; c < buffer.numberOfChannels; c++) chans.push(buffer.getChannelData(c))
  const nc = chans.length
  let globalMax = 0
  for (let i = 0; i < n; i++) {
    const s0 = i * spb
    const s1 = Math.min(buffer.length, s0 + spb)
    let lo = 0
    let hi = 0
    for (let s = s0; s < s1; s++) {
      let v = 0
      for (let c = 0; c < nc; c++) v += chans[c][s]
      v /= nc
      if (v < lo) lo = v
      else if (v > hi) hi = v
    }
    data[i * 2] = lo
    data[i * 2 + 1] = hi
    const m = Math.max(-lo, hi)
    if (m > globalMax) globalMax = m
  }
  if (globalMax > 0) {
    const k = 1 / globalMax
    for (let i = 0; i < data.length; i++) data[i] *= k
  }
  return { data, perSecond: buffer.sampleRate / spb }
}
