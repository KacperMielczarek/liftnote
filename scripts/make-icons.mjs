// Generuje ikony PNG aplikacji z pliku public/favicon.svg (uruchamiane raz, ręcznie).
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const svg = readFileSync('public/favicon.svg', 'utf8')
const browser = await chromium.launch()
const page = await browser.newPage()

async function render(size, file, padding = 0) {
  await page.setViewportSize({ width: size, height: size })
  const inner = size - padding * 2
  // wersja "maskable" ma tło na całej powierzchni i znak bliżej środka
  await page.setContent(`<body style="margin:0;background:#0b0b0f;display:grid;place-items:center;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body>`)
  await page.screenshot({ path: `public/${file}`, omitBackground: padding === 0 })
}

await render(192, 'icon-192.png')
await render(512, 'icon-512.png')
await render(512, 'icon-maskable-512.png', 60)
await render(180, 'apple-touch-icon.png')
await browser.close()
console.log('Ikony gotowe')
