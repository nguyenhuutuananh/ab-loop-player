import { onBeforeUnmount, onMounted } from 'vue'
import {
  state, togglePlay, seekBy, seekToStart, setA, setB, saveSelectionAsLoop, clearSelection,
  sortedLoops, selectLoop, selectAdjacent, setRate, deleteLoop, addMarker, jumpAdjacentMarker,
} from '../store'

export function useShortcuts(zoom: { zoomBy: (f: number) => void; zoomFit: () => void; zoomToSelection: () => void }) {
  function onKey(e: KeyboardEvent) {
    const el = e.target as HTMLElement
    if (el.closest('input, textarea, select, [contenteditable]')) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === '?') {
      state.showHelp = !state.showHelp
      return
    }
    if (e.key === 'Escape' && state.showHelp) {
      state.showHelp = false
      return
    }
    if (state.status !== 'ready') return

    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    let handled = true
    switch (k) {
      case ' ': togglePlay(); break
      case 'a': setA(); break
      case 'b': setB(); break
      case 'l': state.loopOn = !state.loopOn; break
      case 'n': case 'Enter': saveSelectionAsLoop(); break
      case 'Escape': clearSelection(); break
      case 'ArrowLeft': seekBy(e.shiftKey ? -0.1 : -2); break
      case 'ArrowRight': seekBy(e.shiftKey ? 0.1 : 2); break
      case 'ArrowUp': selectAdjacent(-1); break
      case 'ArrowDown': selectAdjacent(1); break
      case 'Home': seekToStart(); break
      case 'm': addMarker(); break
      case ',': jumpAdjacentMarker(-1); break
      case '.': jumpAdjacentMarker(1); break
      case '[': setRate(state.settings.rate - 0.05); break
      case ']': setRate(state.settings.rate + 0.05); break
      case '=': case '+': zoom.zoomBy(1.5); break
      case '-': zoom.zoomBy(1 / 1.5); break
      case '0': zoom.zoomFit(); break
      case 'z': zoom.zoomToSelection(); break
      case 'Delete': case 'Backspace':
        if (state.activeId) deleteLoop(state.activeId)
        break
      default:
        if (/^[1-9]$/.test(k)) {
          const l = sortedLoops.value[+k - 1]
          if (l) selectLoop(l.id)
        } else handled = false
    }
    if (handled) e.preventDefault()
  }
  onMounted(() => window.addEventListener('keydown', onKey))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
}
