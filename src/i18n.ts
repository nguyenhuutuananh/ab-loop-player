import { ref, watchEffect } from 'vue'

export type Locale = 'en' | 'vi'
export const LOCALES: Locale[] = ['en', 'vi']
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', vi: 'Tiếng Việt' }

const en = {
  'meta.description': 'Practise listening and music with multiple A–B loops and pitch-preserving speed control. Runs entirely in your browser.',

  // Header
  'header.open': 'Open file',
  'header.library': 'Library',
  'header.shortcuts': 'Keyboard shortcuts (?)',
  'header.theme': 'Theme: {name}',
  'header.language': 'Language: {name}',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',
  'app.decoding': 'Decoding audio…',
  'app.drop': 'Drop your audio file here',
  'footer.madeWith': 'Made with',
  'footer.by': 'by {author}',
  'footer.source': 'Source code on GitHub',

  // Welcome
  'welcome.title1': 'Practise section by section,',
  'welcome.title2': 'until you nail it.',
  'welcome.lead': 'Open an audio file, mark the tricky parts and loop them at a slower speed — for practising an instrument, language listening, transcribing lyrics or learning to sing.',
  'welcome.pick': 'Choose or drag & drop an audio file',
  'welcome.formats': 'MP3, WAV, M4A, AAC, OGG, FLAC, plus MP4/WebM video files',
  'welcome.f1.title': 'Multiple A–B loops',
  'welcome.f1.text': 'Mark, name and jump between them with number keys',
  'welcome.f2.title': '0.1× – 2×',
  'welcome.f2.text': 'Pitch preserved, clean sound even at very slow speeds',
  'welcome.f3.title': 'Precise looping',
  'welcome.f3.text': 'Infinite loops, pauses between repeats, gradual speed-up',
  'welcome.f4.title': 'Private',
  'welcome.f4.text': 'Files are processed on your device and never uploaded',
  'welcome.f5.title': 'Time markers',
  'welcome.f5.text': 'Mark where each question starts, jump there with one key',
  'welcome.f6.title': 'Autosave, works offline',
  'welcome.f6.text': 'Loops and markers come back when you reopen a file. Install it as an app and use it without internet',
  'welcome.recent': 'Recent',
  'welcome.recentEmpty': 'Files you open will appear here along with the loops and markers you have made.',
  'welcome.saveAudio': 'Also store the audio file in the browser so you can reopen it in one click (this device only).',

  // Recent list
  'recent.justNow': 'just now',
  'recent.minutesAgo': '{n} min ago',
  'recent.hoursAgo': '{n} h ago',
  'recent.daysAgo': '{n} d ago',
  'recent.loops': '{n} loop|{n} loops',
  'recent.markers': '{n} marker|{n} markers',
  'recent.loopsOnly': 'no audio stored',
  'recent.reopen': 'Reopen',
  'recent.noAudio': 'Original file not stored — open the file from your device again to restore its loops and markers',
  'recent.remove': 'Remove from library (including saved loops and markers)',

  // Waveform
  'wave.title': 'Waveform',
  'wave.hint': 'Drag to create A–B · Drag edges to adjust · Ctrl/⌘ + scroll to zoom',
  'wave.zoomOut': 'Zoom out (−)',
  'wave.zoomIn': 'Zoom in (+)',
  'wave.fit': 'Fit (0)',
  'wave.fitLabel': 'Fit',
  'wave.zoomSel': 'Zoom to A–B (Z)',
  'wave.follow': 'Follow playback position',
  'wave.draft': 'Unsaved A–B',

  // Transport
  'transport.toStart': 'Go to A / start (Home)',
  'transport.back': 'Back 2 seconds (←)',
  'transport.forward': 'Forward 2 seconds (→)',
  'transport.pause': 'Pause (Space)',
  'transport.play': 'Play (Space)',
  'transport.loopCount': 'Loops played',
  'transport.round': 'Loop {n}',
  'transport.loopToggle': 'Toggle A–B loop (L)',
  'transport.loopOn': 'Loop: On',
  'transport.loopOff': 'Loop: Off',
  'transport.length': 'Length',
  'transport.editing': 'Editing',
  'transport.save': 'Save loop',
  'transport.saveTitle': 'Save A–B as a new loop (N)',
  'transport.clear': 'Clear A–B (Esc)',

  // Time field
  'time.back': 'Back 10ms (Shift: 100ms, Alt: 1ms)',
  'time.forward': 'Forward 10ms (Shift: 100ms, Alt: 1ms)',
  'time.capture': 'Set {label} at current position (key {label})',

  // Speed
  'speed.title': 'Speed & pitch',
  'speed.slower': 'Slower by 5% ([)',
  'speed.faster': 'Faster by 5% (])',
  'speed.pitchKept': 'pitch preserved',
  'speed.rate': 'Playback speed',
  'speed.pitch': 'Pitch',
  'speed.pitchAria': 'Pitch shift (semitones)',
  'speed.pitchReset': 'Reset pitch',
  'speed.volume': 'Volume',

  // Practice
  'practice.title': 'Practice',
  'practice.gap': 'Pause between loops',
  'practice.gapNone': 'Seamless',
  'practice.gapHint': 'A pause gives you time to repeat (shadowing) or get ready for the next loop.',
  'practice.trainer': 'Gradual speed-up',
  'practice.step': 'Increase by',
  'practice.every': 'Every',
  'practice.everyN': '{n} loop|{n} loops',
  'practice.max': 'Up to',
  'practice.current': 'Now',
  'practice.target': 'target',
  'practice.hint': 'Set the starting speed in the panel next to this, then turn on looping.',

  // Loop list
  'loops.title': 'Loops',
  'loops.import': 'Import loops & markers from a JSON file',
  'loops.export': 'Export loops & markers to a JSON file',
  'loops.empty': 'No loops yet',
  'loops.step1a': 'Drag',
  'loops.step1b': 'on the waveform, or press',
  'loops.step1c': 'then',
  'loops.step1d': 'while playing',
  'loops.step2a': 'Press',
  'loops.step2b': 'or the',
  'loops.step2c': 'button',
  'loops.step3a': 'Name it, then use',
  'loops.step3b': 'or',
  'loops.step3c': 'to switch quickly',
  'loops.pause': 'Pause',
  'loops.play': 'Play this loop',
  'loops.rename': 'Rename (double-click)',
  'loops.duplicate': 'Duplicate',
  'loops.delete': 'Delete (Delete)',
  'loops.color': 'Colour {c}',
  'loops.note': 'Notes (lyrics, chords, practice tips…)',

  // Markers
  'markers.title': 'Markers',
  'markers.tab': 'Markers',
  'markers.hint': 'jump between markers',
  'markers.add': 'Add marker at current position (M)',
  'markers.empty': 'Press M while listening to mark a moment — e.g. the start of question 22 or its answer.',
  'markers.jump': 'Jump here',
  'markers.rename': 'Rename (double-click)',
  'markers.setHere': 'Move to current position',
  'markers.toNext': 'Make A–B from here to the next marker',
  'markers.delete': 'Delete marker',
  'markers.prev': 'Previous marker (,)',
  'markers.next': 'Next marker (.)',

  // Help
  'help.title': 'Keyboard shortcuts',
  'help.close': 'Close (Esc)',
  'help.g.play': 'Playback',
  'help.playPause': 'Play / pause',
  'help.seek2': 'Back / forward 2 seconds',
  'help.seek01': 'Back / forward 0.1 second',
  'help.home': 'Go to A (or start of track)',
  'help.rate': 'Decrease / increase speed by 5%',
  'help.g.loops': 'A–B & loops',
  'help.setA': 'Set A at current position',
  'help.setB': 'Set B at current position',
  'help.toggleLoop': 'Toggle looping',
  'help.save': 'Save A–B as a new loop',
  'help.pick': 'Jump to loop 1–9',
  'help.adjacent': 'Previous / next loop',
  'help.delete': 'Delete selected loop',
  'help.clear': 'Clear A–B',
  'help.g.markers': 'Markers',
  'help.addMarker': 'Add marker at current position',
  'help.jumpMarker': 'Previous / next marker',
  'help.g.wave': 'Waveform',
  'help.zoom': 'Zoom in / out',
  'help.fit': 'Fit to view',
  'help.zoomSel': 'Zoom to A–B',
  'help.scroll': 'scroll',
  'help.zoomCursor': 'Zoom at cursor',
  'help.drag': 'Drag',
  'help.dragCreate': 'Create a new A–B region',
  'help.footer1': 'A/B time fields: type directly (e.g.',
  'help.footer2': '), −/+ buttons adjust by 10ms · hold Shift = 100ms · hold Alt = 1ms.',

  // Store / toasts
  'toast.noSpace': 'Not enough storage to save the file to the library',
  'toast.restored': 'Restored {n} loop|Restored {n} loops',
  'toast.decodeError': "Couldn't read this audio file. Try another format (mp3, wav, m4a, ogg, flac).",
  'toast.missingAudio': 'The original file is no longer in the library. Open it again from your device — its loops and markers will be restored automatically.',
  'toast.needAB': 'Set points A and B first (keys A / B or drag on the waveform)',
  'toast.deleted': 'Deleted “{name}”',
  'toast.exported': 'Exported {n} loop to {file}|Exported {n} loops to {file}',
  'toast.wrongTrack': 'This JSON file was made for “{name}”, not the file currently open',
  'toast.imported': 'Imported {n} loop|Imported {n} loops',
  'toast.nothingNew': 'No new loops to import',
  'toast.badJson': 'Invalid JSON file',
  'toast.restoredMarkers': 'Restored {n} marker|Restored {n} markers',
  'toast.markerAdded': 'Added “{name}” at {time}',
  'toast.markerExists': '“{name}” is already at this position',
  'pwa.offlineReady': 'Ready to work offline',
  'pwa.needRefresh': 'A new version is available',
  'pwa.reload': 'Update',
  'pwa.dismiss': 'Dismiss',
  'loop.defaultName': 'Loop {n}',
  'loop.copy': '{name} (copy)',
  'marker.defaultName': 'Marker {n}',
}

export type MessageKey = keyof typeof en

const vi: Record<MessageKey, string> = {
  'meta.description': 'Luyện nghe, luyện nhạc với nhiều đoạn lặp A-B, đổi tốc độ giữ nguyên cao độ. Chạy hoàn toàn trên trình duyệt.',

  'header.open': 'Mở file',
  'header.library': 'Thư viện',
  'header.shortcuts': 'Phím tắt (?)',
  'header.theme': 'Giao diện: {name}',
  'header.language': 'Ngôn ngữ: {name}',
  'theme.light': 'Sáng',
  'theme.dark': 'Tối',
  'theme.system': 'Theo hệ thống',
  'app.decoding': 'Đang giải mã âm thanh…',
  'app.drop': 'Thả file âm thanh vào đây',
  'footer.madeWith': 'Được làm với',
  'footer.by': 'bởi {author}',
  'footer.source': 'Mã nguồn trên GitHub',

  'welcome.title1': 'Luyện từng đoạn,',
  'welcome.title2': 'đến khi thuộc.',
  'welcome.lead': 'Mở một file âm thanh, đánh dấu những đoạn khó, rồi lặp lại ở tốc độ chậm — dành cho luyện nhạc cụ, luyện nghe ngoại ngữ, chép lời, học hát.',
  'welcome.pick': 'Chọn hoặc kéo thả file âm thanh',
  'welcome.formats': 'MP3, WAV, M4A, AAC, OGG, FLAC, cả file video MP4/WebM',
  'welcome.f1.title': 'Nhiều đoạn A–B',
  'welcome.f1.text': 'Đánh dấu, đặt tên, chuyển nhanh bằng phím số',
  'welcome.f2.title': '0.1× – 2×',
  'welcome.f2.text': 'Giữ nguyên cao độ, âm thanh rõ cả khi rất chậm',
  'welcome.f3.title': 'Lặp chính xác',
  'welcome.f3.text': 'Lặp vô hạn, có khoảng nghỉ, tự tăng tốc dần',
  'welcome.f4.title': 'Riêng tư',
  'welcome.f4.text': 'File xử lý trên máy bạn, không tải lên đâu cả',
  'welcome.f5.title': 'Mốc thời gian',
  'welcome.f5.text': 'Đánh dấu đầu mỗi câu hỏi, nhảy tới bằng một phím',
  'welcome.f6.title': 'Tự lưu, chạy offline',
  'welcome.f6.text': 'Mở lại là có đủ đoạn lặp và mốc. Cài như ứng dụng, dùng được khi không có mạng',
  'welcome.recent': 'Gần đây',
  'welcome.recentEmpty': 'Các file bạn mở sẽ xuất hiện ở đây cùng với các đoạn lặp và mốc đã đánh dấu.',
  'welcome.saveAudio': 'Lưu cả file âm thanh trong trình duyệt để mở lại bằng một cú nhấp (chỉ trên máy này).',

  'recent.justNow': 'vừa xong',
  'recent.minutesAgo': '{n} phút trước',
  'recent.hoursAgo': '{n} giờ trước',
  'recent.daysAgo': '{n} ngày trước',
  'recent.loops': '{n} đoạn',
  'recent.markers': '{n} mốc',
  'recent.loopsOnly': 'chưa lưu âm thanh',
  'recent.reopen': 'Mở lại',
  'recent.noAudio': 'File gốc chưa được lưu — mở lại file từ máy để khôi phục các đoạn lặp và mốc',
  'recent.remove': 'Xoá khỏi thư viện (bao gồm các đoạn lặp và mốc đã lưu)',

  'wave.title': 'Sóng âm',
  'wave.hint': 'Kéo để tạo A–B · Kéo mép để chỉnh · Ctrl/⌘ + cuộn để zoom',
  'wave.zoomOut': 'Thu nhỏ (−)',
  'wave.zoomIn': 'Phóng to (+)',
  'wave.fit': 'Vừa khung (0)',
  'wave.fitLabel': 'Vừa khung',
  'wave.zoomSel': 'Zoom vào đoạn A–B (Z)',
  'wave.follow': 'Tự cuộn theo vị trí phát',
  'wave.draft': 'A–B chưa lưu',

  'transport.toStart': 'Về điểm A / đầu bài (Home)',
  'transport.back': 'Lùi 2 giây (←)',
  'transport.forward': 'Tiến 2 giây (→)',
  'transport.pause': 'Tạm dừng (Space)',
  'transport.play': 'Phát (Space)',
  'transport.loopCount': 'Số vòng đã lặp',
  'transport.round': 'Vòng {n}',
  'transport.loopToggle': 'Bật/tắt lặp A–B (L)',
  'transport.loopOn': 'Lặp: Bật',
  'transport.loopOff': 'Lặp: Tắt',
  'transport.length': 'Độ dài',
  'transport.editing': 'Đang sửa',
  'transport.save': 'Lưu đoạn',
  'transport.saveTitle': 'Lưu A–B thành đoạn mới (N)',
  'transport.clear': 'Bỏ chọn A–B (Esc)',

  'time.back': 'Lùi 10ms (Shift: 100ms, Alt: 1ms)',
  'time.forward': 'Tiến 10ms (Shift: 100ms, Alt: 1ms)',
  'time.capture': 'Đặt {label} tại vị trí hiện tại (phím {label})',

  'speed.title': 'Tốc độ & cao độ',
  'speed.slower': 'Chậm hơn 5% ([)',
  'speed.faster': 'Nhanh hơn 5% (])',
  'speed.pitchKept': 'giữ nguyên cao độ',
  'speed.rate': 'Tốc độ phát',
  'speed.pitch': 'Cao độ',
  'speed.pitchAria': 'Dịch cao độ (bán cung)',
  'speed.pitchReset': 'Về cao độ gốc',
  'speed.volume': 'Âm lượng',

  'practice.title': 'Luyện tập',
  'practice.gap': 'Nghỉ giữa các vòng lặp',
  'practice.gapNone': 'Liền mạch',
  'practice.gapHint': 'Khoảng nghỉ giúp bạn có thời gian lặp lại (shadowing) hoặc chuẩn bị trước vòng mới.',
  'practice.trainer': 'Tăng tốc dần',
  'practice.step': 'Tăng thêm',
  'practice.every': 'Sau mỗi',
  'practice.everyN': '{n} vòng',
  'practice.max': 'Đến tối đa',
  'practice.current': 'Hiện tại',
  'practice.target': 'mục tiêu',
  'practice.hint': 'Đặt tốc độ khởi đầu ở ô bên cạnh rồi bật lặp.',

  'loops.title': 'Đoạn lặp',
  'loops.import': 'Nhập đoạn lặp & mốc từ file JSON',
  'loops.export': 'Xuất đoạn lặp & mốc ra file JSON',
  'loops.empty': 'Chưa có đoạn lặp nào',
  'loops.step1a': 'Kéo chuột',
  'loops.step1b': 'trên sóng âm, hoặc nhấn',
  'loops.step1c': 'rồi',
  'loops.step1d': 'khi đang phát',
  'loops.step2a': 'Nhấn',
  'loops.step2b': 'hoặc nút',
  'loops.step2c': '',
  'loops.step3a': 'Đặt tên, rồi dùng',
  'loops.step3b': 'hoặc',
  'loops.step3c': 'để chuyển nhanh',
  'loops.pause': 'Tạm dừng',
  'loops.play': 'Phát đoạn này',
  'loops.rename': 'Đổi tên (nhấp đúp)',
  'loops.duplicate': 'Nhân bản',
  'loops.delete': 'Xoá (Delete)',
  'loops.color': 'Màu {c}',
  'loops.note': 'Ghi chú (lời bài, hợp âm, mẹo luyện…)',

  'markers.title': 'Mốc thời gian',
  'markers.tab': 'Mốc',
  'markers.hint': 'nhảy giữa các mốc',
  'markers.add': 'Thêm mốc tại vị trí hiện tại (M)',
  'markers.empty': 'Nhấn M khi đang nghe để đánh dấu một thời điểm — vd. đầu câu hỏi số 22 hoặc đầu câu trả lời.',
  'markers.jump': 'Nhảy tới mốc này',
  'markers.rename': 'Đổi tên (nhấp đúp)',
  'markers.setHere': 'Dời mốc về vị trí hiện tại',
  'markers.toNext': 'Tạo A–B từ mốc này đến mốc kế tiếp',
  'markers.delete': 'Xoá mốc',
  'markers.prev': 'Mốc trước (,)',
  'markers.next': 'Mốc sau (.)',

  'help.title': 'Phím tắt',
  'help.close': 'Đóng (Esc)',
  'help.g.play': 'Phát',
  'help.playPause': 'Phát / tạm dừng',
  'help.seek2': 'Lùi / tiến 2 giây',
  'help.seek01': 'Lùi / tiến 0.1 giây',
  'help.home': 'Về điểm A (hoặc đầu bài)',
  'help.rate': 'Giảm / tăng tốc độ 5%',
  'help.g.loops': 'A–B & đoạn lặp',
  'help.setA': 'Đặt điểm A tại vị trí hiện tại',
  'help.setB': 'Đặt điểm B tại vị trí hiện tại',
  'help.toggleLoop': 'Bật / tắt lặp',
  'help.save': 'Lưu A–B thành đoạn mới',
  'help.pick': 'Chọn nhanh đoạn thứ 1–9',
  'help.adjacent': 'Đoạn trước / sau',
  'help.delete': 'Xoá đoạn đang chọn',
  'help.clear': 'Bỏ chọn A–B',
  'help.g.markers': 'Mốc thời gian',
  'help.addMarker': 'Thêm mốc tại vị trí hiện tại',
  'help.jumpMarker': 'Nhảy tới mốc trước / sau',
  'help.g.wave': 'Sóng âm',
  'help.zoom': 'Phóng to / thu nhỏ',
  'help.fit': 'Vừa khung',
  'help.zoomSel': 'Zoom vào đoạn A–B',
  'help.scroll': 'cuộn',
  'help.zoomCursor': 'Zoom tại con trỏ',
  'help.drag': 'Kéo',
  'help.dragCreate': 'Tạo vùng A–B mới',
  'help.footer1': 'Ô thời gian A/B: nhập trực tiếp (vd',
  'help.footer2': '), nút −/+ chỉnh 10ms · giữ Shift = 100ms · giữ Alt = 1ms.',

  'toast.noSpace': 'Không đủ dung lượng để lưu file vào thư viện',
  'toast.restored': 'Đã khôi phục {n} đoạn lặp',
  'toast.decodeError': 'Không đọc được file âm thanh này. Hãy thử định dạng khác (mp3, wav, m4a, ogg, flac).',
  'toast.missingAudio': 'File gốc không còn trong thư viện. Hãy mở lại file từ máy — các đoạn lặp và mốc sẽ tự khôi phục.',
  'toast.needAB': 'Hãy đặt điểm A và B trước (phím A / B hoặc kéo trên sóng âm)',
  'toast.deleted': 'Đã xoá “{name}”',
  'toast.exported': 'Đã xuất {n} đoạn ra {file}',
  'toast.wrongTrack': 'File JSON được tạo cho “{name}”, không phải file đang mở',
  'toast.imported': 'Đã nhập {n} đoạn lặp',
  'toast.nothingNew': 'Không có đoạn mới nào để nhập',
  'toast.badJson': 'File JSON không hợp lệ',
  'toast.restoredMarkers': 'Đã khôi phục {n} mốc thời gian',
  'toast.markerAdded': 'Đã thêm “{name}” tại {time}',
  'toast.markerExists': '“{name}” đã ở vị trí này',
  'pwa.offlineReady': 'Ứng dụng đã sẵn sàng chạy offline',
  'pwa.needRefresh': 'Đã có phiên bản mới',
  'pwa.reload': 'Cập nhật',
  'pwa.dismiss': 'Đóng',
  'loop.defaultName': 'Đoạn {n}',
  'loop.copy': '{name} (bản sao)',
  'marker.defaultName': 'Mốc {n}',
}

const messages: Record<Locale, Record<MessageKey, string>> = { en, vi }

function loadLocale(): Locale {
  try {
    const v = JSON.parse(localStorage.getItem('abloop.locale') ?? 'null')
    if (LOCALES.includes(v)) return v
  } catch {
    /* ignore */
  }
  return 'en'
}

export const locale = ref<Locale>(loadLocale())

export function setLocale(l: Locale) {
  locale.value = l
  try {
    localStorage.setItem('abloop.locale', JSON.stringify(l))
  } catch {
    /* ignore */
  }
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  let msg = messages[locale.value][key] ?? en[key]
  // "singular|plural" — chọn theo params.n
  if (msg.includes('|')) {
    const [one, many] = msg.split('|')
    msg = params?.n === 1 ? one : many
  }
  return params ? msg.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : msg
}

watchEffect(() => {
  document.documentElement.lang = locale.value
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'))
})
