// Robi zrzuty ekranu i nagranie do README (Playwright, widok iPhone'a).
// Użycie: npm run build && npm run preview, a w drugim terminalu: node scripts/screenshots.mjs
import { chromium, devices } from 'playwright'
import { execSync } from 'node:child_process'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'

const URL = process.argv[2] ?? 'http://localhost:4173/'
const OUT = 'docs'
mkdirSync(OUT, { recursive: true })
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 }
const browser = await chromium.launch()

async function loadDemo(page) {
  await page.goto(URL)
  await page.getByRole('button', { name: 'Ustawienia' }).click()
  await page.getByRole('button', { name: 'Wczytaj demo' }).click()
  await page.getByRole('button', { name: 'Zastąpi historię' }).click()
  await page.getByRole('button', { name: 'Trening' }).click()
}

// --- zrzuty ekranu ---
for (const scheme of ['dark', 'light']) {
  const ctx = await browser.newContext({ ...phone, colorScheme: scheme })
  const page = await ctx.newPage()
  await loadDemo(page)
  const shot = async (name) => {
    await page.waitForTimeout(800) // animacje wejścia ekranu
    await page.screenshot({ path: `${OUT}/${name}-${scheme}.png` })
  }

  await shot('days')
  await page.getByRole('button', { name: 'Zacznij' }).first().click()
  await page.getByRole('button', { name: 'Seria 1 zrobiona' }).first().click()
  await page.getByRole('button', { name: 'Seria 2 zrobiona' }).first().click()
  await page.waitForTimeout(1200)
  await shot('workout')
  await page.getByRole('button', { name: 'Zamknij timer' }).click()
  await page.getByRole('button', { name: 'Postępy' }).click()
  await page.waitForTimeout(2000) // animacja wykresu
  await shot('progress')
  await page.getByRole('button', { name: 'Historia' }).click()
  await page.getByRole('button', { name: /Dzień A/ }).first().click()
  await shot('history')
  await page.getByRole('button', { name: 'Plan', exact: true }).click()
  await page.getByRole('button', { name: /Wiosłowanie hantlem/ }).first().click()
  await shot('plan')
  await ctx.close()
}

// --- nagranie zapisu treningu -> GIF ---
const videoDir = '/tmp/liftnote-video'
rmSync(videoDir, { recursive: true, force: true })
const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: 'dark', recordVideo: { dir: videoDir, size: { width: 390, height: 844 } } })
const page = await ctx.newPage()
await loadDemo(page)
const pause = (ms = 700) => page.waitForTimeout(ms)
await pause(900)
await page.getByRole('button', { name: 'Zacznij' }).first().click()
await pause()
await page.getByRole('button', { name: 'Seria 1 ciężar więcej' }).first().click()
await pause(500)
for (const n of [1, 2, 3]) {
  await page.getByRole('button', { name: `Seria ${n} zrobiona` }).first().click()
  await pause(n === 1 ? 1800 : 900)
}
await page.getByRole('button', { name: 'Zamknij timer' }).click()
await pause(400)
await page.getByRole('button', { name: 'Zakończ trening' }).scrollIntoViewIfNeeded()
await pause(600)
await page.getByRole('button', { name: 'Zakończ trening' }).click()
await pause(2500)
await ctx.close()

const video = readdirSync(videoDir).find((f) => f.endsWith('.webm'))
renameSync(`${videoDir}/${video}`, `${videoDir}/demo.webm`)
execSync(
  `ffmpeg -y -loglevel error -ss 1.2 -i ${videoDir}/demo.webm -vf "fps=12,scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" ${OUT}/demo.gif`,
)
await browser.close()
console.log('Gotowe: docs/*.png i docs/demo.gif')
