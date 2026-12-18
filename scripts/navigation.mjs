import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1440,height:900}})
await p.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype
  const draws=[]
  window.stats={dust:0,curls:0}
  for(const key of ['drawArrays','drawElementsInstanced','clear']){
    const f=proto[key]
    proto[key]=function(...args){
      if(key==='clear'){
        stats.dust=Math.max(stats.dust,draws.filter(d=>d==='drawArrays').length)
        stats.curls=Math.max(stats.curls,draws.filter(d=>d==='drawElementsInstanced').length)
        draws.length=0
      }else if((key==='drawElementsInstanced'&&args[4]<=32)||args[0]===this.POINTS)draws.push(key)
      return f.apply(this,args)
    }
  }
})
await p.goto('http://localhost:4193')
await p.waitForSelector('[data-ready]')
await p.click('#chapters')
await p.click('#contents button:last-child')
await p.waitForTimeout(1700)
assert.equal(await p.locator('.position span').textContent(),'07')
await p.click('#step')
await p.waitForTimeout(1700)
assert.equal(await p.locator('.position span').textContent(),'01')
console.log('Chapter navigation and replay passed',await p.evaluate(()=>stats))
}finally{await browser.close()}
