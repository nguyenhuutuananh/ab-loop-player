<script setup lang="ts">
import { Upload, Repeat, Gauge, Bookmark, ShieldCheck, Flag, WifiOff } from '@lucide/vue'
import { computed } from 'vue'
import { state, setPref } from '../store'
import { t } from '../i18n'
import RecentList from './RecentList.vue'

const emit = defineEmits<{ pick: [] }>()

const features = computed(() => [
  { icon: Bookmark, title: t('welcome.f1.title'), text: t('welcome.f1.text') },
  { icon: Flag, title: t('welcome.f5.title'), text: t('welcome.f5.text') },
  { icon: Gauge, title: t('welcome.f2.title'), text: t('welcome.f2.text') },
  { icon: Repeat, title: t('welcome.f3.title'), text: t('welcome.f3.text') },
  { icon: WifiOff, title: t('welcome.f6.title'), text: t('welcome.f6.text') },
  { icon: ShieldCheck, title: t('welcome.f4.title'), text: t('welcome.f4.text') },
])
</script>

<template>
  <div class="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
    <div>
      <h1 class="text-3xl font-bold tracking-tight text-fg sm:text-4xl">{{ t('welcome.title1') }}<br />{{ t('welcome.title2') }}</h1>
      <p class="mt-3 max-w-lg text-muted">
        {{ t('welcome.lead') }}
      </p>

      <button
        class="mt-6 flex w-full cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-panel px-6 py-10 text-center transition hover:border-accent hover:bg-accent-soft"
        @click="emit('pick')"
      >
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-fg shadow-lg">
          <Upload :size="26" />
        </span>
        <span class="text-lg font-semibold text-fg">{{ t('welcome.pick') }}</span>
        <span class="text-sm text-muted">{{ t('welcome.formats') }}</span>
      </button>
      <p v-if="state.status === 'error'" class="mt-3 text-sm text-danger">{{ state.error }}</p>

      <div class="mt-6 grid gap-3 sm:grid-cols-2">
        <div v-for="f in features" :key="f.title" class="flex gap-3 rounded-xl p-2">
          <component :is="f.icon" :size="20" class="mt-0.5 shrink-0 text-accent" />
          <div>
            <div class="text-sm font-semibold text-fg">{{ f.title }}</div>
            <div class="text-sm text-muted">{{ f.text }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card flex flex-col p-4">
      <h2 class="card-title">{{ t('welcome.recent') }}</h2>
      <RecentList v-if="state.recent.length" class="mt-3" />
      <p v-else class="mt-3 text-sm text-muted">{{ t('welcome.recentEmpty') }}</p>
      <label class="mt-auto flex cursor-pointer items-start gap-2 border-t border-line pt-4 text-xs text-muted">
        <input type="checkbox" class="mt-0.5 accent-[var(--accent)]" :checked="state.saveAudio" @change="setPref('saveAudio', ($event.target as HTMLInputElement).checked)" />
        {{ t('welcome.saveAudio') }}
      </label>
    </div>
  </div>
</template>
