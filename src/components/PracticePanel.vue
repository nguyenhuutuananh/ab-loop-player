<script setup lang="ts">
import { computed } from 'vue'
import { Timer, TrendingUp } from '@lucide/vue'
import { state } from '../store'

const GAPS = [0, 500, 1000, 2000, 3000, 5000]
const s = computed(() => state.settings)
const t = computed(() => state.settings.trainer)
</script>

<template>
  <section class="card p-4">
    <h3 class="card-title"><Timer :size="14" /> Luyện tập</h3>

    <div class="mt-3">
      <div class="mb-2 text-sm text-fg">Nghỉ giữa các vòng lặp</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="g in GAPS" :key="g" class="chip"
          :class="s.gapMs === g && 'chip-on'"
          @click="s.gapMs = g"
        >{{ g === 0 ? 'Liền mạch' : `${g / 1000}s` }}</button>
      </div>
      <p class="mt-2 text-xs text-muted">Khoảng nghỉ giúp bạn có thời gian lặp lại (shadowing) hoặc chuẩn bị trước vòng mới.</p>
    </div>

    <div class="mt-4 border-t border-line pt-4">
      <label class="flex cursor-pointer items-center justify-between gap-3">
        <span class="flex items-center gap-2 text-sm text-fg"><TrendingUp :size="16" class="text-accent" /> Tăng tốc dần</span>
        <button
          role="switch" :aria-checked="t.enabled"
          class="relative h-6 w-11 cursor-pointer rounded-full transition-colors"
          :class="t.enabled ? 'bg-accent' : 'bg-line'"
          @click="t.enabled = !t.enabled"
        >
          <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="t.enabled ? 'left-[22px]' : 'left-0.5'" />
        </button>
      </label>
      <div class="mt-3 grid grid-cols-3 gap-2 text-xs text-muted" :class="!t.enabled && 'opacity-50'">
        <label class="grid gap-1">Tăng thêm
          <select v-model.number="t.step" class="field" :disabled="!t.enabled">
            <option v-for="v in [0.01, 0.02, 0.05, 0.1]" :key="v" :value="v">+{{ v.toFixed(2) }}×</option>
          </select>
        </label>
        <label class="grid gap-1">Sau mỗi
          <select v-model.number="t.every" class="field" :disabled="!t.enabled">
            <option v-for="v in [1, 2, 3, 4, 5, 8, 10]" :key="v" :value="v">{{ v }} vòng</option>
          </select>
        </label>
        <label class="grid gap-1">Đến tối đa
          <select v-model.number="t.max" class="field" :disabled="!t.enabled">
            <option v-for="v in [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5]" :key="v" :value="v">{{ v }}×</option>
          </select>
        </label>
      </div>
      <p v-if="t.enabled" class="mt-2 text-xs text-muted">
        Hiện tại <b class="text-fg tabular">{{ s.rate.toFixed(2) }}×</b> → mục tiêu <b class="text-fg tabular">{{ t.max }}×</b>.
        Đặt tốc độ khởi đầu ở ô bên cạnh rồi bật lặp.
      </p>
    </div>
  </section>
</template>
