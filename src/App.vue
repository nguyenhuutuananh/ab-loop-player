<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import { Upload, Library, Keyboard, Sun, Moon, SunMoon, Repeat, Languages, Heart } from '@lucide/vue'
import { state, openFile, setPref } from './store'
import { useShortcuts } from './composables/useShortcuts'
import { usePwa } from './composables/usePwa'
import { t, locale, setLocale, LOCALES, LOCALE_NAMES } from './i18n'
import { APP_VERSION, REPO_URL, releaseUrl } from './lib/version'
import WaveformPanel from './components/WaveformPanel.vue'
import TransportBar from './components/TransportBar.vue'
import SpeedPanel from './components/SpeedPanel.vue'
import PracticePanel from './components/PracticePanel.vue'
import SidePanel from './components/SidePanel.vue'
import WelcomeScreen from './components/WelcomeScreen.vue'
import RecentList from './components/RecentList.vue'
import HelpDialog from './components/HelpDialog.vue'
import ToastStack from './components/ToastStack.vue'

const fileInput = ref<HTMLInputElement>()
const wave = ref<InstanceType<typeof WaveformPanel>>()
const showLibrary = ref(false)
const dragging = ref(false)

usePwa()

useShortcuts({
  zoomBy: (f) => wave.value?.zoomBy(f),
  zoomFit: () => wave.value?.zoomFit(),
  zoomToSelection: () => wave.value?.zoomToSelection(),
})

function pick() {
  fileInput.value?.click()
}
async function onPicked(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (f) await openFile(f, f.name)
}

// Kéo thả file vào bất kỳ đâu
let dragDepth = 0
function hasFiles(e: DragEvent) {
  return e.dataTransfer?.types.includes('Files')
}
function onDragEnter(e: DragEvent) {
  if (!hasFiles(e)) return
  dragDepth++
  dragging.value = true
}
function onDragLeave() {
  if (--dragDepth <= 0) {
    dragDepth = 0
    dragging.value = false
  }
}
function onDragOver(e: DragEvent) {
  if (hasFiles(e)) e.preventDefault()
}
async function onDrop(e: DragEvent) {
  e.preventDefault()
  dragDepth = 0
  dragging.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) await openFile(f, f.name)
}

// Giao diện sáng/tối
const media = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(media.matches)
const onMedia = (e: MediaQueryListEvent) => (systemDark.value = e.matches)
onMounted(() => media.addEventListener('change', onMedia))
onBeforeUnmount(() => media.removeEventListener('change', onMedia))
watchEffect(() => {
  const dark = state.theme === 'dark' || (state.theme === 'system' && systemDark.value)
  document.documentElement.classList.toggle('dark', dark)
})
const themeIcon = computed(() => ({ light: Sun, dark: Moon, system: SunMoon })[state.theme])
const themeLabel = computed(() => t(`theme.${state.theme}`))
function cycleTheme() {
  const order = ['system', 'light', 'dark'] as const
  setPref('theme', order[(order.indexOf(state.theme) + 1) % 3])
}

function cycleLocale() {
  setLocale(LOCALES[(LOCALES.indexOf(locale.value) + 1) % LOCALES.length])
}

const sizeLabel = computed(() => (state.file ? `${(state.file.size / 1048576).toFixed(1)} MB` : ''))
</script>

<template>
  <div
    class="flex min-h-dvh flex-col"
    @dragenter="onDragEnter" @dragleave="onDragLeave" @dragover="onDragOver" @drop="onDrop"
  >
    <!-- Header -->
    <header class="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div class="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4">
        <div class="flex items-center gap-2 font-semibold text-fg">
          <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg"><Repeat :size="17" /></span>
          <span class="hidden sm:inline">AB Loop Player</span>
        </div>

        <div v-if="state.file" class="ml-2 hidden min-w-0 items-center gap-2 border-l border-line pl-4 md:flex">
          <span class="truncate text-sm font-medium text-fg" :title="state.file.name">{{ state.file.name }}</span>
          <span class="shrink-0 text-xs text-muted">{{ sizeLabel }}</span>
        </div>

        <div class="ml-auto flex items-center gap-1">
          <button class="btn btn-primary" @click="pick"><Upload :size="16" /> <span class="hidden sm:inline">{{ t('header.open') }}</span></button>
          <div class="relative">
            <button class="icon-btn h-9! w-9!" :title="t('header.library')" :disabled="!state.recent.length" @click="showLibrary = !showLibrary">
              <Library :size="18" />
            </button>
            <template v-if="showLibrary">
              <div class="fixed inset-0 z-40" @click="showLibrary = false" />
              <div class="card absolute right-0 z-50 mt-2 max-h-[70dvh] w-[min(92vw,380px)] overflow-y-auto p-2">
                <div class="card-title px-3 py-2">{{ t('header.library') }}</div>
                <RecentList compact @opened="showLibrary = false" />
              </div>
            </template>
          </div>
          <button class="icon-btn h-9! w-9!" :title="t('header.shortcuts')" @click="state.showHelp = true"><Keyboard :size="18" /></button>
          <button class="icon-btn h-9! w-9!" :title="t('header.theme', { name: themeLabel })" @click="cycleTheme"><component :is="themeIcon" :size="18" /></button>
          <button class="btn h-9! gap-1! px-2! text-xs font-semibold uppercase" :title="t('header.language', { name: LOCALE_NAMES[locale] })" @click="cycleLocale">
            <Languages :size="16" /> {{ locale }}
          </button>
        </div>
      </div>
    </header>

    <input
      ref="fileInput" type="file" class="hidden"
      accept="audio/*,video/mp4,video/webm,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.webm,.mp4"
      @change="onPicked"
    />

    <!-- Nội dung -->
    <main class="flex-1">
      <WelcomeScreen v-if="!state.file" @pick="pick" />

      <!--
        < lg (1 cột): Sóng âm → Điều khiển → Danh sách → Tốc độ/Luyện tập
                      để danh sách không bị đẩy xuống cuối trang.
        ≥ lg (2 cột): danh sách là cột phải, dính khi cuộn.
      -->
      <div
        v-else
        class="mx-auto grid max-w-[1600px] gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_1fr]"
      >
        <WaveformPanel ref="wave" class="min-w-0 lg:col-start-1 lg:row-start-1" />
        <TransportBar class="min-w-0 lg:col-start-1 lg:row-start-2" />
        <SidePanel
          class="max-h-[60dvh] min-h-64 lg:sticky lg:top-[72px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:h-[calc(100dvh-88px)] lg:max-h-none lg:self-start"
        />
        <div class="grid min-w-0 gap-4 self-start lg:col-start-1 lg:row-start-3 xl:grid-cols-2">
          <SpeedPanel />
          <PracticePanel />
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-line">
      <div class="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-2 px-4 py-3 text-xs text-muted sm:flex-row">
        <span class="inline-flex items-center gap-1">
          {{ t('footer.madeWith') }}
          <Heart :size="13" class="fill-red-500 text-red-500" aria-label="love" />
          {{ t('footer.by', { author: 'Tuan Anh Nguyen' }) }}
        </span>
        <div class="flex items-center gap-3">
        <a
          :href="releaseUrl()"
          target="_blank" rel="noopener noreferrer"
          class="font-mono transition-colors hover:text-fg"
          :title="t('footer.releaseNotes', { version: APP_VERSION })"
        >v{{ APP_VERSION }}</a>
        <span aria-hidden="true">·</span>
        <a
          :href="REPO_URL"
          target="_blank" rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          {{ t('footer.source') }}
        </a>
        </div>
      </div>
    </footer>

    <!-- Đang tải -->
    <div v-if="state.status === 'loading'" class="fixed inset-0 z-40 flex items-center justify-center bg-bg/70 backdrop-blur-sm">
      <div class="card flex items-center gap-3 px-5 py-4 text-sm text-fg">
        <span class="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        {{ t('app.decoding') }}
      </div>
    </div>

    <!-- Kéo thả -->
    <div v-if="dragging" class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-accent/15 p-6 backdrop-blur-sm">
      <div class="flex h-full w-full items-center justify-center rounded-3xl border-4 border-dashed border-accent text-xl font-semibold text-accent">
        {{ t('app.drop') }}
      </div>
    </div>

    <HelpDialog />
    <ToastStack />
  </div>
</template>
