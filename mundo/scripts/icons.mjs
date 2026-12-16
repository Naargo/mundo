// Renders public/icon.svg into the PWA icons with the preinstalled Chromium.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import { readFileSync } from 'node:fs'
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8')
const browser = await chromium.launch()
const page = await browser.newPage()
const out = (f) => new URL(`../public/icons/${f}`, import.meta.url).pathname
for (const [size, file, pad, round] of [[192, 'icon-192.png', 0, 0.22], [512, 'icon-512.png', 0, 0.22], [512, 'icon-maskable-512.png', 0, 0], [180, 'apple-touch-icon.png', 0, 0], [64, 'favicon.png', 0, 0.22]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0;background:transparent}div{width:${size}px;height:${size}px;border-radius:${round * size}px;overflow:hidden}svg{width:100%;height:100%;display:block}</style><div>${svg}</div>`)
  await page.screenshot({ path: out(file), omitBackground: true })
}
// Android's status-bar badge for notifications (push-sw.js): the bubble alone, white on clear.
const badge = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 110 392 380"><path d="M120 150h272a40 40 0 0 1 40 40v120a40 40 0 0 1-40 40H230l-78 58v-58h-32a40 40 0 0 1-40-40V190a40 40 0 0 1 40-40z" fill="#fff"/></svg>'
await page.setViewportSize({ width: 72, height: 72 })
await page.setContent(`<style>body{margin:0;background:transparent}svg{width:72px;height:72px;display:block}</style>${badge}`)
await page.screenshot({ path: out('badge-72.png'), omitBackground: true })
await browser.close()
