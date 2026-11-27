<script setup lang="ts">
import { state } from '../store'
</script>

<template>
  <div class="pointer-events-none fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
    <TransitionGroup enter-from-class="opacity-0 translate-y-2" leave-to-class="opacity-0" enter-active-class="transition" leave-active-class="transition">
      <div
        v-for="t in state.toasts" :key="t.id"
        class="pointer-events-auto rounded-xl border px-4 py-2.5 text-sm shadow-lg"
        :class="{
          'border-line bg-panel text-fg': t.kind === 'info',
          'border-emerald-500/40 bg-panel text-fg': t.kind === 'success',
          'border-danger/50 bg-panel text-danger': t.kind === 'error',
        }"
        role="status"
      >{{ t.text }}</div>
    </TransitionGroup>
  </div>
</template>
