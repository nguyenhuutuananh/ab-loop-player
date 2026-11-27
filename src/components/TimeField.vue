<script setup lang="ts">
import { ref, watch } from 'vue'
import { Minus, Plus, Crosshair } from '@lucide/vue'
import { formatTime, parseTime } from '../lib/time'

const props = defineProps<{ label: string; value: number | null; color?: string; disabled?: boolean }>()
const emit = defineEmits<{ set: [number]; nudge: [number]; capture: [] }>()

const text = ref('')
const editing = ref(false)
watch(
  () => props.value,
  (v) => {
    if (!editing.value) text.value = v == null ? '' : formatTime(v)
  },
  { immediate: true },
)

function commit() {
  editing.value = false
  const t = parseTime(text.value)
  if (t != null) emit('set', t)
  text.value = props.value == null ? '' : formatTime(props.value)
}

function step(e: MouseEvent, dir: 1 | -1) {
  emit('nudge', dir * (e.shiftKey ? 0.1 : e.altKey ? 0.001 : 0.01))
}
</script>

<template>
  <div class="flex items-center gap-1.5">
    <span
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
      :style="{ background: color ?? 'var(--accent)' }"
    >{{ label }}</span>
    <div class="flex items-center rounded-lg border border-line bg-panel-2" :class="disabled && 'opacity-50'">
      <button class="icon-btn h-8! min-w-7! rounded-r-none" :disabled="disabled" title="Lùi 10ms (Shift: 100ms, Alt: 1ms)" @click="step($event, -1)">
        <Minus :size="14" />
      </button>
      <input
        v-model="text"
        class="h-8 w-[5.6rem] bg-transparent text-center font-mono text-sm tabular text-fg outline-none"
        :disabled="disabled"
        placeholder="--:--.---"
        @focus="editing = true"
        @blur="commit"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
        @keydown.esc="editing = false; ($event.target as HTMLInputElement).blur()"
      />
      <button class="icon-btn h-8! min-w-7! rounded-l-none" :disabled="disabled" title="Tiến 10ms (Shift: 100ms, Alt: 1ms)" @click="step($event, 1)">
        <Plus :size="14" />
      </button>
    </div>
    <button class="icon-btn" :title="`Đặt ${label} tại vị trí hiện tại (phím ${label})`" @click="emit('capture')">
      <Crosshair :size="16" />
    </button>
  </div>
</template>
