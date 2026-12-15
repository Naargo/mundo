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
await browser.close()
