<script setup lang="ts">
import { computed } from 'vue'
import { Gauge, Minus, Plus, Volume2, RotateCcw } from '@lucide/vue'
import { state, setRate, MIN_RATE, MAX_RATE } from '../store'
import { t } from '../i18n'

const PRESETS = [0.25, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.25, 1.5]
const s = computed(() => state.settings)
const pct = (v: number, lo: number, hi: number) => `${((v - lo) / (hi - lo)) * 100}%`
</script>

<template>
  <section class="card p-4">
    <h3 class="card-title"><Gauge :size="14" /> {{ t('speed.title') }}</h3>

    <!-- Tốc độ -->
    <div class="mt-3 flex items-center gap-3">
      <button class="icon-btn border border-line" :title="t('speed.slower')" @click="setRate(s.rate - 0.05)"><Minus :size="16" /></button>
      <div class="flex-1 text-center">
        <div class="font-mono text-3xl font-semibold tabular text-fg">{{ s.rate.toFixed(2) }}<span class="text-lg text-muted">×</span></div>
        <div class="text-xs text-muted">{{ Math.round(s.rate * 100) }}% · {{ t('speed.pitchKept') }}</div>
      </div>
      <button class="icon-btn border border-line" :title="t('speed.faster')" @click="setRate(s.rate + 0.05)"><Plus :size="16" /></button>
    </div>
    <input
      type="range" class="slider mt-3 w-full" :min="MIN_RATE" :max="MAX_RATE" step="0.01"
      :value="s.rate" :style="{ '--p': pct(s.rate, MIN_RATE, MAX_RATE) }"
      :aria-label="t('speed.rate')"
      @input="setRate(+($event.target as HTMLInputElement).value)"
    />
    <div class="mt-3 flex flex-wrap gap-1.5">
      <button
        v-for="p in PRESETS" :key="p" class="chip"
        :class="Math.abs(s.rate - p) < 0.001 && 'chip-on'"
        @click="setRate(p)"
      >{{ p }}×</button>
    </div>

    <!-- Cao độ & âm lượng -->
    <div class="mt-4 grid gap-3 border-t border-line pt-4">
      <div class="flex items-center gap-3">
        <span class="w-20 shrink-0 text-sm text-muted">{{ t('speed.pitch') }}</span>
        <input
          type="range" class="slider flex-1" min="-12" max="12" step="1"
          :value="s.semitones" :style="{ '--p': pct(s.semitones, -12, 12) }"
          :aria-label="t('speed.pitchAria')"
          @input="s.semitones = +($event.target as HTMLInputElement).value"
        />
        <span class="w-14 text-right font-mono text-sm tabular">{{ s.semitones > 0 ? '+' : '' }}{{ s.semitones }} st</span>
        <button class="icon-btn" :disabled="s.semitones === 0" :title="t('speed.pitchReset')" @click="s.semitones = 0"><RotateCcw :size="14" /></button>
      </div>
      <div class="flex items-center gap-3">
        <span class="flex w-20 shrink-0 items-center gap-1 text-sm text-muted"><Volume2 :size="14" /> {{ t('speed.volume') }}</span>
        <input
          type="range" class="slider flex-1" min="0" max="1" step="0.01"
          :value="s.volume" :style="{ '--p': pct(s.volume, 0, 1) }"
          :aria-label="t('speed.volume')"
          @input="s.volume = +($event.target as HTMLInputElement).value"
        />
        <span class="w-14 text-right font-mono text-sm tabular">{{ Math.round(s.volume * 100) }}%</span>
        <span class="w-8" />
      </div>
    </div>
  </section>
</template>
