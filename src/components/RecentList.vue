<script setup lang="ts">
import { AudioLines, X } from '@lucide/vue'
import { state, openFromLibrary, removeFromLibrary } from '../store'
import { formatTime } from '../lib/time'
import { t } from '../i18n'

defineProps<{ compact?: boolean }>()
const emit = defineEmits<{ opened: [] }>()

function ago(ts: number) {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return t('recent.justNow')
  if (m < 60) return t('recent.minutesAgo', { n: m })
  const h = Math.round(m / 60)
  if (h < 24) return t('recent.hoursAgo', { n: h })
  return t('recent.daysAgo', { n: Math.round(h / 24) })
}

async function open(fp: string) {
  await openFromLibrary(fp)
  emit('opened')
}
</script>

<template>
  <ul class="space-y-1">
    <li
      v-for="r in state.recent" :key="r.fingerprint"
      class="group flex items-center gap-3 rounded-xl px-3 py-2 transition-colors"
      :class="[
        r.hasAudio ? 'cursor-pointer hover:bg-panel-2' : 'opacity-70',
        state.file?.fingerprint === r.fingerprint && 'bg-accent-soft',
      ]"
      :title="r.hasAudio ? t('recent.reopen') : t('recent.noAudio')"
      @click="r.hasAudio && open(r.fingerprint)"
    >
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-panel-2 text-accent">
        <AudioLines :size="18" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="truncate text-sm font-medium text-fg">{{ r.name }}</div>
        <div class="text-xs text-muted">
          {{ formatTime(r.duration, 0) }} · {{ t('recent.loops', { n: r.loops.length }) }}<template v-if="r.markers?.length"> · {{ t('recent.markers', { n: r.markers.length }) }}</template> · {{ ago(r.updatedAt) }}
          <span v-if="!r.hasAudio && !compact"> · {{ t('recent.loopsOnly') }}</span>
        </div>
      </div>
      <button
        class="icon-btn opacity-0 group-hover:opacity-100 hover:text-danger!"
        :title="t('recent.remove')"
        @click.stop="removeFromLibrary(r.fingerprint)"
      >
        <X :size="16" />
      </button>
    </li>
  </ul>
</template>
