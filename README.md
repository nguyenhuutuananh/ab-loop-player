# AB Loop Player

A modern, backend-free web app for practising music and languages with **A–B loops**. Open an audio file, see its waveform, mark as many named loop sections and **time markers** as you like, and play them back slowly **without changing pitch**, as many times as you need.

Inspired by [ABLoopPlayer](https://agrahn.gitlab.io/ABLoopPlayer/), rebuilt with a cleaner interface, multiple loop bookmarks per file and high-quality slow playback.

> Everything runs in your browser. Your audio files are never uploaded anywhere.

---

## Features

### Waveform and selection
- Open **mp3, wav, m4a/aac, ogg, opus, flac, webm, mp4** and any other format your browser can decode, using the file picker or drag and drop.
- Zoomable waveform with a time ruler, an **overview minimap** and auto-follow during playback.
- Create an A–B section by **dragging on the waveform**, or by pressing <kbd>A</kbd> / <kbd>B</kbd> while the track plays.
- Fine-tune the edges by dragging the handles, typing a timestamp, or nudging by 10 ms (<kbd>Shift</kbd> 100 ms, <kbd>Alt</kbd> 1 ms).

### Loop bookmarks
- Save any number of loops per file. Each loop has a **name**, a **colour** and an optional **note** (lyrics, chords, practice tips).
- Switch between loops instantly with <kbd>1</kbd>–<kbd>9</kbd> or <kbd>↑</kbd> / <kbd>↓</kbd>.
- You can rename (double-click), duplicate or delete a loop.
- **Export loops and markers to JSON** and import them again later, on any device.

### Time markers
- Drop a named **marker** at any moment with <kbd>M</kbd>, for example the start of each question in a listening test.
- Jump to the previous / next marker with <kbd>,</kbd> / <kbd>.</kbd>, or click a marker in the list or its flag on the waveform.
- Drag a flag to move it, or snap it to the playhead. Rename with a double-click.
- Turn the span from one marker to the next into an A–B selection with one click.
- Loops and markers share one side panel with two tabs.

### Playback
- Speed from **0.1× to 2×** with **pitch preserved**. Time-stretching comes from [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/) (WebAssembly + AudioWorklet), so it still sounds clean at 0.5× and below.
- Separate pitch shift (±12 semitones) and volume control.
- **Sample-accurate infinite looping**, with no clicks and no drift.

### Practice tools
- **Gap between repetitions** (0.5–5 s) gives you time to repeat a phrase (shadowing) before the next pass. The output is fully muted during the gap.
- A **loop counter** shows how many repetitions you have done.
- **Speed trainer** raises the speed by a set step every N loops, up to a maximum you choose.

### Persistence and offline use
- Loops, markers, settings and the last playback position are **saved automatically** in IndexedDB. They are keyed by a fingerprint of the file, so opening the same file again restores everything.
- You can also store the audio itself in the browser, then reopen recent tracks from the **library** with one click.
- **Installable PWA:** after the first visit the app works fully offline and can be installed as a desktop or mobile app. When a new version is deployed, it offers to reload.

### Interface
- English and Vietnamese.
- Light, dark or system theme.
- Responsive layout: two columns on wide screens, a single column on laptops, tablets and phones.

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Play / pause |
| <kbd>A</kbd> / <kbd>B</kbd> | Set loop start / end at the playhead |
| <kbd>N</kbd> or <kbd>Enter</kbd> | Save the current selection as a loop |
| <kbd>L</kbd> | Toggle looping |
| <kbd>Esc</kbd> | Clear the selection |
| <kbd>1</kbd>–<kbd>9</kbd> | Jump to loop 1–9 |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Previous / next loop |
| <kbd>Delete</kbd> | Delete the active loop |
| <kbd>M</kbd> | Add a marker at the playhead |
| <kbd>,</kbd> / <kbd>.</kbd> | Previous / next marker |
| <kbd>←</kbd> / <kbd>→</kbd> | Seek ±2 s (<kbd>Shift</kbd>: ±0.1 s) |
| <kbd>Home</kbd> | Go to point A |
| <kbd>[</kbd> / <kbd>]</kbd> | Speed −0.05 / +0.05 |
| <kbd>+</kbd> / <kbd>−</kbd> | Zoom in / out |
| <kbd>0</kbd> | Fit the whole track |
| <kbd>Z</kbd> | Zoom to the selection |
| <kbd>?</kbd> | Show all shortcuts |

Shortcuts are ignored while you type in a text field.

---

## Getting started

Requirements: **Node.js 20+** and a modern browser (Chrome, Edge, Firefox or Safari with AudioWorklet and WebAssembly support).

```bash
git clone <your-repo-url> ab-loop-player
cd ab-loop-player
npm install
npm run dev        # start the dev server at http://localhost:5173
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check with `vue-tsc` and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |
| `npm run release` | Bump the version, build, tag and push a release (see [docs/release-guide.md](docs/release-guide.md)) |
| `npm run release:notes` | Preview release notes since the last tag |

### Deployment

`npm run build` produces a fully static site in `dist/`. It uses relative asset paths (`base: './'`), so it works from any sub-path. You can deploy it to any static host:

- **GitHub Pages:** push `dist/` to a `gh-pages` branch, or use a Pages workflow
- **GitLab Pages**, **Cloudflare Pages**, **Netlify** or **Vercel:** set the build command to `npm run build` and the output directory to `dist`

There is no server-side code and no environment configuration.

### Releases

The version lives in `package.json` and is shown in the app footer. `npm run release` bumps it, tags `vX.Y.Z` and pushes. A workflow then publishes a GitHub Release whose notes are generated from [Conventional Commits](https://www.conventionalcommits.org/). Users who already had the app see a one-time “Updated to vX.Y.Z” notice with a link to those notes.

---

## Loop & marker file format

Exported files are named `<track name>.loops.json`:

```json
{
  "format": "ab-loop-player",
  "version": 1,
  "exportedAt": "2026-11-27T10:00:00.000Z",
  "track": {
    "name": "song.mp3",
    "size": 5242880,
    "duration": 215.4,
    "fingerprint": "3f9a1c0b7e2d4a65..."
  },
  "loops": [
    { "name": "Intro riff", "start": 4.25, "end": 8.1, "color": "#f43f5e", "note": "Watch the slide on beat 3" },
    { "name": "Chorus", "start": 52.0, "end": 61.75, "color": "#f59e0b" }
  ],
  "markers": [
    { "name": "Question 22", "time": 312.4 },
    { "name": "Answer 22", "time": 331.0 }
  ]
}
```

- `start`, `end` and `time` are in seconds. `markers` is optional, so older files without it still import.
- On import, the app also accepts a plain array of loops. If the file's `fingerprint` does not match the open track, it shows a warning. Loops that duplicate existing ones, and markers within 50 ms of an existing marker, are skipped.

---

## How it works

| Concern | Approach |
| --- | --- |
| Decoding | `AudioContext.decodeAudioData` decodes the whole file into memory |
| Time-stretching | Signalsmith Stretch AudioWorklet, fed the decoded channel buffers |
| Timing | The engine keeps its own anchor `{ outputTime, inputPosition }` and schedules every change slightly ahead, compensating for the stretcher's latency. As a result, the playhead matches what you actually hear. |
| Looping | With no gap, the stretcher's native `loopStart`/`loopEnd` loops sample-accurately. With a gap, stop and restart events are queued and the gain is muted for the pause. |
| Waveform | Min/max peaks (~400 buckets/s) with mipmap levels, drawn on a canvas. Loop regions are DOM overlays. |
| Storage | IndexedDB via `idb-keyval`. Tracks are identified by a SHA-256 of the first and last 1 MB plus the file size. |

### Project structure

```
src/
├── audio/engine.ts        # Playback engine (time-stretch, scheduling, looping)
├── store.ts               # Central reactive state and actions
├── types.ts               # Loop, track and export types
├── lib/
│   ├── peaks.ts           # Waveform peak extraction
│   ├── fingerprint.ts     # File fingerprinting
│   ├── db.ts              # IndexedDB persistence
│   └── time.ts            # Time formatting and parsing
├── composables/
│   └── useShortcuts.ts    # Keyboard shortcuts
└── components/
    ├── WaveformPanel.vue  # Waveform, minimap, regions, zoom
    ├── TransportBar.vue   # Play controls, A/B fields
    ├── SpeedPanel.vue     # Speed, pitch, volume
    ├── PracticePanel.vue  # Loop gap, speed trainer
    ├── LoopList.vue       # Loop bookmarks, JSON import/export
    ├── WelcomeScreen.vue  # Landing / file picker
    ├── RecentList.vue     # Library of recent tracks
    ├── TimeField.vue      # Editable timestamp input
    ├── HelpDialog.vue     # Shortcut reference
    └── ToastStack.vue     # Notifications
```

### Tech stack

[Vue 3](https://vuejs.org/) · [TypeScript](https://www.typescriptlang.org/) · [Vite](https://vite.dev/) · [Tailwind CSS 4](https://tailwindcss.com/) · [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch) · [idb-keyval](https://github.com/jakearchibald/idb-keyval) · [Lucide](https://lucide.dev/) icons

---

## Known limitations

- Play, seek and speed changes take effect after a **latency of about 0.14 s**, which comes from the time-stretcher. The playhead is compensated to match.
- The whole file is decoded into memory. Tracks of tens of minutes are fine, but multi-hour recordings use a lot of RAM.
- YouTube and streaming sources are not supported yet; only local files.

## Roadmap ideas

- YouTube / URL sources
- Stream decoding for very long files
- Count-in / metronome before each repetition
- Shareable links containing loop definitions

## Acknowledgements

- [ABLoopPlayer](https://agrahn.gitlab.io/ABLoopPlayer/) by Alexander Grahn, the original inspiration
- [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/) by Geraint Luff / Signalsmith Audio, for the time-stretching
