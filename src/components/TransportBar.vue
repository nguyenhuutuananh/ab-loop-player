<script setup lang="ts">
import { computed } from 'vue'
import { Play, Pause, Repeat, Rewind, FastForward, ArrowLeftToLine, BookmarkPlus, X } from '@lucide/vue'
import {
  state, activeLoop, togglePlay, seekBy, seekToStart, setA, setB, nudge, setSelection,
  saveSelectionAsLoop, clearSelection,
} from '../store'
import { formatTime, formatDuration } from '../lib/time'
import TimeField from './TimeField.vue'
import { t } from '../i18n'

const sel = computed(() => state.selection)
const color = computed(() => activeLoop.value?.color)
const length = computed(() => (sel.value ? sel.value.end - sel.value.start : 0))

function setEdge(edge: 'start' | 'end', t: number) {
  if (!sel.value) {
    edge === 'start' ? setA(t) : setB(t)
    return
  }
  setSelection({ ...sel.value, [edge]: t })
}
</script>

<template>
  <section class="card p-3 sm:p-4">
    <!-- Hàng 1: điều khiển phát -->
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div class="flex items-center gap-1">
        <button class="icon-btn h-10! w-10!" :title="t('transport.toStart')" @click="seekToStart">
          <ArrowLeftToLine :size="18" />
        </button>
        <button class="icon-btn h-10! w-10!" :title="t('transport.back')" @click="seekBy(-2)"><Rewind :size="18" /></button>
        <button
          class="mx-1 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-fg shadow-md transition hover:brightness-110 active:scale-95"
          :title="state.playing ? t('transport.pause') : t('transport.play')"
          @click="togglePlay"
        >
          <Pause v-if="state.playing" :size="22" fill="currentColor" />
          <Play v-else :size="22" fill="currentColor" class="translate-x-px" />
        </button>
        <button class="icon-btn h-10! w-10!" :title="t('transport.forward')" @click="seekBy(2)"><FastForward :size="18" /></button>
      </div>

      <div class="font-mono tabular">
        <span class="text-2xl font-medium text-fg">{{ formatTime(state.time) }}</span>
        <span class="text-sm text-muted"> / {{ formatTime(state.duration, 1) }}</span>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <span
          v-if="state.loopOn && sel"
          class="rounded-lg bg-panel-2 px-2 py-1 text-xs text-muted tabular"
          :title="t('transport.loopCount')"
        >{{ t('transport.round', { n: state.loopCount + 1 }) }}</span>
        <button
          class="btn"
          :class="state.loopOn && 'border-accent! bg-accent-soft! text-accent!'"
          :title="t('transport.loopToggle')"
          @click="state.loopOn = !state.loopOn"
        >
          <Repeat :size="16" />
          {{ state.loopOn ? t('transport.loopOn') : t('transport.loopOff') }}
        </button>
      </div>
    </div>

    <!-- Hàng 2: A-B -->
    <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
      <TimeField
        label="A" :value="sel?.start ?? null" :color="color"
        @set="setEdge('start', $event)" @nudge="nudge('start', $event)" @capture="setA()"
      />
      <TimeField
        label="B" :value="sel?.end ?? null" :color="color"
        @set="setEdge('end', $event)" @nudge="nudge('end', $event)" @capture="setB()"
      />
      <div class="text-sm text-muted">
        {{ t('transport.length') }} <span class="font-mono text-fg tabular">{{ sel ? formatDuration(length) : '—' }}</span>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <template v-if="activeLoop">
          <span class="flex items-center gap-1.5 text-sm text-muted">
            <span class="h-2.5 w-2.5 rounded-full" :style="{ background: activeLoop.color }" />
            {{ t('transport.editing') }} <b class="max-w-40 truncate text-fg">{{ activeLoop.name }}</b>
          </span>
        </template>
        <button v-else class="btn btn-primary" :disabled="!sel" :title="t('transport.saveTitle')" @click="saveSelectionAsLoop()">
          <BookmarkPlus :size="16" /> {{ t('transport.save') }}
        </button>
        <button class="icon-btn" :disabled="!sel" :title="t('transport.clear')" @click="clearSelection"><X :size="16" /></button>
      </div>
    </div>
  </section>
</template>
