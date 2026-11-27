<script setup lang="ts">
import { Upload, Repeat, Gauge, Bookmark, ShieldCheck } from '@lucide/vue'
import { state, setPref } from '../store'
import RecentList from './RecentList.vue'

const emit = defineEmits<{ pick: [] }>()

const features = [
  { icon: Bookmark, title: 'Nhiều đoạn A–B', text: 'Đánh dấu, đặt tên, chuyển nhanh bằng phím số' },
  { icon: Gauge, title: '0.1× – 2×', text: 'Giữ nguyên cao độ, âm thanh rõ cả khi rất chậm' },
  { icon: Repeat, title: 'Lặp chính xác', text: 'Lặp vô hạn, có khoảng nghỉ, tự tăng tốc dần' },
  { icon: ShieldCheck, title: 'Riêng tư', text: 'File xử lý trên máy bạn, không tải lên đâu cả' },
]
</script>

<template>
  <div class="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
    <div>
      <h1 class="text-3xl font-bold tracking-tight text-fg sm:text-4xl">Luyện từng đoạn,<br />đến khi thuộc.</h1>
      <p class="mt-3 max-w-lg text-muted">
        Mở một file âm thanh, đánh dấu những đoạn khó, rồi lặp lại ở tốc độ chậm — dành cho luyện nhạc cụ, luyện nghe ngoại ngữ, chép lời, học hát.
      </p>

      <button
        class="mt-6 flex w-full cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-panel px-6 py-10 text-center transition hover:border-accent hover:bg-accent-soft"
        @click="emit('pick')"
      >
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-fg shadow-lg">
          <Upload :size="26" />
        </span>
        <span class="text-lg font-semibold text-fg">Chọn hoặc kéo thả file âm thanh</span>
        <span class="text-sm text-muted">MP3, WAV, M4A, AAC, OGG, FLAC, cả file video MP4/WebM</span>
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
      <h2 class="card-title">Gần đây</h2>
      <RecentList v-if="state.recent.length" class="mt-3" />
      <p v-else class="mt-3 text-sm text-muted">Các file bạn mở sẽ xuất hiện ở đây cùng với các đoạn lặp đã đánh dấu.</p>
      <label class="mt-auto flex cursor-pointer items-start gap-2 border-t border-line pt-4 text-xs text-muted">
        <input type="checkbox" class="mt-0.5 accent-[var(--accent)]" :checked="state.saveAudio" @change="setPref('saveAudio', ($event.target as HTMLInputElement).checked)" />
        Lưu cả file âm thanh trong trình duyệt để mở lại bằng một cú nhấp (chỉ trên máy này).
      </label>
    </div>
  </div>
</template>
