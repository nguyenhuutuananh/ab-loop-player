<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Plus, Pencil, Trash, Crosshair, Repeat, ChevronUp, ChevronDown } from '@lucide/vue'
import {
  state, sortedMarkers, currentMarker, addMarker, updateMarker, deleteMarker, jumpToMarker,
  jumpAdjacentMarker, selectionFromMarker, MARKER_COLOR,
} from '../store'
import { formatTime } from '../lib/time'
import { t } from '../i18n'
import { scrollIntoList } from '../lib/dom'

const renamingId = ref<string | null>(null)
const draftName = ref('')

async function startRename(id: string) {
  const m = state.markers.find((x) => x.id === id)
  if (!m) return
  renamingId.value = id
  draftName.value = m.name
  await nextTick()
  const el = document.querySelector<HTMLInputElement>(`[data-marker-rename="${id}"]`)
  el?.focus()
  el?.select()
}

function commitRename() {
  if (renamingId.value && draftName.value.trim()) updateMarker(renamingId.value, { name: draftName.value.trim() })
  renamingId.value = null
}

// Cuộn mốc hiện tại vào khung nhìn
watch(
  () => currentMarker.value?.id,
  async (id) => {
    if (!id) return
    await nextTick()
    scrollIntoList(document.querySelector(`[data-marker-item="${id}"]`))
  },
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div class="flex items-center gap-1 border-b border-line px-3 py-1.5">
      <span class="flex items-center gap-1 text-xs text-muted"><kbd>,</kbd><kbd>.</kbd> {{ t('markers.hint') }}</span>
      <div class="ml-auto flex items-center gap-1">
        <button class="icon-btn" :disabled="!state.markers.length" :title="t('markers.prev')" @click="jumpAdjacentMarker(-1)"><ChevronUp :size="16" /></button>
        <button class="icon-btn" :disabled="!state.markers.length" :title="t('markers.next')" @click="jumpAdjacentMarker(1)"><ChevronDown :size="16" /></button>
        <button class="btn h-8! px-2.5! text-xs" :title="t('markers.add')" @click="addMarker()">
          <Plus :size="14" /> <kbd>M</kbd>
        </button>
      </div>
    </div>

    <p v-if="!state.markers.length" class="px-5 py-5 text-center text-sm text-muted">{{ t('markers.empty') }}</p>

    <ul v-else data-scroll-list class="thin-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
      <li
        v-for="m in sortedMarkers"
        :key="m.id"
        :data-marker-item="m.id"
        class="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-panel-2"
        :class="currentMarker?.id === m.id && 'bg-panel-2'"
        :title="t('markers.jump')"
        @click="jumpToMarker(m.id)"
        @dblclick.stop="startRename(m.id)"
      >
        <span
          class="h-2.5 w-2.5 shrink-0 rounded-full"
          :style="{ background: currentMarker?.id === m.id ? MARKER_COLOR : MARKER_COLOR + '66' }"
        />
        <span class="shrink-0 font-mono text-xs text-muted tabular">{{ formatTime(m.time, 1) }}</span>
        <div class="min-w-0 flex-1">
          <input
            v-if="renamingId === m.id"
            v-model="draftName"
            :data-marker-rename="m.id"
            class="h-6 w-full rounded-md border border-accent bg-panel px-1.5 text-sm text-fg outline-none"
            maxlength="80"
            @click.stop
            @keydown.enter="commitRename"
            @keydown.esc="renamingId = null"
            @blur="commitRename"
          />
          <div v-else class="truncate text-sm text-fg" :title="m.name">{{ m.name }}</div>
        </div>
        <div class="hidden shrink-0 items-center group-hover:flex">
          <button class="icon-btn h-6! min-w-6!" :title="t('markers.toNext')" @click.stop="selectionFromMarker(m.id)"><Repeat :size="13" /></button>
          <button class="icon-btn h-6! min-w-6!" :title="t('markers.setHere')" @click.stop="updateMarker(m.id, { time: state.time })"><Crosshair :size="13" /></button>
          <button class="icon-btn h-6! min-w-6!" :title="t('markers.rename')" @click.stop="startRename(m.id)"><Pencil :size="13" /></button>
          <button class="icon-btn h-6! min-w-6! hover:text-danger!" :title="t('markers.delete')" @click.stop="deleteMarker(m.id)"><Trash :size="13" /></button>
        </div>
      </li>
    </ul>
  </div>
</template>
