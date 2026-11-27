import SignalsmithStretch, { type StretchNode, type StretchSchedule } from 'signalsmith-stretch'

export interface LoopRange {
  start: number
  end: number
}

interface PendingEvent {
  /** thời điểm (ctx time) cần gửi lệnh xuống node */
  fireAt: number
  /** thời điểm (ctx time, theo thời gian nghe thấy) lệnh có hiệu lực */
  at: number
  kind: 'stop' | 'restart' | 'end'
}

/**
 * Engine phát nhạc dựa trên Signalsmith Stretch (WASM + AudioWorklet):
 * co giãn thời gian chất lượng cao (giữ cao độ kể cả ở 0.25×) và lặp chính xác từng mẫu.
 *
 * Thời gian được tính theo một "mốc" (anchor) tự quản lý:
 *   tại thời điểm AudioContext = anchor.out, vị trí đang nghe = anchor.input
 *
 * Lưu ý về thư viện: `schedule()` chỉ giữ được MỘT thay đổi trong tương lai — lên lịch
 * thay đổi mới sẽ xoá các thay đổi chưa tới. Vì vậy các sự kiện nối tiếp (dừng ở B,
 * phát lại sau khoảng nghỉ, hết bài) được giữ trong hàng đợi riêng và chỉ gửi xuống
 * node ngay trước khi có hiệu lực (xem `tick()`).
 */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private node: StretchNode | null = null
  private gain: GainNode | null = null
  /** độ trễ tổng (vào + ra) của bộ co giãn */
  private latency = 0.12
  private lookahead = 0.14

  duration = 0
  playing = false

  private rate = 1
  private semitones = 0
  private volume = 0.9
  private loop: LoopRange | null = null
  private gapMs = 0

  private anchor = { out: 0, input: 0, native: false }
  private pausedAt = 0
  private lastCycle = 0
  private pending: PendingEvent[] = []
  /** Chế độ có khoảng nghỉ: thời điểm (ctx time) vòng hiện tại dừng ở B. */
  private gapStopAt = Infinity
  private timer: number | undefined

  onLoopWrap: (() => void) | null = null
  onEnded: (() => void) | null = null

  async init() {
    if (this.ctx) return
    this.ctx = new AudioContext({ latencyHint: 'playback' })
    this.node = await SignalsmithStretch(this.ctx)
    this.gain = this.ctx.createGain()
    this.gain.gain.value = this.volume
    this.node.connect(this.gain).connect(this.ctx.destination)
    this.latency = await this.node.latency()
    this.lookahead = Math.max(0.05, this.latency + 0.02)
    // Bộ đếm riêng (không phụ thuộc requestAnimationFrame) để vẫn chạy khi tab ở nền.
    this.timer = window.setInterval(() => this.tick(), 5)
  }

  /** Giải mã file và nạp vào node. Trả về AudioBuffer để tính sóng âm. */
  async load(data: ArrayBuffer): Promise<AudioBuffer> {
    await this.init()
    const ctx = this.ctx!
    const node = this.node!
    this.stopInternal()
    const buffer = await ctx.decodeAudioData(data)
    await node.dropBuffers()
    const channels: Float32Array[] = []
    for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c))
    await node.addBuffers(channels)
    this.duration = buffer.duration
    this.pausedAt = 0
    this.loop = null
    return buffer
  }

  dispose() {
    clearInterval(this.timer)
    void this.ctx?.close()
  }

  // ---------- Thời gian ----------

  get time(): number {
    if (!this.playing || !this.ctx) return this.pausedAt
    return this.positionAt(this.ctx.currentTime)
  }

  private positionAt(t: number): number {
    const a = this.anchor
    if (t >= this.gapStopAt && this.loop) return this.loop.end
    if (t <= a.out) return a.input
    let pos = a.input + (t - a.out) * this.rate
    if (this.loop && a.input < this.loop.end) {
      const { start, end } = this.loop
      const len = end - start
      if (a.native && pos >= end && len > 0) pos = start + ((pos - start) % len)
      else if (!a.native) pos = Math.min(pos, end)
    }
    return Math.min(pos, this.duration)
  }

  private cycleAt(t: number): number {
    const a = this.anchor
    if (!a.native || !this.loop || t <= a.out) return 0
    const len = this.loop.end - this.loop.start
    if (len <= 0) return 0
    const pos = a.input + (t - a.out) * this.rate
    return pos < this.loop.end ? 0 : Math.floor((pos - this.loop.start) / len)
  }

  /** Xử lý sự kiện đến hạn. Gọi thường xuyên (setInterval + requestAnimationFrame). */
  tick() {
    if (!this.playing || !this.ctx || !this.node) return
    const now = this.ctx.currentTime

    if (this.anchor.native) {
      const c = this.cycleAt(now)
      if (c > this.lastCycle) {
        this.lastCycle = c
        this.onLoopWrap?.()
      }
    }

    while (this.pending.length && this.pending[0].fireAt <= now) {
      const ev = this.pending.shift()!
      if (ev.kind === 'stop') {
        this.node.schedule({ active: false, outputTime: ev.at })
      } else if (ev.kind === 'restart' && this.loop) {
        this.node.schedule(this.segment(this.loop.start, ev.at, false))
        this.anchor = { out: ev.at, input: this.loop.start, native: false }
        this.gapStopAt = Infinity
        this.queueGapCycle()
        this.onLoopWrap?.()
      } else if (ev.kind === 'end') {
        this.node.schedule({ active: false })
        this.playing = false
        this.pausedAt = this.duration
        this.pending = []
        this.onEnded?.()
        return
      }
    }
  }

  private get inGap() {
    return !!this.ctx && this.ctx.currentTime >= this.gapStopAt
  }

  // ---------- Điều khiển ----------

  async play() {
    await this.init()
    const ctx = this.ctx!
    if (ctx.state !== 'running') await ctx.resume()
    if (this.playing) return
    let from = this.pausedAt
    if (from >= this.duration - 0.01) from = this.loop ? this.loop.start : 0
    if (this.loop && from >= this.loop.end - 0.005 && from <= this.loop.end + 0.05) from = this.loop.start
    this.playing = true
    this.startFrom(from, ctx.currentTime + this.lookahead)
  }

  pause() {
    if (!this.playing || !this.ctx) return
    const pos = this.positionAt(this.ctx.currentTime)
    this.pausedAt = this.inGap && this.loop ? this.loop.start : pos
    this.stopInternal()
  }

  seek(t: number) {
    t = clamp(t, 0, this.duration)
    if (!this.playing || !this.ctx) {
      this.pausedAt = t
      return
    }
    this.startFrom(t, this.ctx.currentTime + this.lookahead)
  }

  setRate(rate: number) {
    if (rate === this.rate) return
    this.reanchor(() => (this.rate = rate))
  }

  setSemitones(st: number) {
    if (st === this.semitones) return
    this.reanchor(() => (this.semitones = st))
  }

  setVolume(v: number) {
    this.volume = v
    if (!this.gain || !this.ctx) return
    const g = this.gain.gain
    const now = this.ctx.currentTime
    g.cancelScheduledValues(now)
    g.setTargetAtTime(this.inGap ? 0 : v, now, 0.02)
    if (this.playing && this.gapStopAt !== Infinity) this.scheduleGapGain()
  }

  /** Đặt đoạn lặp (null = tắt). Nếu vị trí hiện tại nằm ngoài đoạn thì nhảy về A. */
  setLoop(loop: LoopRange | null, gapMs = this.gapMs) {
    const valid = loop && loop.end - loop.start > 0.01 ? { ...loop } : null
    if (valid?.start === this.loop?.start && valid?.end === this.loop?.end && gapMs === this.gapMs) return
    const pos = this.inGap && this.loop ? this.loop.start : this.time
    this.loop = valid
    this.gapMs = gapMs
    if (!this.playing || !this.ctx) {
      if (valid && (this.pausedAt < valid.start || this.pausedAt > valid.end)) this.pausedAt = valid.start
      return
    }
    const target = valid && (pos < valid.start || pos >= valid.end) ? valid.start : pos
    this.startFrom(target, this.ctx.currentTime + this.lookahead)
  }

  // ---------- Nội bộ ----------

  private reanchor(mutate: () => void) {
    if (!this.playing || !this.ctx) {
      mutate()
      return
    }
    const out = this.ctx.currentTime + this.lookahead
    const pos = this.inGap && this.loop ? this.loop.start : this.positionAt(out)
    mutate()
    this.startFrom(pos, out)
  }

  private segment(input: number, at: number, native: boolean): StretchSchedule {
    const loop = this.loop
    return {
      active: true,
      outputTime: at,
      input,
      rate: this.rate,
      semitones: this.semitones,
      loopStart: native && loop ? loop.start : 0,
      loopEnd: native && loop ? loop.end : 0,
    }
  }

  private startFrom(input: number, out: number) {
    const loop = this.loop
    const inLoop = !!loop && input < loop.end
    const native = inLoop && this.gapMs <= 0
    this.pending = []
    this.gapStopAt = Infinity
    this.resetGain()
    this.anchor = { out, input, native }
    this.lastCycle = 0
    this.node!.schedule(this.segment(input, out, native))
    if (inLoop && !native) {
      this.queueGapCycle()
    } else if (!inLoop) {
      const endAt = out + (this.duration - input) / this.rate
      this.pending.push({ kind: 'end', at: endAt, fireAt: endAt })
    }
  }

  /** Chế độ có khoảng nghỉ: dừng ở B, nghỉ gapMs, rồi phát lại từ A. */
  private queueGapCycle() {
    const loop = this.loop!
    const a = this.anchor
    const stopAt = a.out + Math.max(0, loop.end - a.input) / this.rate
    const restartAt = stopAt + this.gapMs / 1000
    // Dừng: gửi sớm bằng độ trễ đầu ra để phần âm thanh đang nằm trong bộ đệm phát hết đúng ở B.
    this.gapStopAt = stopAt
    this.pending = [
      { kind: 'stop', at: stopAt, fireAt: stopAt - this.lookahead },
      { kind: 'restart', at: restartAt, fireAt: restartAt - this.lookahead },
    ]
    this.scheduleGapGain()
  }

  /**
   * Bộ co giãn vẫn nhả "đuôi" âm thanh sau khi dừng, nên tắt tiếng hẳn trong khoảng nghỉ:
   * giảm âm lượng về 0 ngay trước B, bật lại đúng lúc phát lại từ A.
   */
  private scheduleGapGain() {
    const g = this.gain!.gain
    const stopAt = this.gapStopAt
    const restartAt = stopAt + this.gapMs / 1000
    const now = this.ctx!.currentTime
    const fade = 0.012
    if (stopAt - fade > now) {
      g.setValueAtTime(this.volume, stopAt - fade)
      g.linearRampToValueAtTime(0, stopAt)
    } else {
      g.setValueAtTime(0, now)
    }
    g.setValueAtTime(0, restartAt)
    g.linearRampToValueAtTime(this.volume, restartAt + fade)
  }

  private resetGain() {
    if (!this.gain || !this.ctx) return
    const g = this.gain.gain
    const now = this.ctx.currentTime
    g.cancelScheduledValues(now)
    g.setValueAtTime(this.volume, now)
  }

  private stopInternal() {
    this.playing = false
    this.pending = []
    this.gapStopAt = Infinity
    this.node?.schedule({ active: false })
    this.resetGain()
  }
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}
