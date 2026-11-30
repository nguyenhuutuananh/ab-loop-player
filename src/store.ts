import { reactive, shallowRef, watch, computed } from 'vue'
import { AudioEngine } from './audio/engine'
import { computePeaks, type Peaks } from './lib/peaks'
import { fingerprint } from './lib/fingerprint'
import { allTracks, deleteTrack, getAudio, getTrack, putAudio, putTrack } from './lib/db'
import type { Loop, LoopsExport, Marker, TrackRecord, TrackSettings } from './types'
import { t } from './i18n'
import { formatTime } from './lib/time'

export const MARKER_COLOR = '#0ea5e9'
export const LOOP_COLORS = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#84cc16']
export const MIN_RATE = 0.1
export const MAX_RATE = 2
export const MIN_ZOOM = 5
export const MAX_ZOOM = 2000

const engine = new AudioEngine()
if (import.meta.env.DEV) (window as unknown as { __engine: AudioEngine }).__engine = engine

const defaultSettings = (): TrackSettings => ({
  rate: 1,
  semitones: 0,
  volume: 0.9,
  gapMs: 0,
  trainer: { enabled: false, step: 0.05, every: 3, max: 1 },
})

export interface Toast {
  id: number
  text: string
  kind: 'info' | 'error' | 'success'
  /** Nút bấm kèm theo toast; toast có action sẽ không tự đóng */
  action?: { label: string; run: () => void }
}

export const peaks = shallowRef<Peaks | null>(null)

export const state = reactive({
  status: 'empty' as 'empty' | 'loading' | 'ready' | 'error',
  error: '',
  file: null as null | { name: string; size: number; type: string; fingerprint: string },
  duration: 0,
  time: 0,
  playing: false,

  settings: defaultSettings(),

  loops: [] as Loop[],
  activeId: null as string | null,
  /** Đoạn A-B đang dùng. Nếu activeId != null thì nó gắn với đoạn đã lưu đó. */
  selection: null as null | { start: number; end: number },
  loopOn: true,
  loopCount: 0,

  markers: [] as Marker[],
  /** Tab đang mở ở khung danh sách bên phải */
  sideTab: 'loops' as 'loops' | 'markers',

  /** pixel mỗi giây (0 = vừa khung) */
  zoom: 0,
  follow: true,

  recent: [] as TrackRecord[],
  saveAudio: loadPref('saveAudio', true),
  theme: loadPref<'light' | 'dark' | 'system'>('theme', 'system'),
  showHelp: false,
  toasts: [] as Toast[],
})

export const activeLoop = computed(() => state.loops.find((l) => l.id === state.activeId) ?? null)
export const sortedLoops = computed(() => [...state.loops].sort((a, b) => a.start - b.start || a.end - b.end))
export const sortedMarkers = computed(() => [...state.markers].sort((a, b) => a.time - b.time))
/** Mốc gần nhất ở trước (hoặc đúng) vị trí phát */
export const currentMarker = computed(() => {
  let cur: Marker | null = null
  for (const m of sortedMarkers.value) {
    if (m.time <= state.time + 0.005) cur = m
    else break
  }
  return cur
})

// ---------------- Toasts ----------------
let toastId = 0
export function dismissToast(id: number) {
  const i = state.toasts.findIndex((t) => t.id === id)
  if (i >= 0) state.toasts.splice(i, 1)
}

export function toast(text: string, kind: Toast['kind'] = 'info', action?: Toast['action']) {
  const id = ++toastId
  state.toasts.push({ id, text, kind, action })
  if (!action) setTimeout(() => dismissToast(id), kind === 'error' ? 6000 : 3000)
  return id
}

// ---------------- Vòng lặp khung hình ----------------
function frame() {
  engine.tick()
  state.time = engine.time
  state.playing = engine.playing
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

engine.onLoopWrap = () => {
  state.loopCount++
  const t = state.settings.trainer
  if (t.enabled && t.every > 0 && state.loopCount % t.every === 0 && state.settings.rate < t.max) {
    setRate(Math.min(t.max, state.settings.rate + t.step))
  }
}
engine.onEnded = () => saveSoon()

// ---------------- Đồng bộ store -> engine ----------------
watch(
  () => [state.selection?.start, state.selection?.end, state.loopOn, state.settings.gapMs] as const,
  () => engine.setLoop(state.loopOn && state.selection ? state.selection : null, state.settings.gapMs),
  { flush: 'sync' },
)
// Chọn một đoạn lặp (bấm, phím số, ↑↓, lưu mới…) -> mở tab Đoạn lặp
watch(() => state.activeId, (id) => {
  if (id) state.sideTab = 'loops'
})
watch(() => state.settings.rate, (r) => engine.setRate(r), { flush: 'sync' })
watch(() => state.settings.semitones, (s) => engine.setSemitones(s), { flush: 'sync' })
watch(() => state.settings.volume, (v) => engine.setVolume(v), { flush: 'sync' })

// ---------------- Mở file ----------------
export async function openFile(file: Blob, name: string, opts: { fromLibrary?: boolean } = {}) {
  if (state.file) await saveNow()
  engine.pause()
  state.status = 'loading'
  state.error = ''
  try {
    const fp = await fingerprint(file)
    const buffer = await engine.load(await file.arrayBuffer())
    peaks.value = computePeaks(buffer)
    const rec = await getTrack(fp)

    state.file = { name, size: file.size, type: file.type, fingerprint: fp }
    state.duration = buffer.duration
    state.settings = { ...defaultSettings(), ...(rec?.settings ?? {}) }
    state.settings.trainer = { ...defaultSettings().trainer, ...(rec?.settings?.trainer ?? {}) }
    state.loops = rec?.loops ?? []
    state.markers = rec?.markers ?? []
    state.sideTab = !state.loops.length && state.markers.length ? 'markers' : 'loops'
    state.activeId = null
    state.selection = null
    state.loopCount = 0
    state.zoom = 0
    engine.setRate(state.settings.rate)
    engine.setSemitones(state.settings.semitones)
    engine.setVolume(state.settings.volume)
    engine.seek(rec?.lastPosition ?? 0)
    state.time = engine.time

    let hasAudio = rec?.hasAudio ?? false
    if (!opts.fromLibrary && state.saveAudio) {
      try {
        await putAudio(fp, file)
        hasAudio = true
        // Xin trình duyệt không tự xoá thư viện audio khi thiếu dung lượng
        navigator.storage?.persist?.().catch(() => {})
      } catch {
        toast(t('toast.noSpace'), 'error')
      }
    }
    lastHasAudio = hasAudio
    state.status = 'ready'
    await saveNow()
    if (rec?.loops.length) toast(t('toast.restored', { n: rec.loops.length }), 'success')
    else if (rec?.markers?.length) toast(t('toast.restoredMarkers', { n: rec.markers.length }), 'success')
  } catch (e) {
    console.error(e)
    state.status = state.file ? 'ready' : 'error'
    state.error = t('toast.decodeError')
    toast(state.error, 'error')
  }
}

export async function openFromLibrary(fp: string) {
  const blob = await getAudio(fp)
  const rec = await getTrack(fp)
  if (!blob || !rec) {
    toast(t('toast.missingAudio'), 'error')
    return
  }
  await openFile(blob, rec.name, { fromLibrary: true })
}

export async function removeFromLibrary(fp: string) {
  await deleteTrack(fp)
  await refreshRecent()
}

export async function refreshRecent() {
  try {
    state.recent = await allTracks()
  } catch {
    state.recent = []
  }
}

// ---------------- Lưu tự động ----------------
let lastHasAudio = false
let saveTimer: number | undefined

function buildRecord(): TrackRecord | null {
  if (!state.file) return null
  return {
    fingerprint: state.file.fingerprint,
    name: state.file.name,
    size: state.file.size,
    type: state.file.type,
    duration: state.duration,
    loops: state.loops,
    markers: state.markers,
    settings: state.settings,
    lastPosition: engine.time,
    updatedAt: Date.now(),
    hasAudio: lastHasAudio,
  }
}

async function saveNow() {
  clearTimeout(saveTimer)
  const rec = buildRecord()
  if (!rec) return
  try {
    await putTrack(rec)
    await refreshRecent()
  } catch (e) {
    console.warn('save failed', e)
  }
}

function saveSoon() {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(saveNow, 500)
}

watch(() => [state.loops, state.markers, state.settings], saveSoon, { deep: true })
watch(() => state.playing, (p) => !p && saveSoon())
window.addEventListener('pagehide', () => void saveNow())

// ---------------- Điều khiển phát ----------------
export function togglePlay() {
  if (state.status !== 'ready') return
  if (engine.playing) engine.pause()
  else void engine.play()
  state.playing = engine.playing
}

export function seek(t: number) {
  engine.seek(t)
  state.time = engine.time
}

export function seekBy(dt: number) {
  seek(engine.time + dt)
}

export function setRate(r: number) {
  state.settings.rate = Math.round(clamp(r, MIN_RATE, MAX_RATE) * 100) / 100
}

/** Về điểm A (hoặc đầu bài). */
export function seekToStart() {
  seek(state.selection?.start ?? 0)
}

// ---------------- A-B / đoạn lặp ----------------
export function setSelection(s: { start: number; end: number } | null, keepActive = true) {
  if (s) {
    let { start, end } = s
    if (start > end) [start, end] = [end, start]
    start = clamp(start, 0, state.duration)
    end = clamp(end, 0, state.duration)
    s = { start: round3(start), end: round3(end) }
  }
  state.selection = s
  if (!keepActive) state.activeId = null
  const loop = activeLoop.value
  if (loop && s) {
    loop.start = s.start
    loop.end = s.end
  }
}

export function setA(t = engine.time) {
  const end = state.selection && state.selection.end > t ? state.selection.end : state.duration
  setSelection({ start: t, end })
}

export function setB(t = engine.time) {
  const start = state.selection && state.selection.start < t ? state.selection.start : 0
  setSelection({ start, end: t })
}

export function nudge(which: 'start' | 'end', dt: number) {
  if (!state.selection) return
  const s = { ...state.selection }
  s[which] = clamp(s[which] + dt, 0, state.duration)
  if (s.end - s.start < 0.01) return
  setSelection(s)
}

export function clearSelection() {
  state.activeId = null
  state.selection = null
  state.loopCount = 0
}

function nextColor() {
  const used = new Map<string, number>()
  for (const l of state.loops) used.set(l.color, (used.get(l.color) ?? 0) + 1)
  return [...LOOP_COLORS].sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))[0]
}

function nextName() {
  let n = state.loops.length + 1
  while (state.loops.some((l) => l.name === t('loop.defaultName', { n }))) n++
  return t('loop.defaultName', { n })
}

/** Lưu A-B hiện tại thành đoạn mới. */
export function saveSelectionAsLoop(): Loop | null {
  const s = state.selection
  if (!s || s.end - s.start < 0.05) {
    toast(t('toast.needAB'))
    return null
  }
  const dup = state.loops.find((l) => Math.abs(l.start - s.start) < 0.001 && Math.abs(l.end - s.end) < 0.001)
  if (dup) {
    state.activeId = dup.id
    return dup
  }
  const loop: Loop = {
    id: crypto.randomUUID(),
    name: nextName(),
    start: s.start,
    end: s.end,
    color: nextColor(),
    createdAt: Date.now(),
  }
  state.loops.push(loop)
  state.activeId = loop.id
  return loop
}

export function selectLoop(id: string, opts: { play?: boolean } = {}) {
  const loop = state.loops.find((l) => l.id === id)
  if (!loop) return
  const changed = state.activeId !== id
  state.activeId = id
  state.selection = { start: loop.start, end: loop.end }
  if (changed) state.loopCount = 0
  seek(loop.start)
  if (opts.play && !engine.playing) togglePlay()
}

export function selectAdjacent(dir: 1 | -1) {
  const list = sortedLoops.value
  if (!list.length) return
  const i = list.findIndex((l) => l.id === state.activeId)
  const next = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length
  selectLoop(list[next].id)
}

export function updateLoop(id: string, patch: Partial<Loop>) {
  const loop = state.loops.find((l) => l.id === id)
  if (!loop) return
  Object.assign(loop, patch)
  if (loop.start > loop.end) [loop.start, loop.end] = [loop.end, loop.start]
  if (id === state.activeId && ('start' in patch || 'end' in patch)) {
    state.selection = { start: loop.start, end: loop.end }
  }
}

export function deleteLoop(id: string) {
  const i = state.loops.findIndex((l) => l.id === id)
  if (i < 0) return
  const [removed] = state.loops.splice(i, 1)
  if (state.activeId === id) state.activeId = null
  toast(t('toast.deleted', { name: removed.name }))
}

export function duplicateLoop(id: string) {
  const loop = state.loops.find((l) => l.id === id)
  if (!loop) return
  const copy: Loop = { ...loop, id: crypto.randomUUID(), name: t('loop.copy', { name: loop.name }), createdAt: Date.now() }
  state.loops.push(copy)
}

// ---------------- Mốc thời gian ----------------
function nextMarkerName() {
  let n = state.markers.length + 1
  while (state.markers.some((m) => m.name === t('marker.defaultName', { n }))) n++
  return t('marker.defaultName', { n })
}

/** Thêm mốc tại vị trí phát hiện tại (hoặc thời điểm cho trước). */
export function addMarker(time = engine.time): Marker | null {
  if (state.status !== 'ready') return null
  state.sideTab = 'markers'
  const tm = round3(clamp(time, 0, state.duration))
  const dup = state.markers.find((m) => Math.abs(m.time - tm) < 0.05)
  if (dup) {
    toast(t('toast.markerExists', { name: dup.name }))
    return dup
  }
  const m: Marker = { id: crypto.randomUUID(), name: nextMarkerName(), time: tm, createdAt: Date.now() }
  state.markers.push(m)
  toast(t('toast.markerAdded', { name: m.name, time: formatTime(tm, 1) }), 'success')
  return m
}

export function updateMarker(id: string, patch: Partial<Pick<Marker, 'name' | 'time'>>) {
  const m = state.markers.find((x) => x.id === id)
  if (!m) return
  if (patch.name !== undefined) m.name = patch.name
  if (patch.time !== undefined) m.time = round3(clamp(patch.time, 0, state.duration))
}

export function deleteMarker(id: string) {
  const i = state.markers.findIndex((m) => m.id === id)
  if (i < 0) return
  const [removed] = state.markers.splice(i, 1)
  toast(t('toast.deleted', { name: removed.name }))
}

export function jumpToMarker(id: string, opts: { play?: boolean } = {}) {
  const m = state.markers.find((x) => x.id === id)
  if (!m) return
  seek(m.time)
  if (opts.play && !engine.playing) togglePlay()
}

/** Nhảy tới mốc trước / sau vị trí hiện tại. */
export function jumpAdjacentMarker(dir: 1 | -1) {
  const list = sortedMarkers.value
  if (!list.length) return
  state.sideTab = 'markers'
  const now = engine.time
  // Lùi: bỏ qua mốc vừa đi qua < 0.6s để bấm liên tiếp vẫn lùi được (giống nút "bài trước")
  const m = dir > 0
    ? list.find((x) => x.time > now + 0.01)
    : [...list].reverse().find((x) => x.time < now - (engine.playing ? 0.6 : 0.01))
  if (m) seek(m.time)
}

/** Tạo A–B từ mốc này đến mốc kế tiếp (hoặc cuối bài). */
export function selectionFromMarker(id: string) {
  const list = sortedMarkers.value
  const i = list.findIndex((m) => m.id === id)
  if (i < 0) return
  const start = list[i].time
  const end = list[i + 1]?.time ?? state.duration
  if (end - start < 0.05) return
  setSelection({ start, end }, false)
  state.loopCount = 0
  seek(start)
}

// ---------------- Xuất / nhập JSON ----------------
export function exportLoops() {
  if (!state.file) return
  const data: LoopsExport = {
    format: 'ab-loop-player',
    version: 1,
    exportedAt: new Date().toISOString(),
    track: {
      name: state.file.name,
      size: state.file.size,
      duration: round3(state.duration),
      fingerprint: state.file.fingerprint,
    },
    loops: sortedLoops.value.map(({ name, start, end, color, note }) => ({ name, start, end, color, note })),
    markers: sortedMarkers.value.map(({ name, time }) => ({ name, time })),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${state.file.name.replace(/\.[^.]+$/, '')}.loops.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  toast(t('toast.exported', { n: data.loops.length + (data.markers?.length ?? 0), file: a.download }), 'success')
}

export async function importLoops(file: File) {
  if (!state.file) return
  try {
    const json = JSON.parse(await file.text())
    const list: unknown[] = Array.isArray(json) ? json : (json?.loops ?? [])
    const markerList: unknown[] = Array.isArray(json?.markers) ? json.markers : []
    if (!Array.isArray(list)) throw new Error('bad format')
    let added = 0
    for (const raw of list) {
      const r = raw as Partial<Loop>
      const start = Number(r.start)
      const end = Number(r.end)
      if (!isFinite(start) || !isFinite(end) || end <= start) continue
      if (start >= state.duration) continue
      if (state.loops.some((l) => Math.abs(l.start - start) < 0.001 && Math.abs(l.end - end) < 0.001)) continue
      state.loops.push({
        id: crypto.randomUUID(),
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : nextName(),
        start: round3(start),
        end: round3(Math.min(end, state.duration)),
        color: typeof r.color === 'string' && /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : nextColor(),
        note: typeof r.note === 'string' ? r.note : undefined,
        createdAt: Date.now(),
      })
      added++
    }
    for (const raw of markerList) {
      const r = raw as Partial<Marker>
      const time = Number(r.time)
      if (!isFinite(time) || time < 0 || time >= state.duration) continue
      if (state.markers.some((m) => Math.abs(m.time - time) < 0.05)) continue
      state.markers.push({
        id: crypto.randomUUID(),
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : nextMarkerName(),
        time: round3(time),
        createdAt: Date.now(),
      })
      added++
    }
    const fp = json?.track?.fingerprint
    if (fp && fp !== state.file.fingerprint) {
      toast(t('toast.wrongTrack', { name: json.track.name }), 'error')
    }
    toast(added ? t('toast.imported', { n: added }) : t('toast.nothingNew'), added ? 'success' : 'info')
  } catch {
    toast(t('toast.badJson'), 'error')
  }
}

// ---------------- Zoom ----------------
export function setZoom(pps: number) {
  state.zoom = clamp(pps, MIN_ZOOM, MAX_ZOOM)
}

// ---------------- Tuỳ chọn ----------------
export function setPref<K extends 'saveAudio' | 'theme'>(key: K, value: (typeof state)[K]) {
  ;(state as Record<string, unknown>)[key] = value
  try {
    localStorage.setItem(`abloop.${key}`, JSON.stringify(value))
  } catch {
    /* bỏ qua */
  }
}

function loadPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(`abloop.${key}`)
    return v == null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

function round3(v: number) {
  return Math.round(v * 1000) / 1000
}

void refreshRecent()
