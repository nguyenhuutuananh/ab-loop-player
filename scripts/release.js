#!/usr/bin/env node

/**
 * AB Loop Player — quy trình phát hành phiên bản
 *
 * Usage:
 *   npm run release                 # Menu tương tác: chọn version, build, commit + tag + push
 *   npm run release:patch           # 1.0.0 -> 1.0.1 (sửa lỗi)
 *   npm run release:minor           # 1.0.0 -> 1.1.0 (tính năng mới)
 *   npm run release:major           # 1.0.0 -> 2.0.0 (thay đổi lớn)
 *   npm run release -- 1.2.3        # Đặt version cụ thể
 *   npm run release -- --push       # Không hỏi lại trước khi commit/tag/push
 *   npm run release -- --no-git     # Chỉ đổi version + build, không đụng tới Git
 *   npm run release -- --skip-build # Bỏ qua bước build (không khuyến khích)
 *
 * Sau khi tag `vX.Y.Z` được push:
 *   - Workflow "Deploy to GitHub Pages" triển khai bản mới (do có commit mới trên main)
 *   - Workflow "Release" tạo GitHub Release, nội dung sinh từ commit (scripts/release-notes.js)
 *   - App hiển thị số phiên bản ở footer và báo "Đã cập nhật lên vX.Y.Z" cho người dùng cũ
 */

import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { previousTag, renderNotes } from './release-notes.js'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkgPath = resolve(rootDir, 'package.json')
const lockPath = resolve(rootDir, 'package-lock.json')
const REPO_URL = 'https://github.com/nguyenhuutuananh/ab-loop-player'

const green = (t) => `\x1b[32m${t}\x1b[0m`
const yellow = (t) => `\x1b[33m${t}\x1b[0m`
const red = (t) => `\x1b[31m${t}\x1b[0m`
const cyan = (t) => `\x1b[36m${t}\x1b[0m`
const bold = (t) => `\x1b[1m${t}\x1b[0m`
const dim = (t) => `\x1b[2m${t}\x1b[0m`

function run(cmd) {
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' })
}
function git(cmd) {
  return execSync(`git ${cmd}`, { cwd: rootDir, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
}
function fail(msg) {
  console.error(red(`\n❌ ${msg}\n`))
  process.exit(1)
}

function bumpVersion(current, type) {
  if (/^\d+\.\d+\.\d+$/.test(type)) return type
  const parts = current.split('.').map(Number)
  if (parts.length !== 3 || parts.some(isNaN)) throw new Error(`Định dạng version không hợp lệ: ${current}`)
  let [major, minor, patch] = parts
  if (type === 'major') return `${major + 1}.0.0`
  if (type === 'minor') return `${major}.${minor + 1}.0`
  if (type === 'patch') return `${major}.${minor}.${patch + 1}`
  throw new Error(`Kiểu tăng version không hợp lệ: ${type}. Dùng: patch | minor | major | X.Y.Z`)
}

async function promptVersion(rl, current) {
  const v = (t) => bumpVersion(current, t)
  console.log(`📌 Phiên bản hiện tại: ${bold(yellow(`v${current}`))}\n`)
  console.log(bold('Chọn phiên bản phát hành:'))
  console.log(`  ${cyan('[1]')} Giữ nguyên        ➜  ${green(`v${current}`)}  ${dim('(phát hành lần đầu với version hiện tại)')}`)
  console.log(`  ${cyan('[2]')} Tăng Patch        ➜  ${green(`v${v('patch')}`)}  ${dim('(sửa lỗi)')}`)
  console.log(`  ${cyan('[3]')} Tăng Minor        ➜  ${green(`v${v('minor')}`)}  ${dim('(tính năng mới)')}`)
  console.log(`  ${cyan('[4]')} Tăng Major        ➜  ${green(`v${v('major')}`)}  ${dim('(thay đổi lớn, không tương thích)')}`)
  console.log(`  ${cyan('[5]')} Tự nhập X.Y.Z`)
  console.log(`  ${cyan('[0]')} Huỷ`)

  while (true) {
    const a = (await rl.question(`\n👉 ${bold('Lựa chọn')} [0-5, Enter = 3]: `)).trim().toLowerCase()
    if (a === '1') return current
    if (a === '2' || a === 'patch') return v('patch')
    if (a === '' || a === '3' || a === 'minor') return v('minor')
    if (a === '4' || a === 'major') return v('major')
    if (a === '5') {
      while (true) {
        const custom = (await rl.question(`👉 Nhập phiên bản (vd. ${v('patch')}): `)).trim()
        if (/^\d+\.\d+\.\d+$/.test(custom)) return custom
        console.log(red('Định dạng phải là X.Y.Z'))
      }
    }
    if (a === '0' || a === 'q') return null
    console.log(red('Lựa chọn không hợp lệ.'))
  }
}

async function confirm(rl, question, def = true) {
  if (!rl) return def
  const a = (await rl.question(`\n👉 ${bold(question)} ${def ? '[Y/n]' : '[y/N]'}: `)).trim().toLowerCase()
  return a === '' ? def : a === 'y' || a === 'yes'
}

async function main() {
  console.log(bold(cyan('\n🚀 AB Loop Player — Phát hành phiên bản mới\n')))

  const args = process.argv.slice(2)
  const skipBuild = args.includes('--skip-build')
  const skipGit = args.includes('--no-git')
  const forcePush = args.includes('--push')
  const bumpArg = args.find((a) => !a.startsWith('-'))
  const interactive = input.isTTY && !process.env.CI
  const rl = interactive ? readline.createInterface({ input, output }) : null

  try {
    // 1. Kiểm tra Git: phải ở main, cây làm việc sạch
    let branch = ''
    if (!skipGit) {
      branch = git('branch --show-current')
      if (branch !== 'main') fail(`Chỉ phát hành từ nhánh main (đang ở '${branch || 'detached HEAD'}'). Dùng --no-git nếu chỉ muốn build thử.`)
      if (git('status --porcelain')) fail('Còn thay đổi chưa commit. Hãy commit hoặc stash trước khi phát hành.')
      let behind = '0'
      try {
        git('fetch origin main --tags')
        behind = git('rev-list --count HEAD..origin/main')
      } catch {
        console.log(yellow('⚠️  Không fetch được origin, bỏ qua bước so sánh với remote.'))
      }
      if (behind !== '0') fail('Nhánh main ở local đang đi sau origin/main. Hãy `git pull` trước.')
    }

    // 2. Xem trước nội dung sẽ phát hành
    const lastTag = previousTag('HEAD')
    console.log(bold(`📝 Thay đổi kể từ ${lastTag || 'đầu dự án'}:\n`))
    console.log(renderNotes({ from: lastTag, to: 'HEAD' }).replace(/ \(\[[0-9a-f]{7}\]\([^)]*\)\)/g, ''))
    console.log()

    // 3. Chọn phiên bản
    const pkgRaw = readFileSync(pkgPath, 'utf-8')
    const lockRaw = existsSync(lockPath) ? readFileSync(lockPath, 'utf-8') : null
    const pkg = JSON.parse(pkgRaw)
    const current = pkg.version
    let next = bumpArg ? bumpVersion(current, bumpArg) : rl ? await promptVersion(rl, current) : current
    if (!next) {
      console.log(yellow('\n👋 Đã huỷ.\n'))
      return
    }
    const tag = `v${next}`
    if (!skipGit && git(`tag -l "${tag}"`)) fail(`Tag ${tag} đã tồn tại. Hãy chọn phiên bản cao hơn.`)

    const restore = () => {
      writeFileSync(pkgPath, pkgRaw)
      if (lockRaw !== null) writeFileSync(lockPath, lockRaw)
    }
    if (next !== current) {
      console.log(`\n📦 Nâng phiên bản: ${yellow(current)} ➜ ${green(next)}`)
      pkg.version = next
      writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
      if (lockRaw !== null) {
        const lock = JSON.parse(lockRaw)
        lock.version = next
        if (lock.packages?.['']) lock.packages[''].version = next
        writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n')
      }
    } else {
      console.log(`\n📦 Phát hành với phiên bản hiện tại: ${green(tag)}`)
    }

    // 4. Typecheck + build (npm run build đã gồm vue-tsc)
    if (!skipBuild) {
      console.log(`\n🏗️  ${bold('Typecheck & build production...')}`)
      try {
        run('npm run build')
      } catch {
        restore()
        fail('Build thất bại — đã khôi phục package.json. Sửa lỗi rồi chạy lại.')
      }
      console.log(green('   ✓ Build thành công.'))
    }

    if (skipGit) {
      console.log(green(`\n🎉 Đã chuẩn bị ${tag} (không thao tác Git).\n`))
      return
    }

    // 5. Commit + tag + push
    const proceed = forcePush || (await confirm(rl, `Commit "chore(release): ${tag}", tạo tag ${tag} và push lên GitHub?`))
    if (!proceed) {
      restore()
      console.log(yellow('\nℹ️  Đã huỷ, package.json được giữ nguyên như trước.\n'))
      return
    }

    if (next !== current) {
      run(`git add package.json${lockRaw !== null ? ' package-lock.json' : ''}`)
      run(`git commit -m "chore(release): ${tag}"`)
    }
    run(`git tag -a "${tag}" -m "Release ${tag}"`)
    run('git push origin main')
    run(`git push origin "${tag}"`)

    console.log(green(`\n🎉 Đã phát hành ${bold(tag)}!`))
    console.log('─'.repeat(60))
    console.log(`  🚀 GitHub Pages sẽ tự triển khai bản mới sau vài phút.`)
    console.log(`  📋 GitHub Release được tạo tự động từ commit.`)
    console.log(`  🔗 ${cyan(`${REPO_URL}/actions`)}`)
    console.log(`  📥 ${cyan(`${REPO_URL}/releases/tag/${tag}`)}`)
    console.log('─'.repeat(60) + '\n')
  } finally {
    rl?.close()
  }
}

main().catch((err) => fail(`Lỗi không xác định: ${err.message}`))
