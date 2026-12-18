import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const base=process.argv[2]||'http://localhost:4193'
const output='docs/workshop'
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())})
  const urls=[]
  p.on('request',r=>urls.push(r.url()))
  await p.goto(base+'/study.html')
  await p.waitForURL(base+'/')
  await p.waitForSelector('[data-ready]')
  await p.waitForTimeout(510)
  assert.equal(await p.locator('video, audio, input[type="range"]').count(),0)
  assert.ok(urls.some(url=>url.endsWith('gouge.glb')))
  assert.equal(await p.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')),true)
  const shot=async name=>p.screenshot({path:output+'/'+width+'-'+name+'.jpg',quality:93})
  for(const f of [0,15,30,45,65,80,100]){
   await p.evaluate(n=>scrollTo(0,Math.round((document.documentElement.scrollHeight-innerHeight)*n/100)),f)
   await p.waitForTimeout(420)
   await shot(f)
  }
  await p.click('#inspect')
  await p.waitForTimeout(620)
  assert.equal(await p.locator('#inspect').getAttribute('aria-pressed'),'true')
  await p.click('#in')
  await p.waitForTimeout(460)
  await p.mouse.move(width*.46,height*.52)
  await p.mouse.down()
  await p.mouse.move(width*.64,height*.33,{steps:8})
  await p.waitForTimeout(300)
  await shot('inspect')
  await p.mouse.up()
  await p.click('#out')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#inspect').getAttribute('aria-pressed'),'false')
  await p.waitForTimeout(480)
  assert.equal(await p.locator('.position span').textContent(),'07')
  console.log(width,'live WebGL, GLB, navigation, zoom and drag checks passed')
  await p.close()
 }
 assert.deepEqual(errors,[])
 await writeFile(output+'/checks.json',JSON.stringify({version:browser.version(),errors},null,2))
}finally{await browser.close()}
