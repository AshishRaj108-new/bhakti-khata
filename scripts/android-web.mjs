// Builds the web part and copies it into the Android project (what `npx cap sync android` does, on any Node).
// Usage: node scripts/android-web.mjs   then   cd android && ./gradlew assembleRelease
import { execSync } from 'node:child_process'
import fs from 'node:fs'
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
process.chdir(root)
execSync('npx vite build', { stdio: 'inherit' })
const assets = 'android/app/src/main/assets'
fs.rmSync(`${assets}/public`, { recursive: true, force: true })
fs.cpSync('dist', `${assets}/public`, { recursive: true, filter: f => !/[\\/](store|\.well-known)([\\/]|$)|og\.jpg$|[\\/]sw\.js$/.test(f) })
fs.writeFileSync(`${assets}/public/cordova.js`, ''); fs.writeFileSync(`${assets}/public/cordova_plugins.js`, '')
fs.copyFileSync('capacitor.config.json', `${assets}/capacitor.config.json`)
if (!fs.existsSync(`${assets}/capacitor.plugins.json`)) fs.writeFileSync(`${assets}/capacitor.plugins.json`, '[]')
