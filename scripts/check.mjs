// The project looks at itself: secrets, broken links between the parts, missing translations, dead or doubled code.
//   npm run check          everything below, plus the logic tests
//   npm run check -- --quick   only this file, without the tests
// It also runs before every build, so GitHub stops a bad push and writes the reason on the run's page.
// Errors stop the build. Warnings are for a person or an AI to read and decide. Rules are explained in AGENTS.md.
import { execSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'))
const quick = process.argv.includes('--quick')
const errors = [], warnings = []
const err = (rule, where, why) => errors.push([rule, where, why])
const warn = (rule, where, why) => warnings.push([rule, where, why])
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const walk = (dir, keep) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = dir + '/' + e.name
  return e.isDirectory() ? (['node_modules', 'build', '.gradle', 'dist'].includes(e.name) ? [] : walk(p, keep)) : keep.test(e.name) ? [p] : []
}) : [])
const lineOf = (text, i) => text.slice(0, i).split('\n').length

const src = walk('src', /\.(js|jsx)$/).map(f => ({ f, s: read(f) }))
const all = src.map(x => x.s).join('\n')
const JAVA = 'android/app/src/main/java/app/web/bhakti_khata'
const java = walk(JAVA, /\.java$/).map(f => ({ f, s: read(f) }))

/* 1. Nothing secret in git. The Firebase web key in src/config.js is public by design; everything else is not. */
let tracked = []
try { tracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean) } catch { warn('secrets', 'git', 'git is not available here, so tracked files were not checked') }
for (const f of tracked) {
  if (/(service-account.*\.json|\.keystore|\.jks|signing-key-info|github-secrets|\.env$|\.pem$|\.p12$)/i.test(f) || f.startsWith('android-package/')) err('secrets', f, 'this file must never be in git: remove it with "git rm --cached", and replace the key it holds')
  if (!/\.(js|jsx|mjs|json|md|toml|ya?ml|html|txt|gradle|xml|java|properties|css|webmanifest)$/i.test(f) || !fs.existsSync(f)) continue
  const s = read(f)
  for (const [re, what] of [[/-----BEGIN (RSA |EC )?PRIVATE KEY-----\\?n?[A-Za-z0-9+/]{20}/, 'a private key'], [/"private_key_id"\s*:\s*"[0-9a-f]{20}/, 'a service account'], [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'a GitHub token'], [/\bAIza[0-9A-Za-z_-]{35}/, 'a Google API key']])
    if (re.test(s) && !(what === 'a Google API key' && f === 'src/config.js')) err('secrets', f, `contains ${what}`)
}

/* 2. The app and its Android side must agree: every call has a method, and the other way round. */
const plugin = java.find(x => x.f.endsWith('BhaktiNativePlugin.java'))
if (plugin) {
  const has = new Set([...plugin.s.matchAll(/@PluginMethod[^{]*?public void (\w+)\(/g)].map(m => m[1]))
  const native = read('src/lib/native.js'), used = new Set([...native.matchAll(/\bN\.(\w+)\(/g)].map(m => m[1]).filter(n => n !== 'addListener'))
  for (const n of used) if (!has.has(n)) err('bridge', 'src/lib/native.js', `calls ${n}(), which BhaktiNativePlugin.java does not have`)
  for (const n of has) if (!used.has(n)) warn('bridge', plugin.f, `${n}() is never called from src/lib/native.js`)
  const words = new Set([...native.matchAll(/(\w+): '/g)].map(m => m[1]).concat('lostIdle', 'lostRunning'))
  for (const { f, s } of java) for (const m of s.matchAll(/Store\.text\([^,]+, "(\w+)"/g)) if (!words.has(m[1])) err('bridge', f, `shows the word "${m[1]}", which src/lib/native.js does not send`)
  const manifest = read('android/app/src/main/AndroidManifest.xml')
  for (const m of manifest.matchAll(/android:name="\.([A-Z][\w$]*)"/g)) { const [file, inner] = m[1].split('$'); const j = java.find(x => x.f.endsWith(`/${file}.java`)); if (!j || (inner && !j.s.includes(`class ${inner} `))) err('bridge', 'AndroidManifest.xml', `names ${m[1]}, which does not exist`) }
}

/* 3. Every sentence in three languages. */
for (const { f, s } of src) for (const m of s.matchAll(/\{\s*en:\s*(?=['"`])/g)) {
  let depth = 0, q = null, i = m.index
  for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null } else if ('\'"`'.includes(c)) q = c; else if (c === '{') depth++; else if (c === '}' && !--depth) break }
  const part = s.slice(m.index, i + 1)
  for (const l of ['hi', 'hg']) if (!new RegExp(`\\b${l}:\\s*`).test(part)) err('languages', `${f}:${lineOf(s, m.index)}`, `no "${l}" for ${part.slice(0, 60)}…`)
}

/* 4. Decisions that must not come back by accident (docs/DECISIONS.md says why). */
for (const { f, s } of src) {
  if (/mediaSession|new Audio\(|<audio/.test(s.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''))) err('decision', f, 'plays through a media element or media session: that puts a song-like card in the notification panel, which was removed. Use Web Audio (src/lib/song.js)')
  if (!/lib\/(store|notify)\.js$/.test(f) && /from 'firebase|import\('firebase/.test(s)) err('decision', f, 'talks to Firebase directly: go through src/lib/store.js, so the demo and the Android app keep working')
  if (!f.endsWith('lib/native.js') && /registerPlugin\(/.test(s)) err('decision', f, 'talks to Android directly: go through src/lib/native.js')
  if (/dangerouslySetInnerHTML/.test(s)) err('decision', f, 'puts raw HTML on the page')
}
if (fs.existsSync('android/app/build.gradle')) {
  if (/versionName\s+["']/.test(read('android/app/build.gradle'))) err('decision', 'android/app/build.gradle', 'has the version number in it: keep it in android/version.txt, or GitHub throws its download cache away')
  if (!/^\d+\.\d+\.\d+\s*$/.test(read('android/version.txt'))) err('decision', 'android/version.txt', 'must hold one version such as 3.2.1')
}

/* 5. The record is kept up to date with the app. */
const version = read('src/lib/version.js').match(/APP_VERSION = '([^']+)'/)?.[1]
const history = fs.existsSync('docs/HISTORY.md') ? read('docs/HISTORY.md') : ''
if (!history.includes(version)) err('record', 'docs/HISTORY.md', `says nothing about version ${version}: add what changed and why`)
const apk = fs.existsSync('android/version.txt') ? read('android/version.txt').trim() : ''
if (apk && !history.includes(apk)) err('record', 'docs/HISTORY.md', `says nothing about Android version ${apk}`)
const map = fs.existsSync('docs/FEATURES.md') ? read('docs/FEATURES.md') : ''
for (const { f } of [...src, ...java]) if (!map.includes(path.basename(f))) warn('record', f, 'is not named in docs/FEATURES.md')
for (const m of map.matchAll(/`([\w.-]+\.(?:jsx?|java|mjs))`/g)) if (![...src, ...java].some(x => path.basename(x.f) === m[1]) && !walk('.', /\.(js|mjs)$/).some(x => x.endsWith('/' + m[1]))) warn('record', 'docs/FEATURES.md', `names ${m[1]}, which does not exist`)

/* 6. Dead and doubled code. */
const names = new Map()
for (const { f, s } of src) for (const m of s.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)) {
  const uses = src.reduce((n, x) => n + [...x.s.matchAll(new RegExp(`\\b${m[1]}\\b`, 'g'))].length, 0)
  if (uses < 2) warn('unused', `${f}:${lineOf(s, m.index)}`, `${m[1]} is exported and never used`)
}
for (const { f, s } of src) for (const m of s.matchAll(/^(?:export )?(?:async )?(?:function (\w+)|const (\w+) = (?:async )?\(?[\w\s,{}=]*\)? =>)/gm)) { const n = m[1] || m[2]; if (n.length > 3) names.set(n, [...(names.get(n) || []), f]) }
for (const [n, fs_] of names) if (new Set(fs_).size > 1) warn('doubled', [...new Set(fs_)].join(', '), `each has its own ${n}(): one shared function is enough, unless they really differ`)
for (const { f, s } of src) if (f !== 'src/main.jsx' && !src.some(x => x.f !== f && x.s.includes('/' + path.basename(f)))) { void s; warn('unused', f, 'is imported by nothing') }

/* 7. Weight. */
for (const f of [...walk('src/assets', /./), ...walk('public', /./).filter(x => !x.includes('/store/'))]) { const kb = Math.round(fs.statSync(f).size / 1024); if (kb > 1000) warn('weight', f, `${kb} KB: every phone downloads this`) }

const gh = process.env.GITHUB_ACTIONS
const show = (list, mark) => list.forEach(([r, w, y]) => console.log(gh ? `::${mark === '✗' ? 'error' : 'warning'}::[${r}] ${w}: ${y}` : `${mark} [${r}] ${w}\n    ${y}`))
show(warnings, '•'); show(errors, '✗')
console.log(errors.length ? `\n${errors.length} error(s), ${warnings.length} warning(s)` : `Self-check passed, ${warnings.length} warning(s)`)
if (errors.length) process.exit(1)
if (!quick) for (const t of ['tests/core.test.mjs', 'worker/test/logic.test.mjs']) { const r = spawnSync(process.execPath, [t], { stdio: 'inherit' }); if (r.status) process.exit(r.status) }
