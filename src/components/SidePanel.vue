<script setup lang="ts">
import { ref } from 'vue'
import { Download, FileUp, ListMusic, Flag } from '@lucide/vue'
import { state, exportLoops, importLoops, MARKER_COLOR } from '../store'
import { t } from '../i18n'
import LoopList from './LoopList.vue'
import MarkerList from './MarkerList.vue'

const fileInput = ref<HTMLInputElement>()

async function onImport(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) await importLoops(f)
  ;(e.target as HTMLInputElement).value = ''
}

const tabs = [
  { id: 'loops', icon: ListMusic, label: () => t('loops.title'), count: () => state.loops.length, color: undefined },
  { id: 'markers', icon: Flag, label: () => t('markers.tab'), count: () => state.markers.length, color: MARKER_COLOR },
] as const
</script>

<template>
  <aside class="card flex min-h-0 flex-col">
    <header class="flex items-center gap-1 border-b border-line px-2 pt-2">
      <div class="flex min-w-0" role="tablist">
        <button
          v-for="tab in tabs" :key="tab.id"
          role="tab"
          :aria-selected="state.sideTab === tab.id"
          class="-mb-px flex cursor-pointer items-center gap-1.5 border-b-2 px-2.5 pb-2.5 pt-1.5 text-sm font-semibold transition-colors"
          :class="state.sideTab === tab.id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'"
          @click="state.sideTab = tab.id"
        >
          <component :is="tab.icon" :size="15" :class="!tab.color && 'text-accent'" :style="tab.color && { color: tab.color }" />
          <span class="truncate">{{ tab.label() }}</span>
          <span class="rounded-md bg-panel-2 px-1.5 text-xs font-medium text-muted tabular">{{ tab.count() }}</span>
        </button>
      </div>
      <div class="ml-auto flex shrink-0 items-center gap-1 pb-1.5">
        <button class="icon-btn" :title="t('loops.import')" @click="fileInput?.click()"><FileUp :size="16" /></button>
        <button
          class="btn h-8! px-2.5! text-xs"
          :disabled="!state.loops.length && !state.markers.length"
          :title="t('loops.export')"
          @click="exportLoops"
        >
          <Download :size="14" /> JSON
        </button>
        <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="onImport" />
      </div>
    </header>

    <!-- v-show: giữ cả hai danh sách luôn mount (ô đổi tên tự mở, giữ vị trí cuộn) -->
    <LoopList v-show="state.sideTab === 'loops'" />
    <MarkerList v-show="state.sideTab === 'markers'" />
  </aside>
</template>
