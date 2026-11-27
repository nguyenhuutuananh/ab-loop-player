<script setup lang="ts">
import { computed } from 'vue'
import { Timer, TrendingUp } from '@lucide/vue'
import { state } from '../store'
import { t } from '../i18n'

const GAPS = [0, 500, 1000, 2000, 3000, 5000]
const s = computed(() => state.settings)
const tr = computed(() => state.settings.trainer)
</script>

<template>
  <section class="card p-4">
    <h3 class="card-title"><Timer :size="14" /> {{ t('practice.title') }}</h3>

    <div class="mt-3">
      <div class="mb-2 text-sm text-fg">{{ t('practice.gap') }}</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="g in GAPS" :key="g" class="chip"
          :class="s.gapMs === g && 'chip-on'"
          @click="s.gapMs = g"
        >{{ g === 0 ? t('practice.gapNone') : `${g / 1000}s` }}</button>
      </div>
      <p class="mt-2 text-xs text-muted">{{ t('practice.gapHint') }}</p>
    </div>

    <div class="mt-4 border-t border-line pt-4">
      <label class="flex cursor-pointer items-center justify-between gap-3">
        <span class="flex items-center gap-2 text-sm text-fg"><TrendingUp :size="16" class="text-accent" /> {{ t('practice.trainer') }}</span>
        <button
          role="switch" :aria-checked="tr.enabled"
          class="relative h-6 w-11 cursor-pointer rounded-full transition-colors"
          :class="tr.enabled ? 'bg-accent' : 'bg-line'"
          @click="tr.enabled = !tr.enabled"
        >
          <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="tr.enabled ? 'left-[22px]' : 'left-0.5'" />
        </button>
      </label>
      <div class="mt-3 grid grid-cols-3 gap-2 text-xs text-muted" :class="!tr.enabled && 'opacity-50'">
        <label class="grid gap-1">{{ t('practice.step') }}
          <select v-model.number="tr.step" class="field" :disabled="!tr.enabled">
            <option v-for="v in [0.01, 0.02, 0.05, 0.1]" :key="v" :value="v">+{{ v.toFixed(2) }}×</option>
          </select>
        </label>
        <label class="grid gap-1">{{ t('practice.every') }}
          <select v-model.number="tr.every" class="field" :disabled="!tr.enabled">
            <option v-for="v in [1, 2, 3, 4, 5, 8, 10]" :key="v" :value="v">{{ t('practice.everyN', { n: v }) }}</option>
          </select>
        </label>
        <label class="grid gap-1">{{ t('practice.max') }}
          <select v-model.number="tr.max" class="field" :disabled="!tr.enabled">
            <option v-for="v in [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5]" :key="v" :value="v">{{ v }}×</option>
          </select>
        </label>
      </div>
      <p v-if="tr.enabled" class="mt-2 text-xs text-muted">
        {{ t('practice.current') }} <b class="text-fg tabular">{{ s.rate.toFixed(2) }}×</b> → {{ t('practice.target') }} <b class="text-fg tabular">{{ tr.max }}×</b>.
        {{ t('practice.hint') }}
      </p>
    </div>
  </section>
</template>
