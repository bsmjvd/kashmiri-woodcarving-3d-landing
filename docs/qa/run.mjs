import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { once } from 'node:events'

const url = process.argv[2] || 'http://localhost:4193'
const file = name => new URL(name, import.meta.url)
const browser = await chromium.launch({ channel:'chrome' })
const results = { chrome: browser.version(), errors: [], screenshots: [] }
async function open(width, height, options = {}, webgl = true) {
  const p = await browser.newPage({ viewport: { width, height }, ...options })
  p.on('console', m => {
    if (['warning', 'error'].includes(m.type())) results.errors.push(m.text())
  })
  p.on('pageerror', e => results.errors.push(e.message))
  if (!webgl) await p.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl2' ? null : context.call(this, type, ...args)
    }
  })
  await p.goto(url)
  await p.waitForSelector('[data-ready="true"]', {timeout:10000})
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(550)
  return p
}

async function trace() {
  const page = await open(2560,1440)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Tracing.start', {categories:'devtools.timeline,blink.user_timing,benchmark', transferMode:'ReturnAsStream', streamCompression:'gzip'})
  results.scroll = await page.evaluate(async () => {
    const gl = document.getElementById('scene').getContext('webgl2')
    const gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const longTasks = [], intervals = []
    const obs = new PerformanceObserver(list => {
      for(const e of list.getEntries()) if (e.duration>50) longTasks.push({start:e.startTime,duration:e.duration})
    })
    obs.observe({type:'longtask'})
    const max = document.documentElement.scrollHeight - innerHeight
    let start, prev, end
    await new Promise(resolve => {
      function frame(t) {
        if (!start) { start = t; performance.mark('scroll-start') }
        if (prev) intervals.push(t-prev)
        prev = t
        scrollTo(0, max*Math.min(1, (t-start)/6000))
        if(t-start < 6000) requestAnimationFrame(frame)
        else { end = t; performance.mark('scroll-end'); resolve() }
      }
      requestAnimationFrame(frame)
    })
    await new Promise(resolve=>setTimeout(resolve,120))
    obs.disconnect()
    return {gpu, max, finalY:scrollY, durationMs:end-start, intervals:intervals.length,
      fps:1000*intervals.length/(end-start), worstIntervalMs:Math.max(...intervals),
      p95IntervalMs:intervals.sort((a,b)=>a-b)[Math.floor(.95*intervals.length)],longTasks}
  })
  console.log('Trace',results.scroll)
  const done = once(cdp,'Tracing.tracingComplete')
  await cdp.send('Tracing.end')
  const [{stream}] = await done
  const chunks = []
  for (;;) {
    const {data,base64Encoded,eof} = await cdp.send('IO.read',{handle:stream})
    chunks.push(Buffer.from(data, base64Encoded?'base64':'utf8'))
    if(eof) break
  }
  await cdp.send('IO.close',{handle:stream})
  await writeFile(file('scroll.json.gz'),Buffer.concat(chunks))
  await page.close()
}

async function matrix(width,height) {
  const p = await open(width,height,{isMobile:width===390,hasTouch:width===390})
  const hide = await p.addStyleTag({content:'main,header,footer,#scene{visibility:hidden!important}'})
  const background = await p.screenshot()
  await hide.evaluate(el=>el.remove())
  const contrast = await p.evaluate(async encoded => {
    const img = new Image()
    img.src='data:image/png;base64,'+encoded
    await img.decode()
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.canvas.width = img.width; ctx.canvas.height=img.height
    ctx.drawImage(img,0,0)
    const pixels = ctx.getImageData(0,0,img.width,img.height).data
    function lin(n) {
      const u = n/255
      return u<=.04045 ? u/12.92 : ((u+.055)/1.055)**2.4
    }
    const y = (r,g,b) => .2126*lin(r)+.7152*lin(g)+.0722*lin(b)
    let peak=0
    for(let i=0;i<pixels.length;i+=4) peak=Math.max(peak,y(pixels[i],pixels[i+1],pixels[i+2]))
    const ratios={}
    for(const sel of ['#home','h1','em','section .label','p','.position','#chapters','#step']) {
      const color=getComputedStyle(document.querySelector(sel)).color
      ratios[sel]=(y(...color.match(/\d+/g).map(Number))+.05)/(peak+.05)
    }
    return {peak,ratios}
  },background.toString('base64'))
  results['contrast'+width] = contrast
  const chapters = [0,15,30,45,65,80,100]
  for(const [i,percent] of chapters.entries()){
    await p.evaluate(n=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*n/100)),percent)
    await p.waitForTimeout(460)
    const state = await p.evaluate(()=>({
      chapter:Number(document.querySelector('.position span').textContent),
      heading:document.querySelector('section:not([hidden]) :is(h1,h2)').textContent,
      scrollY, webgl:!!document.querySelector('canvas#scene'), touch:matchMedia('(pointer:coarse)').matches,
    }))
    assert.equal(state.chapter,i+1)
    assert.equal(state.webgl,true)
    const name=width+'x'+height+'-'+String(percent).padStart(3,'0')+'.png'
    await p.screenshot({path:file(name).pathname.replace(/^\/(.:)/,'$1')})
    results.screenshots.push({name,...state})
  }
  if(width===1440){
    results.keys={}
    for(const key of ['Home','PageDown','PageUp','End']) {
      await p.keyboard.press(key)
      await p.waitForTimeout(600)
      results.keys[key] = await p.evaluate(()=>scrollY)
    }
  }
  await p.close()
}

async function stills(reduced) {
  const p = await open(1440,900,{reducedMotion:reduced?'reduce':'no-preference'},reduced)
  const frames=[]
  for(const progress of [0,.3,1]){
    await p.evaluate(t=>scrollTo(0,t*(document.documentElement.scrollHeight-innerHeight)),progress)
    await p.waitForTimeout(400)
    frames.push(await p.evaluate(()=>{
      const img=document.querySelector('.stills img.visible')
      return {src:img?.getAttribute('src'),canvas:!!document.querySelector('#scene'),decoded:img?.naturalWidth,fade:img&&getComputedStyle(img).transitionDuration}
    }))
  }
  results[reduced?'reduced':'noWebGL'] = frames
  await p.close()
}

try {
  await trace()
  await matrix(1440,900)
  await matrix(390,844)
  await stills(true)
  await stills(false)
} finally {
  await writeFile(file('checks.json'),JSON.stringify(results,null,2))
  await browser.close()
}
