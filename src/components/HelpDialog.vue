<script setup lang="ts">
import { computed } from 'vue'
import { X } from '@lucide/vue'
import { state } from '../store'
import { t } from '../i18n'

const groups = computed(() => [
  { title: t('help.g.play'), items: [
    [['Space'], t('help.playPause')],
    [['←', '→'], t('help.seek2')],
    [['Shift', '←/→'], t('help.seek01')],
    [['Home'], t('help.home')],
    [['[', ']'], t('help.rate')],
  ] },
  { title: t('help.g.loops'), items: [
    [['A'], t('help.setA')],
    [['B'], t('help.setB')],
    [['L'], t('help.toggleLoop')],
    [['N'], t('help.save')],
    [['1', '…', '9'], t('help.pick')],
    [['↑', '↓'], t('help.adjacent')],
    [['Del'], t('help.delete')],
    [['Esc'], t('help.clear')],
  ] },
  { title: t('help.g.markers'), items: [
    [['M'], t('help.addMarker')],
    [[',', '.'], t('help.jumpMarker')],
  ] },
  { title: t('help.g.wave'), items: [
    [['+', '−'], t('help.zoom')],
    [['0'], t('help.fit')],
    [['Z'], t('help.zoomSel')],
    [['Ctrl/⌘', t('help.scroll')], t('help.zoomCursor')],
    [[t('help.drag')], t('help.dragCreate')],
  ] },
] as const)
</script>

<template>
  <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition" leave-active-class="transition">
    <div v-if="state.showHelp" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" @click.self="state.showHelp = false">
      <div class="card max-h-[90dvh] w-full max-w-3xl overflow-y-auto p-5" role="dialog" :aria-label="t('help.title')">
        <div class="flex items-center">
          <h2 class="text-lg font-semibold text-fg">{{ t('help.title') }}</h2>
          <button class="icon-btn ml-auto" :title="t('help.close')" @click="state.showHelp = false"><X :size="18" /></button>
        </div>
        <div class="mt-4 grid gap-6 md:grid-cols-2">
          <div v-for="g in groups" :key="g.title">
            <h3 class="card-title mb-2">{{ g.title }}</h3>
            <ul class="space-y-2">
              <li v-for="[keys, label] in g.items" :key="label" class="flex items-center justify-between gap-3 text-sm">
                <span class="text-muted">{{ label }}</span>
                <span class="flex shrink-0 gap-1"><kbd v-for="k in keys" :key="k">{{ k }}</kbd></span>
              </li>
            </ul>
          </div>
        </div>
        <p class="mt-5 border-t border-line pt-4 text-xs text-muted">
          {{ t('help.footer1') }} <code>1:23.45</code>{{ t('help.footer2') }}
        </p>
      </div>
    </div>
  </Transition>
</template>
