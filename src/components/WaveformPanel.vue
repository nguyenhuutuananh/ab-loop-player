<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ZoomIn, ZoomOut, Maximize2, LocateFixed } from '@lucide/vue'
import {
  state, peaks, seek, setSelection, selectLoop, setZoom, MIN_ZOOM, MAX_ZOOM, clamp,
  updateMarker, MARKER_COLOR,
} from '../store'
import { formatTime } from '../lib/time'
import type { Loop } from '../types'
import { t } from '../i18n'

const RULER = 22
const H = 200
const OVERVIEW_H = 44

const scroller = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const overview = ref<HTMLCanvasElement>()
const viewW = ref(800)
const scrollLeft = ref(0)
const hoverX = ref<number | null>(null)

// ---------- Kích thước & zoom ----------
const fitPps = computed(() => (state.duration > 0 ? viewW.value / state.duration : 100))
const pps = computed(() => (state.zoom > 0 ? Math.max(state.zoom, fitPps.value) : fitPps.value))
const totalWidth = computed(() => Math.max(viewW.value, Math.ceil(state.duration * pps.value)))
const zoomFactor = computed(() => pps.value / fitPps.value)

let ro: ResizeObserver | undefined
onMounted(() => {
  ro = new ResizeObserver(() => {
    if (scroller.value) viewW.value = scroller.value.clientWidth
  })
  ro.observe(scroller.value!)
  viewW.value = scroller.value!.clientWidth
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
})

function zoomAt(newPps: number, anchorX: number) {
  const el = scroller.value!
  const t = (el.scrollLeft + anchorX) / pps.value
  const next = clamp(newPps, Math.max(MIN_ZOOM, fitPps.value), MAX_ZOOM)
  setZoom(next <= fitPps.value * 1.001 ? 0 : next)
  requestAnimationFrame(() => {
    el.scrollLeft = t * pps.value - anchorX
    scrollLeft.value = el.scrollLeft
  })
}
function zoomBy(f: number) {
  const anchor = playheadX.value - scrollLeft.value
  const inView = anchor >= 0 && anchor <= viewW.value
  zoomAt(pps.value * f, inView ? anchor : viewW.value / 2)
}
function zoomFit() {
  setZoom(0)
}
function zoomToSelection() {
  const s = state.selection
  if (!s) return
  const len = Math.max(0.2, s.end - s.start)
  const target = (viewW.value * 0.8) / len
  setZoom(target)
  requestAnimationFrame(() => {
    scroller.value!.scrollLeft = s.start * pps.value - viewW.value * 0.1
  })
}
defineExpose({ zoomBy, zoomFit, zoomToSelection })

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault()
    const rect = scroller.value!.getBoundingClientRect()
    zoomAt(pps.value * Math.exp(-e.deltaY * 0.01), e.clientX - rect.left)
  } else if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && zoomFactor.value > 1.01 && e.shiftKey) {
    e.preventDefault()
    scroller.value!.scrollLeft += e.deltaY
  }
}

function onScroll() {
  scrollLeft.value = scroller.value!.scrollLeft
}

// ---------- Tự cuộn theo playhead ----------
const playheadX = computed(() => state.time * pps.value)
watch(playheadX, (x) => {
  if (!state.follow || !state.playing || !scroller.value) return
  const el = scroller.value
  if (x < el.scrollLeft || x > el.scrollLeft + viewW.value * 0.92) {
    el.scrollLeft = x - viewW.value * 0.08
  }
})

// ---------- Mipmap của peaks (để vẽ nhanh khi thu nhỏ) ----------
const levels = computed(() => {
  const p = peaks.value
  if (!p) return []
  const out = [{ data: p.data, perSecond: p.perSecond }]
  let cur = p.data
  let ps = p.perSecond
  while (cur.length / 2 > 2000) {
    const n = Math.ceil(cur.length / 4)
    const next = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const a = i * 4
      const b = Math.min(cur.length, a + 4)
      let lo = cur[a]
      let hi = cur[a + 1]
      for (let j = a + 2; j < b; j += 2) {
        if (cur[j] < lo) lo = cur[j]
        if (cur[j + 1] > hi) hi = cur[j + 1]
      }
      next[i * 2] = lo
      next[i * 2 + 1] = hi
    }
    cur = next
    ps /= 2
    out.push({ data: cur, perSecond: ps })
  }
  return out
})

function pickLevel(pxPerSec: number) {
  const ls = levels.value
  let best = ls[0]
  for (const l of ls) if (l.perSecond >= pxPerSec) best = l
  return best
}

// ---------- Vẽ ----------
let raf = 0
let lastSig = ''
function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
let colors = { wave: '#aaa', played: '#66f', ruler: '#888', border: '#ddd', text: '#333' }
function refreshColors() {
  colors = {
    wave: cssVar('--wave'),
    played: cssVar('--wave-played'),
    ruler: cssVar('--ruler'),
    border: cssVar('--border'),
    text: cssVar('--muted'),
  }
}
const themeKey = ref(0)
let mo: MutationObserver | undefined
onMounted(() => {
  refreshColors()
  mo = new MutationObserver(() => {
    refreshColors()
    themeKey.value++
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
})
onBeforeUnmount(() => mo?.disconnect())

function loop() {
  raf = requestAnimationFrame(loop)
  const sig = [
    state.time.toFixed(3), scrollLeft.value, viewW.value, pps.value, peaks.value ? peaks.value.data.length : 0,
    themeKey.value, state.duration,
    state.loops.map((l) => `${l.start},${l.end},${l.color}`).join(';'),
    state.markers.map((m) => m.time).join(';'),
  ].join('|')
  if (sig === lastSig) return
  lastSig = sig
  drawMain()
  drawOverview()
}

function setupCanvas(c: HTMLCanvasElement, w: number, h: number) {
  const dpr = window.devicePixelRatio || 1
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
  }
  const g = c.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  return g
}

function niceStep(minPx: number) {
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800]
  return steps.find((s) => s * pps.value >= minPx) ?? 3600
}

function drawWave(
  g: CanvasRenderingContext2D, w: number, top: number, h: number,
  pxPerSec: number, offsetPx: number, playedT: number,
) {
  const lvl = pickLevel(pxPerSec)
  if (!lvl) return
  const { data, perSecond } = lvl
  const n = data.length / 2
  const mid = top + h / 2
  const amp = h / 2 - 2
  const barW = 1
  for (let x = 0; x < w; x++) {
    const t0 = (offsetPx + x) / pxPerSec
    const t1 = (offsetPx + x + 1) / pxPerSec
    let i0 = Math.floor(t0 * perSecond)
    let i1 = Math.max(i0 + 1, Math.floor(t1 * perSecond))
    if (i0 >= n) break
    i1 = Math.min(i1, n)
    let lo = 0
    let hi = 0
    for (let i = i0; i < i1; i++) {
      if (data[i * 2] < lo) lo = data[i * 2]
      if (data[i * 2 + 1] > hi) hi = data[i * 2 + 1]
    }
    const y0 = mid - hi * amp
    const y1 = mid - lo * amp
    g.fillStyle = t0 < playedT ? colors.played : colors.wave
    g.fillRect(x, y0, barW, Math.max(1, y1 - y0))
  }
}

function drawMain() {
  const c = canvas.value
  if (!c) return
  const w = viewW.value
  const g = setupCanvas(c, w, H)
  const off = scrollLeft.value

  // Thước thời gian
  const step = niceStep(80)
  const minor = step / 5
  g.fillStyle = colors.ruler
  g.font = '10px "JetBrains Mono", ui-monospace, monospace'
  g.textBaseline = 'top'
  const tStart = Math.floor(off / pps.value / minor) * minor
  const tEnd = (off + w) / pps.value
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0
  for (let t = tStart; t <= tEnd + minor; t += minor) {
    const x = Math.round(t * pps.value - off) + 0.5
    const isMajor = Math.abs(t / step - Math.round(t / step)) < 1e-6
    g.globalAlpha = isMajor ? 0.9 : 0.4
    g.fillRect(x, isMajor ? RULER - 8 : RULER - 4, 1, isMajor ? 8 : 4)
    if (isMajor) g.fillText(formatTime(Math.max(0, t), decimals), x + 3, 3)
  }
  g.globalAlpha = 1
  g.fillStyle = colors.border
  g.fillRect(0, RULER - 0.5, w, 1)

  // Sóng âm
  drawWave(g, w, RULER + 6, H - RULER - 12, pps.value, off, state.time)
}

function drawOverview() {
  const c = overview.value
  if (!c) return
  const w = viewW.value
  const g = setupCanvas(c, w, OVERVIEW_H)
  if (!state.duration) return
  const p = w / state.duration
  for (const l of state.loops) {
    g.fillStyle = l.color + '40'
    g.fillRect(l.start * p, 0, Math.max(2, (l.end - l.start) * p), OVERVIEW_H)
  }
  drawWave(g, w, 4, OVERVIEW_H - 8, p, 0, state.time)
  g.fillStyle = MARKER_COLOR
  for (const m of state.markers) g.fillRect(Math.round(m.time * p), 0, 1.5, OVERVIEW_H)
}

// ---------- Overview: bấm/kéo để di chuyển khung nhìn ----------
const viewportBox = computed(() => {
  const ratio = viewW.value / totalWidth.value
  return { left: (scrollLeft.value / totalWidth.value) * viewW.value, width: Math.max(6, ratio * viewW.value) }
})
const showViewport = computed(() => zoomFactor.value > 1.01)

function onOverviewDown(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  const rect = el.getBoundingClientRect()
  const move = (ev: PointerEvent) => {
    const t = clamp((ev.clientX - rect.left) / rect.width, 0, 1) * state.duration
    if (showViewport.value) {
      scroller.value!.scrollLeft = t * pps.value - viewW.value / 2
    } else {
      seek(t)
    }
  }
  move(e)
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
}

// ---------- Tương tác trên sóng âm chính ----------
type Drag =
  | { kind: 'pending'; x0: number; t0: number; target: 'empty' | string }
  | { kind: 'create'; t0: number }
  | { kind: 'resize'; edge: 'start' | 'end' }
  | { kind: 'move'; offset: number; len: number }
  | { kind: 'marker'; id: string; x0: number; moved: boolean }

let drag: Drag | null = null

function timeAt(clientX: number) {
  const rect = scroller.value!.getBoundingClientRect()
  return clamp((clientX - rect.left + scroller.value!.scrollLeft) / pps.value, 0, state.duration)
}

function activate(id: string) {
  if (id === 'draft' || state.activeId === id) return
  const l = state.loops.find((x) => x.id === id)
  if (!l) return
  state.activeId = id
  state.selection = { start: l.start, end: l.end }
  state.loopCount = 0
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 || !state.duration) return
  const target = e.target as HTMLElement
  const marker = target.closest<HTMLElement>('[data-marker]')
  const handle = target.closest<HTMLElement>('[data-handle]')
  const region = target.closest<HTMLElement>('[data-region]')
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  const t = timeAt(e.clientX)
  if (marker) {
    drag = { kind: 'marker', id: marker.dataset.marker!, x0: e.clientX, moved: false }
  } else if (handle) {
    activate(handle.dataset.region!)
    drag = { kind: 'resize', edge: handle.dataset.handle as 'start' | 'end' }
  } else {
    drag = { kind: 'pending', x0: e.clientX, t0: t, target: region?.dataset.region ?? 'empty' }
  }
  e.preventDefault()
}

function onPointerMove(e: PointerEvent) {
  const rect = scroller.value!.getBoundingClientRect()
  hoverX.value = e.clientX - rect.left
  if (!drag) return
  const t = timeAt(e.clientX)
  if (drag.kind === 'marker') {
    if (!drag.moved && Math.abs(e.clientX - drag.x0) < 4) return
    drag.moved = true
    updateMarker(drag.id, { time: t })
    return
  }
  if (drag.kind === 'pending') {
    if (Math.abs(e.clientX - drag.x0) < 4) return
    if (drag.target === 'empty') {
      drag = { kind: 'create', t0: drag.t0 }
    } else {
      activate(drag.target)
      const s = state.selection!
      drag = { kind: 'move', offset: drag.t0 - s.start, len: s.end - s.start }
    }
  }
  if (drag.kind === 'create') {
    setSelection({ start: drag.t0, end: t }, false)
  } else if (drag.kind === 'resize' && state.selection) {
    const s = { ...state.selection }
    s[drag.edge] = t
    if (s.end - s.start < 0.02) return
    setSelection(s)
  } else if (drag.kind === 'move') {
    const start = clamp(t - drag.offset, 0, state.duration - drag.len)
    setSelection({ start, end: start + drag.len })
  }
}

function onPointerUp(e: PointerEvent) {
  if (drag?.kind === 'marker') {
    const { id, moved } = drag
    if (!moved) {
      const m = state.markers.find((x) => x.id === id)
      if (m) seek(m.time)
    }
  } else if (drag?.kind === 'pending') {
    const t = timeAt(e.clientX)
    if (drag.target !== 'empty' && drag.target !== 'draft' && drag.target !== state.activeId) {
      selectLoop(drag.target)
    } else {
      seek(t)
    }
  } else if (drag?.kind === 'create' && state.selection && state.selection.end - state.selection.start < 0.02) {
    state.selection = null
  }
  drag = null
}

function onLeave() {
  hoverX.value = null
}

// ---------- Hiển thị vùng ----------
interface RegionView {
  id: string
  name: string
  color: string
  left: number
  width: number
  active: boolean
  draft: boolean
}
const regions = computed<RegionView[]>(() => {
  const list: RegionView[] = state.loops.map((l: Loop) => ({
    id: l.id,
    name: l.name,
    color: l.color,
    left: l.start * pps.value,
    width: Math.max(2, (l.end - l.start) * pps.value),
    active: l.id === state.activeId,
    draft: false,
  }))
  if (state.selection && !state.activeId) {
    list.push({
      id: 'draft',
      name: t('wave.draft'),
      color: '#94a3b8',
      left: state.selection.start * pps.value,
      width: Math.max(2, (state.selection.end - state.selection.start) * pps.value),
      active: true,
      draft: true,
    })
  }
  // vùng đang chọn vẽ sau cùng để nằm trên
  return list.sort((a, b) => Number(a.active) - Number(b.active))
})

const hoverTime = computed(() =>
  hoverX.value == null ? null : clamp((hoverX.value + scrollLeft.value) / pps.value, 0, state.duration),
)
const zoomLabel = computed(() => (zoomFactor.value < 1.01 ? t('wave.fitLabel') : `${zoomFactor.value.toFixed(zoomFactor.value < 10 ? 1 : 0)}×`))
</script>

<template>
  <section class="rounded-2xl border border-line bg-panel shadow-sm">
    <!-- Thanh công cụ -->
    <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-sm">
      <span class="font-medium text-fg">{{ t('wave.title') }}</span>
      <span class="hidden text-xs text-muted sm:inline">{{ t('wave.hint') }}</span>
      <div class="ml-auto flex items-center gap-1">
        <button class="icon-btn" :title="t('wave.zoomOut')" @click="zoomBy(1 / 1.5)"><ZoomOut :size="16" /></button>
        <span class="w-16 text-center text-xs tabular text-muted">{{ zoomLabel }}</span>
        <button class="icon-btn" :title="t('wave.zoomIn')" @click="zoomBy(1.5)"><ZoomIn :size="16" /></button>
        <button class="icon-btn" :title="t('wave.fit')" @click="zoomFit"><Maximize2 :size="16" /></button>
        <button class="icon-btn" :disabled="!state.selection" :title="t('wave.zoomSel')" @click="zoomToSelection">
          <span class="text-[11px] font-semibold">A–B</span>
        </button>
        <button
          class="icon-btn"
          :class="state.follow && 'bg-accent-soft! text-accent!'"
          :title="t('wave.follow')"
          @click="state.follow = !state.follow"
        >
          <LocateFixed :size="16" />
        </button>
      </div>
    </div>

    <!-- Overview / minimap -->
    <div class="px-3 pt-3">
      <div
        class="relative cursor-pointer overflow-hidden rounded-lg bg-panel-2"
        :style="{ height: OVERVIEW_H + 'px' }"
        @pointerdown="onOverviewDown"
      >
        <canvas ref="overview" class="block" :style="{ width: '100%', height: OVERVIEW_H + 'px' }" />
        <div
          v-if="showViewport"
          class="pointer-events-none absolute inset-y-0 rounded-md border-2 border-accent bg-accent-soft"
          :style="{ left: viewportBox.left + 'px', width: viewportBox.width + 'px' }"
        />
        <div
          class="pointer-events-none absolute inset-y-0 w-px bg-fg/70"
          :style="{ left: (state.time / (state.duration || 1)) * 100 + '%' }"
        />
      </div>
    </div>

    <!-- Sóng âm chính -->
    <div class="p-3">
      <div
        ref="scroller"
        class="thin-scroll relative overflow-x-auto overflow-y-hidden rounded-lg bg-panel-2"
        @scroll="onScroll"
        @wheel="onWheel"
      >
        <div
          class="relative cursor-crosshair touch-none select-none"
          :style="{ width: totalWidth + 'px', height: H + 'px' }"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @pointerleave="onLeave"
        >
          <canvas ref="canvas" class="sticky left-0 top-0 block" :style="{ width: viewW + 'px', height: H + 'px' }" />

          <!-- Các vùng lặp -->
          <div
            v-for="r in regions"
            :key="r.id"
            :data-region="r.id"
            class="group absolute bottom-0 cursor-grab active:cursor-grabbing"
            :class="r.draft ? 'border-x-2 border-dashed' : 'border-x-2'"
            :style="{
              top: RULER + 'px',
              left: r.left + 'px',
              width: r.width + 'px',
              background: r.color + (r.active ? '33' : '1a'),
              borderColor: r.active ? r.color : r.color + '66',
              zIndex: r.active ? 3 : 2,
            }"
          >
            <div
              class="pointer-events-none absolute left-1 top-1 max-w-[calc(100%-8px)] truncate rounded px-1.5 py-0.5 text-[11px] font-semibold leading-tight"
              :style="{ background: r.color, color: '#fff', opacity: r.active ? 1 : 0.75 }"
            >
              {{ r.name }}
            </div>
            <template v-if="r.active">
              <div
                :data-region="r.id"
                data-handle="start"
                class="absolute -left-[7px] top-0 bottom-0 w-3 cursor-ew-resize"
              >
                <div class="absolute bottom-1 left-0.5 flex h-5 w-4 items-center justify-center rounded text-[10px] font-bold text-white shadow" :style="{ background: r.color }">A</div>
              </div>
              <div
                :data-region="r.id"
                data-handle="end"
                class="absolute -right-[7px] top-0 bottom-0 w-3 cursor-ew-resize"
              >
                <div class="absolute bottom-1 -left-1.5 flex h-5 w-4 items-center justify-center rounded text-[10px] font-bold text-white shadow" :style="{ background: r.color }">B</div>
              </div>
            </template>
          </div>

          <!-- Mốc thời gian -->
          <div
            v-for="m in state.markers"
            :key="m.id"
            class="pointer-events-none absolute top-0 bottom-0 z-[5] w-px"
            :style="{ left: m.time * pps + 'px', background: MARKER_COLOR }"
          >
            <div
              :data-marker="m.id"
              class="pointer-events-auto absolute left-0 top-0 max-w-40 cursor-pointer truncate rounded-r rounded-bl-none px-1.5 text-[10px] font-semibold leading-[18px] text-white shadow-sm active:cursor-grabbing"
              :style="{ background: MARKER_COLOR }"
              :title="`${m.name} · ${formatTime(m.time, 2)}`"
            >
              {{ m.name }}
            </div>
          </div>

          <!-- Playhead -->
          <div
            class="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-fg"
            :style="{ left: playheadX - 1 + 'px' }"
          >
            <div class="absolute -left-[5px] top-0 h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-fg" />
          </div>

          <!-- Vị trí con trỏ -->
          <div
            v-if="hoverTime != null"
            class="pointer-events-none absolute top-0 bottom-0 z-[9] w-px bg-fg/30"
            :style="{ left: hoverTime * pps + 'px' }"
          >
            <div class="absolute left-1 top-[3px] whitespace-nowrap rounded bg-fg px-1 text-[10px] font-mono text-bg">
              {{ formatTime(hoverTime, 2) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
