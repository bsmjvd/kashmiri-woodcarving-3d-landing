import { chromium } from 'playwright'
import { mkdirSync,writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel:'chrome' })
try {
  const page=await browser.newPage()
  await page.goto('http://localhost:5187/src/textures/generate.ts')
  const maps=await page.evaluate(async()=>{
    const {generate}=await import('/src/textures/generate.ts')
    const start=performance.now()
    const {pixels,width,height}=generate()
    const time=performance.now()-start
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d')
    const image=ctx.createImageData(width,height)
    return {time,files:[0,1,2,3].map(k=>{
      for(let i=0;i<pixels.length;i+=4){
        image.data[i]=image.data[i+1]=image.data[i+2]=pixels[i+k]
        image.data[i+3]=255
      }
      ctx.putImageData(image,0,0)
      return canvas.toDataURL().split(',')[1]
    })}
  })
  console.log(maps.time+' ms')
  mkdirSync('docs/previews',{recursive:true})
  maps.files.forEach((data,i)=>writeFileSync('docs/previews/'+['height','order','detail','sketch'][i]+'.png',Buffer.from(data,'base64')))
} finally {
  await browser.close()
}
