import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
await mkdir('.tmp',{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:process.argv[2]?'no-preference':'reduce'})
p.on('console',m=> { if (['warning','error'].includes(m.type())) console.log(m.text().slice(0,500)) })
p.on('pageerror',console.error)
try{
await p.goto('http://localhost:4193')
await p.waitForSelector('[data-ready]',{timeout:5000})
for (const [width,height] of [[1440,900],[390,844]]) {
await p.setViewportSize({width,height})
await p.waitForTimeout(300)
const seen={}
for (const n of [0,15,30,45,65,80,100,80,65,45,30,15,0]) {
await p.evaluate(n=>scrollTo(0, Math.round((document.documentElement.scrollHeight-innerHeight)*n/100)),n)
await p.waitForTimeout(140)
const pos=await p.evaluate(()=>[scrollY,document.querySelector('.position span').textContent,document.querySelector('section:not([hidden])').style.opacity,document.querySelector('.position i').style.transform])
if(seen[n] && seen[n]!==JSON.stringify(pos)) console.error('Reversal failed',seen[n],pos)
seen[n]=JSON.stringify(pos)
if([0,45,100].includes(n)){
await p.waitForTimeout(170)
await p.screenshot({path:'.tmp/'+width+'-'+n+'.png'})
}
}
console.log(width,seen)
}
}finally{await b.close()}

