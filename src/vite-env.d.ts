/// <reference types="vite/client" />

/** Phiên bản lấy từ package.json lúc build */
declare const __APP_VERSION__: string

declare module 'signalsmith-stretch' {
  export interface StretchSchedule {
    /** thời điểm (AudioContext, theo thời gian nghe thấy) áp dụng thay đổi. Lưu ý: README ghi `output` nhưng code đọc `outputTime` */
    outputTime?: number
    active?: boolean
    input?: number
    rate?: number
    semitones?: number
    tonalityHz?: number
    formantSemitones?: number
    formantCompensation?: boolean
    formantBaseHz?: number
    loopStart?: number
    loopEnd?: number
  }
  export interface StretchNode extends AudioWorkletNode {
    inputTime: number
    schedule(obj: StretchSchedule, adjustPrevious?: boolean): Promise<unknown>
    start(when?: number, offset?: number, duration?: number, rate?: number, semitones?: number): Promise<unknown>
    stop(when?: number): Promise<unknown>
    addBuffers(buffers: Float32Array[], transfer?: Transferable[]): Promise<number>
    dropBuffers(toSeconds?: number): Promise<{ start: number; end: number }>
    latency(): Promise<number>
    configure(cfg: { blockMs?: number | null; intervalMs?: number; splitComputation?: boolean; preset?: 'default' | 'cheaper' }): Promise<unknown>
    setUpdateInterval(seconds: number, callback?: (t: number) => void): Promise<unknown>
  }
  const SignalsmithStretch: (ctx: BaseAudioContext, options?: AudioWorkletNodeOptions) => Promise<StretchNode>
  export default SignalsmithStretch
}
