export interface Loop {
  id: string
  name: string
  start: number
  end: number
  color: string
  note?: string
  createdAt: number
}

/** Mốc thời gian: một điểm có tên trên bài (vd. "Câu 22 – hỏi") */
export interface Marker {
  id: string
  name: string
  time: number
  createdAt: number
}

export interface TrainerSettings {
  enabled: boolean
  /** tăng bao nhiêu mỗi lần (vd 0.05 = +5%) */
  step: number
  /** sau mỗi bao nhiêu vòng */
  every: number
  /** tốc độ tối đa */
  max: number
}

export interface TrackSettings {
  rate: number
  semitones: number
  volume: number
  gapMs: number
  trainer: TrainerSettings
}

export interface TrackRecord {
  fingerprint: string
  name: string
  size: number
  type: string
  duration: number
  loops: Loop[]
  /** Có thể thiếu ở bản ghi cũ */
  markers?: Marker[]
  settings: TrackSettings
  lastPosition: number
  updatedAt: number
  hasAudio: boolean
}

export interface LoopsExport {
  format: 'ab-loop-player'
  version: 1
  exportedAt: string
  track: { name: string; size: number; duration: number; fingerprint: string }
  loops: Array<Pick<Loop, 'name' | 'start' | 'end' | 'color' | 'note'>>
  markers?: Array<Pick<Marker, 'name' | 'time'>>
}
