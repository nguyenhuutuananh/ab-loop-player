<script setup lang="ts">
import { X } from '@lucide/vue'
import { state } from '../store'

const groups = [
  { title: 'Phát', items: [
    [['Space'], 'Phát / tạm dừng'],
    [['←', '→'], 'Lùi / tiến 2 giây'],
    [['Shift', '←/→'], 'Lùi / tiến 0.1 giây'],
    [['Home'], 'Về điểm A (hoặc đầu bài)'],
    [['[', ']'], 'Giảm / tăng tốc độ 5%'],
  ] },
  { title: 'A–B & đoạn lặp', items: [
    [['A'], 'Đặt điểm A tại vị trí hiện tại'],
    [['B'], 'Đặt điểm B tại vị trí hiện tại'],
    [['L'], 'Bật / tắt lặp'],
    [['N'], 'Lưu A–B thành đoạn mới'],
    [['1', '…', '9'], 'Chọn nhanh đoạn thứ 1–9'],
    [['↑', '↓'], 'Đoạn trước / sau'],
    [['Del'], 'Xoá đoạn đang chọn'],
    [['Esc'], 'Bỏ chọn A–B'],
  ] },
  { title: 'Sóng âm', items: [
    [['+', '−'], 'Phóng to / thu nhỏ'],
    [['0'], 'Vừa khung'],
    [['Z'], 'Zoom vào đoạn A–B'],
    [['Ctrl/⌘', 'cuộn'], 'Zoom tại con trỏ'],
    [['Kéo'], 'Tạo vùng A–B mới'],
  ] },
] as const
</script>

<template>
  <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition" leave-active-class="transition">
    <div v-if="state.showHelp" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" @click.self="state.showHelp = false">
      <div class="card max-h-[90dvh] w-full max-w-3xl overflow-y-auto p-5" role="dialog" aria-label="Phím tắt">
        <div class="flex items-center">
          <h2 class="text-lg font-semibold text-fg">Phím tắt</h2>
          <button class="icon-btn ml-auto" title="Đóng (Esc)" @click="state.showHelp = false"><X :size="18" /></button>
        </div>
        <div class="mt-4 grid gap-6 md:grid-cols-3">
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
          Ô thời gian A/B: nhập trực tiếp (vd <code>1:23.45</code>), nút −/+ chỉnh 10ms · giữ Shift = 100ms · giữ Alt = 1ms.
        </p>
      </div>
    </div>
  </Transition>
</template>
