#!/usr/bin/env node

/**
 * Sinh release notes (Markdown) từ các commit theo chuẩn Conventional Commits
 * giữa tag trước đó và tag/ref hiện tại.
 *
 * Usage:
 *   node scripts/release-notes.js                # từ tag gần nhất đến HEAD
 *   node scripts/release-notes.js v1.1.0         # từ tag trước v1.1.0 đến v1.1.0
 *   node scripts/release-notes.js v1.1.0 > notes.md
 *
 * Dự án push thẳng lên main (không qua PR) nên `generate_release_notes` của GitHub
 * gần như trống, vì vậy ta tự gom commit theo loại.
 */

import { execSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const REPO_URL = 'https://github.com/nguyenhuutuananh/ab-loop-player'

const SECTIONS = [
  { types: ['feat'], title: '✨ Features' },
  { types: ['fix'], title: '🐛 Bug fixes' },
  { types: ['perf'], title: '⚡ Performance' },
  { types: ['refactor', 'style'], title: '♻️ Improvements' },
  { types: ['docs'], title: '📝 Documentation' },
]
// Không đưa vào release notes
const HIDDEN = new Set(['chore', 'ci', 'build', 'test'])

const git = (cmd) =>
  execSync(`git ${cmd}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

function tryGit(cmd) {
  try {
    return git(cmd)
  } catch {
    return ''
  }
}

/** Tag phát hành ngay trước `ref` (bỏ qua chính nó), rỗng nếu chưa có */
export function previousTag(ref = 'HEAD') {
  const isTag = Boolean(tryGit(`tag -l "${ref}"`))
  const base = isTag ? `${ref}^` : ref
  return tryGit(`describe --tags --abbrev=0 --match "v[0-9]*" ${base}`)
}

export function collectCommits(from, to = 'HEAD') {
  const range = from ? `${from}..${to}` : to
  const raw = tryGit(`log ${range} --no-merges --format=%H%x1f%s%x1e`)
  return raw
    .split('\x1e')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const [hash, subject] = line.split('\x1f')
      const m = /^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/.exec(subject)
      return m
        ? { hash, type: m[1].toLowerCase(), scope: m[2] || '', breaking: Boolean(m[3]), text: m[4] }
        : { hash, type: 'other', scope: '', breaking: false, text: subject }
    })
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export function renderNotes({ from, to = 'HEAD', toLabel = to }) {
  const commits = collectCommits(from, to).filter(
    (c) => !HIDDEN.has(c.type) && !/^chore\(release\)/.test(c.text),
  )
  const line = (c) =>
    `- ${c.scope ? `**${c.scope}:** ` : ''}${capitalize(c.text)} ([${c.hash.slice(0, 7)}](${REPO_URL}/commit/${c.hash}))`

  const out = []
  const breaking = commits.filter((c) => c.breaking)
  if (breaking.length) out.push('### ⚠️ Breaking changes', ...breaking.map(line), '')

  const known = new Set(SECTIONS.flatMap((s) => s.types))
  for (const s of SECTIONS) {
    const items = commits.filter((c) => s.types.includes(c.type))
    if (items.length) out.push(`### ${s.title}`, ...items.map(line), '')
  }
  const others = commits.filter((c) => !known.has(c.type))
  if (others.length) out.push('### Other changes', ...others.map(line), '')

  if (!out.length) out.push('_No user-facing changes._', '')
  if (from) out.push(`**Full changelog:** ${REPO_URL}/compare/${from}...${toLabel}`)
  else out.push(`**Full history:** ${REPO_URL}/commits/${toLabel}`)
  return out.join('\n')
}

// Chạy trực tiếp từ dòng lệnh
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const to = process.argv[2] || 'HEAD'
  console.log(renderNotes({ from: previousTag(to), to, toLabel: to }))
}
