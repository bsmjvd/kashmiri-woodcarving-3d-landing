import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

mkdirSync('.tmp',{recursive:true})
const files = new Map()
let bytes = 0
for (const file of readdirSync('dist',{recursive:true})) {
  const mime = {glb:'model/gltf-binary',js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2',txt:'text/plain'}[file.split('.').pop()]
  if (!mime) continue
  const payload = gzipSync(readFileSync('dist/'+file))
  files.set('/'+file.replaceAll('\\','/'), {mime,payload})
  if (!file.endsWith('.woff2')) bytes+=payload.length
}
const service=createServer((req,res)=>{
  const file=files.get(req.url==='/'?'/index.html':req.url)
  if(!file) return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':file.mime,'Content-Encoding':'gzip','Content-Length':file.payload.length}).end(file.payload)
}).listen(0,'127.0.0.1')
await new Promise(resolve=>service.once('listening',resolve))
const url='http://127.0.0.1:'+service.address().port
const b=await chromium.launch({channel:'chrome'})
const report={chrome:b.version(),bytesExcludingFonts:bytes,errors:[]}
try {
 for(const mode of ['desktop','touch','reduced','fallback','low','fps']) {
  const width=mode==='touch'?390:mode==='fps'?2560:1440
  const height=width===390?844:width===2560?1440:900
  const p=await b.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390,reducedMotion:mode==='reduced'?'reduce':'no-preference'})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push(m.text())})
  const cdp=await p.context().newCDPSession(p)
  if(mode==='desktop'){
   await cdp.send('Network.enable')
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:500000,uploadThroughput:250000,connectionType:'cellular4g'})
  }
  await p.addInitScript(mode=>{
   window.tasks=[]
   new PerformanceObserver(list=>window.tasks.push(...list.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:'longtask',buffered:true})
   if(mode==='fallback'){
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:original.call(this,t,...a)}
   }
   if(mode==='fps')return
   if(mode==='low')Object.defineProperty(navigator,'hardwareConcurrency',{value:2})
   const proto=WebGL2RenderingContext.prototype
   const names=new Map()
   window.glStats={dust:0,curls:0}
   for(const k of ['getUniformLocation','uniform3f','uniformMatrix4fv','drawArrays','drawElementsInstanced']){
    const orig=proto[k]
    proto[k]=function(...args){
     const r=orig.apply(this,args), name=names.get(args[0])
     if(k==='getUniformLocation')names.set(r,args[1])
     if(name==='uLightPos')glStats.light=args.slice(1)
     if(name==='modelViewMatrix'&&Math.abs(args[2][14]+7)<.001&&args[2][0]!==1)glStats.tilt=Array.from(args[2].slice(0,3))
     if(k==='drawArrays'&&args[0]===this.POINTS)glStats.dust=args[2]
     if(k==='drawElementsInstanced'&&args[4]<=32)glStats.curls=Math.max(glStats.curls,args[4])
     return r
    }
   }
  },mode)
  await p.goto(url)
  await p.waitForSelector('[data-ready]')
  await p.waitForTimeout(360)
  const info=report[mode]=await p.evaluate(()=>({fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,ready:performance.getEntriesByName('panel-ready')[0].startTime,pattern:performance.getEntriesByName('pattern')[0]?.duration,initial:window.glStats}))
  if(mode==='fps'){
   Object.assign(info,await p.evaluate(async()=>{
    const frames=[], max=document.documentElement.scrollHeight-innerHeight
    await new Promise(resolve=>requestAnimationFrame(function step(t){
     frames.push(t)
     const f=Math.min((t-frames[0])/6000,1)
     scrollTo(0,f*max)
     if(f===1)resolve()
     else requestAnimationFrame(step)
    }))
    return {fps:(frames.length-1)*1000/(frames.at(-1)-frames[0]),frames:frames.length,postLoadTasks:tasks.filter(([t])=>t>performance.getEntriesByName('panel-ready')[0].startTime),end:document.querySelector('.position span').textContent}
   }))
  }else if(['fallback','reduced'].includes(mode)){
   assert.equal(await p.locator('canvas').count(),0)
   info.initialSrc=await p.locator('.stills .visible').getAttribute('src')
   await p.keyboard.press('End')
   await p.waitForTimeout(600)
   info.finalSrc=await p.locator('.stills .visible').getAttribute('src')
   info.fade=await p.locator('.visible').evaluate(e=>getComputedStyle(e).transition)
   await p.screenshot({path:'.tmp/'+mode+'.png'})
  }else{
   if(mode==='desktop')await p.mouse.move(1380,60)
   await p.waitForTimeout(110)
   info.step=await p.evaluate(()=>glStats)
   await p.waitForTimeout(640)
   info.after=await p.evaluate(()=>glStats)
   if(mode==='touch')await p.screenshot({path:'.tmp/touch.png'})
   await p.evaluate(()=>scrollTo(0,.45*(document.documentElement.scrollHeight-innerHeight)))
   await p.waitForTimeout(300)
   info.cut=await p.evaluate(()=>glStats)
  }
  console.log(mode,info)
  await p.close()
 }
 console.log(report.errors)
 writeFileSync('docs/verification.json',JSON.stringify(report,null,2)+'\n')
}finally{service.close();await b.close()}


