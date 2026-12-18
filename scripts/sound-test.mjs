import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function(dest,...args) {
      if (dest instanceof AudioDestinationNode) {
        const meter = this.context.createAnalyser()
        connect.call(this,meter)
        const data = new Float32Array(meter.fftSize)
        window.ctx = this.context
        window.peak = () => {
          meter.getFloatTimeDomainData(data)
          return data.reduce((max,v) => Math.max(max,Math.abs(v)),0)
        }
      }
      return connect.call(this,dest,...args)
    }
    window.taps = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (!this.loop) window.taps++
      return start.apply(this,args)
    }
  })
  await page.goto(process.argv[2] || 'http://localhost:4193')
  await page.waitForSelector('[data-ready]')
  const sound = page.locator('#sound')
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  assert.equal(await page.evaluate(() => !!window.ctx),false)
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight),9000)
  await sound.click()
  await page.waitForTimeout(400)
  assert.equal(await sound.getAttribute('aria-pressed'),'true')
  const sweep = async (from,to,ms) => page.evaluate(async ([from,to,ms]) => {
    const top = document.documentElement.scrollHeight - innerHeight
    const before = window.taps
    let max = 0
    const start = performance.now()
    for (;;) {
      await new Promise(requestAnimationFrame)
      const t = Math.min(1,(performance.now()-start)/ms)
      scrollTo(0,Math.round((from+(to-from)*t)*top))
      max = Math.max(max,window.peak())
      if (t === 1) break
    }
    await new Promise(resolve => setTimeout(resolve,420))
    return {max, idle:window.peak(), taps:window.taps-before}
  },[from,to,ms])
  for (const [stage,from,to] of [['rail',0,.055],['lift',.08,.095],['pencil',.205,.221],
      ['mallet',.36,.45],['reverse',.45,.36],['gouge',.556,.578],['detail',.755,.768],['polish',.91,.98]]) {
    const result = await sweep(from,to,stage==='mallet' || stage==='reverse' ? 1500 : 540)
    console.log(stage,result)
    assert.equal(result.idle,0)
    if (stage==='lift') assert.equal(result.max,0)
    else assert.ok(result.max > .005 && result.max < 1)
    if (stage==='mallet' || stage==='reverse') assert.ok(result.taps >= 3)
    else assert.equal(result.taps,0)
  }
  await sound.click()
  await page.waitForTimeout(120)
  assert.equal(await page.evaluate(()=>window.ctx.state),'closed')
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  for (const width of [320,360,390,426,768,810]) {
    await page.setViewportSize({width,height:844})
    assert.ok(await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('header > button'),b=>b.getBoundingClientRect())
      return buttons.every((r,i)=> r.width>=44 && r.right<=innerWidth && (!i || r.left>=buttons[i-1].right-.1))
    }), 'Header targets at '+width)
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
