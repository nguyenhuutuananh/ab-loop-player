<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Play, Pause, Pencil, Copy, Trash, Download, FileUp, ListMusic, Repeat } from '@lucide/vue'
import {
  state, sortedLoops, selectLoop, updateLoop, deleteLoop, duplicateLoop, exportLoops, importLoops,
  togglePlay, LOOP_COLORS,
} from '../store'
import { formatTime, formatDuration } from '../lib/time'
import { t } from '../i18n'

const renamingId = ref<string | null>(null)
const draftName = ref('')
const fileInput = ref<HTMLInputElement>()

// Đoạn vừa tạo: tự mở ô đổi tên
watch(
  () => state.loops.length,
  (n, old) => {
    if (n > (old ?? 0) && state.activeId && state.loops[n - 1]?.id === state.activeId) startRename(state.activeId)
  },
)

async function startRename(id: string) {
  const l = state.loops.find((x) => x.id === id)
  if (!l) return
  renamingId.value = id
  draftName.value = l.name
  await nextTick()
  const el = document.querySelector<HTMLInputElement>(`[data-rename="${id}"]`)
  el?.focus()
  el?.select()
}

function commitRename() {
  if (renamingId.value && draftName.value.trim()) updateLoop(renamingId.value, { name: draftName.value.trim() })
  renamingId.value = null
}

function playLoop(id: string) {
  if (state.activeId === id) togglePlay()
  else selectLoop(id, { play: true })
}

async function onImport(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) await importLoops(f)
  ;(e.target as HTMLInputElement).value = ''
}

// Cuộn mục đang chọn vào khung nhìn
watch(
  () => state.activeId,
  async (id) => {
    await nextTick()
    document.querySelector(`[data-loop-item="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  },
)
</script>

<template>
  <aside class="card flex min-h-0 flex-col lg:h-full">
    <header class="flex items-center gap-2 border-b border-line px-4 py-3">
      <ListMusic :size="16" class="text-accent" />
      <h2 class="font-semibold text-fg">{{ t('loops.title') }}</h2>
      <span class="rounded-md bg-panel-2 px-1.5 text-xs font-medium text-muted tabular">{{ state.loops.length }}</span>
      <div class="ml-auto flex items-center gap-1">
        <button class="icon-btn" :title="t('loops.import')" @click="fileInput?.click()"><FileUp :size="16" /></button>
        <button class="btn h-8! px-2.5! text-xs" :disabled="!state.loops.length" :title="t('loops.export')" @click="exportLoops">
          <Download :size="14" /> JSON
        </button>
        <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="onImport" />
      </div>
    </header>

    <div v-if="!state.loops.length" class="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center text-sm text-muted">
      <Repeat :size="28" class="opacity-40" />
      <p class="text-fg">{{ t('loops.empty') }}</p>
      <ol class="space-y-1.5 text-left">
        <li>1. <b class="text-fg">{{ t('loops.step1a') }}</b> {{ t('loops.step1b') }} <kbd>A</kbd> {{ t('loops.step1c') }} <kbd>B</kbd> {{ t('loops.step1d') }}</li>
        <li>2. {{ t('loops.step2a') }} <kbd>N</kbd> {{ t('loops.step2b') }} <b class="text-fg">{{ t('transport.save') }}</b> {{ t('loops.step2c') }}</li>
        <li>3. {{ t('loops.step3a') }} <kbd>1</kbd>–<kbd>9</kbd> {{ t('loops.step3b') }} <kbd>↑</kbd> <kbd>↓</kbd> {{ t('loops.step3c') }}</li>
      </ol>
    </div>

    <ul v-else class="thin-scroll flex-1 space-y-1.5 overflow-y-auto p-2">
      <li
        v-for="(l, i) in sortedLoops"
        :key="l.id"
        :data-loop-item="l.id"
        class="group relative cursor-pointer rounded-xl border p-2.5 pl-3 transition-colors"
        :class="l.id === state.activeId ? 'bg-panel-2' : 'border-transparent hover:bg-panel-2'"
        :style="l.id === state.activeId ? { borderColor: l.color } : {}"
        @click="selectLoop(l.id)"
        @dblclick.stop="startRename(l.id)"
      >
        <span class="absolute inset-y-2.5 left-0 w-1 rounded-r" :style="{ background: l.color }" />
        <div class="flex items-center gap-2">
          <button
            class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition hover:scale-105"
            :style="{ background: l.color }"
            :title="state.activeId === l.id && state.playing ? t('loops.pause') : t('loops.play')"
            @click.stop="playLoop(l.id)"
          >
            <Pause v-if="state.activeId === l.id && state.playing" :size="14" fill="currentColor" />
            <Play v-else :size="14" fill="currentColor" class="translate-x-px" />
          </button>

          <div class="min-w-0 flex-1">
            <input
              v-if="renamingId === l.id"
              v-model="draftName"
              :data-rename="l.id"
              class="h-7 w-full rounded-md border border-accent bg-panel px-1.5 text-sm font-medium text-fg outline-none"
              maxlength="80"
              @click.stop
              @keydown.enter="commitRename"
              @keydown.esc="renamingId = null"
              @blur="commitRename"
            />
            <div v-else class="truncate text-sm font-medium text-fg" :title="l.name">{{ l.name }}</div>
            <div class="font-mono text-[11px] text-muted tabular">
              {{ formatTime(l.start, 2) }} → {{ formatTime(l.end, 2) }} · {{ formatDuration(l.end - l.start) }}
            </div>
          </div>

          <kbd v-if="i < 9" class="shrink-0 opacity-60 group-hover:hidden" :class="l.id === state.activeId && 'hidden'">{{ i + 1 }}</kbd>
          <div class="hidden shrink-0 items-center group-hover:flex" :class="l.id === state.activeId && 'flex!'">
            <button class="icon-btn h-7! min-w-7!" :title="t('loops.rename')" @click.stop="startRename(l.id)"><Pencil :size="14" /></button>
            <button class="icon-btn h-7! min-w-7!" :title="t('loops.duplicate')" @click.stop="duplicateLoop(l.id)"><Copy :size="14" /></button>
            <button class="icon-btn h-7! min-w-7! hover:text-danger!" :title="t('loops.delete')" @click.stop="deleteLoop(l.id)"><Trash :size="14" /></button>
          </div>
        </div>

        <!-- Chi tiết khi đang chọn -->
        <div v-if="l.id === state.activeId" class="mt-2.5 space-y-2 pl-10" @click.stop>
          <div class="flex items-center gap-1.5">
            <button
              v-for="c in LOOP_COLORS" :key="c"
              class="h-4 w-4 cursor-pointer rounded-full ring-offset-2 ring-offset-panel-2 transition hover:scale-110"
              :class="l.color === c && 'ring-2'"
              :style="{ background: c, '--tw-ring-color': c }"
              :title="t('loops.color', { c })"
              @click="updateLoop(l.id, { color: c })"
            />
          </div>
          <textarea
            :value="l.note ?? ''"
            rows="2"
            :placeholder="t('loops.note')"
            class="w-full resize-y rounded-lg border border-line bg-panel px-2 py-1.5 text-xs text-fg outline-none placeholder:text-muted focus:border-accent"
            @input="updateLoop(l.id, { note: ($event.target as HTMLTextAreaElement).value || undefined })"
          />
        </div>
      </li>
    </ul>
  </aside>
</template>
