import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'

// Run with a local Vite server after changing the pattern or shader.
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  page.on('pageerror', console.error)
  await page.goto((process.argv[2] || 'http://localhost:5187') + '/material.html?pattern')
  await page.waitForSelector('#polish')
  await mkdir('public/panels', { recursive: true })
  const timings = await page.evaluate(async () => {
    const { generate } = await import('/src/textures/generate.ts')
    const t = performance.now()
    const maps = generate()
    return [maps.width, maps.height, performance.now() - t]
  })
  console.log('Map width, height, generation ms', timings)
  const files = []
  for (const [i, p] of [0, .18, .35, .55, .75, .88, 1].entries()) {
    const url = await page.evaluate(async p => {
      const { setProgress } = await import('/src/core/contract.ts')
      const state = {}
      setProgress(state, p)
      for (const key of ['progress','sketch','rough','deep','detail','polish','x']) {
        const slider = document.getElementById(key)
        slider.value = key === 'x' ? (p === .18 ? -.9 : -2) : state[key]
        slider.dispatchEvent(new Event('input'))
      }
      const still = document.createElement('canvas')
      still.width = 960
      still.height = 640
      still.getContext('2d').drawImage(document.querySelector('canvas'),0,0,960,640)
      return still.toDataURL('image/webp', .8)
    }, p)
    const buffer = Buffer.from(url.split(',')[1], 'base64')
    console.log(i, buffer.length)
    files.push(buffer)
  }
  await Promise.all(files.map((buffer,i) => writeFile('public/panels/' + i + '.webp', buffer)))
} finally {
  await browser.close()
}


