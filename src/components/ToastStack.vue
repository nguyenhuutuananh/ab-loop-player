<script setup lang="ts">
import { X } from '@lucide/vue'
import { dismissToast, state } from '../store'
import { t as tr } from '../i18n'
</script>

<template>
  <div class="pointer-events-none fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
    <TransitionGroup enter-from-class="opacity-0 translate-y-2" leave-to-class="opacity-0" enter-active-class="transition" leave-active-class="transition">
      <div
        v-for="t in state.toasts" :key="t.id"
        class="pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm shadow-lg"
        :class="{
          'border-line bg-panel text-fg': t.kind === 'info',
          'border-emerald-500/40 bg-panel text-fg': t.kind === 'success',
          'border-danger/50 bg-panel text-danger': t.kind === 'error',
        }"
        role="status"
      >
        <span class="flex-1">{{ t.text }}</span>
        <template v-if="t.action">
          <button class="btn btn-primary h-7! shrink-0 px-2.5! text-xs!" @click="t.action.run(); dismissToast(t.id)">{{ t.action.label }}</button>
          <button class="shrink-0 cursor-pointer text-muted hover:text-fg" :aria-label="tr('pwa.dismiss')" @click="dismissToast(t.id)"><X :size="16" /></button>
        </template>
      </div>
    </TransitionGroup>
  </div>
</template>
