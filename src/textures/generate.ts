import { orderAt } from '../core/passes'
import type { Maps } from '../core/contract'

// Cut a quarter of the pattern. Mirroring the finished tooling keeps even
// the small vein cuts in register at both centre lines.
export function generate(width = 1536, height = 1024): Maps {
  const w = Math.ceil(width / 2), h = Math.ceil(height / 2)
  const ctx = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true })!
  ctx.scale(w / 768, h / 512)
  ctx.lineCap = ctx.lineJoin = 'round'
  const red = (depth: number) => 'rgb(' + depth + ',0,0)'
  ctx.fillStyle = red(15)
  ctx.fillRect(0, 0, 768, 512)

  function at(x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle * Math.PI / 180)
    ctx.scale(sx, sy)
    draw()
    ctx.restore()
  }

  function stroke(p: Path2D, size: number, color: string) {
    ctx.lineWidth = size
    ctx.strokeStyle = color
    ctx.stroke(p)
  }

  // Blue lines trace the naqash's drawing. Green indicates a second,
  // narrower cut. Red is raised by successively narrower gouges.
  function vein(d: string, size = 1.65) {
    stroke(new Path2D(d), size, 'rgb(144,255,0)')
  }
  function form(d: string | Path2D, z = 218) {
    const p = typeof d === 'string' ? new Path2D(d) : d
    ctx.fillStyle = red(z)
    ctx.fill(p)
    stroke(p, 7, red(z * .71))
    stroke(p, 4, red(z * .46))
    stroke(p, 2.3, 'rgb(56,0,255)')
  }
  function vine(d: string, size = 11, z = 194) {
    const p = new Path2D(d)
    stroke(p, size + 4, 'rgb(35,0,255)')
    stroke(p, size, red(z * .65))
    stroke(p, size * .55, red(z))
  }
  function bead(x: number, y: number, r: number) {
    const p = new Path2D()
    p.arc(x, y, r, 0, 2 * Math.PI)
    form(p, 247)
  }

  // All foliate units extend along the positive x axis.
  function leaf(x: number, y: number, a: number, scale: number, flip = 1) {
    at(x, y, a, scale, scale * flip, () => {
      form('M0 0 C13 -6 14 -23 38 -20 L33 -15 Q48 -22 70 -7 C46 -8 45 18 24 12 L29 8 Q18 13 0 0Z', 202)
      vein('M4 0 C18 4 37 -12 58 -9 M15 0 L27 -12 M26 -2 L41 2 M37 -6 L44 -13', 2.2)
    })
  }
  function chinar(x: number, y: number, a: number, scale: number) {
    at(x, y, a, scale, scale, () => {
      const side = (sign: number) => {
        const point = (x: number, y: number) => x + ' ' + y * sign + ' '
        return [[9,0],[5,15],[11,14],[9,30],[22,23],[29,29],[27,38],[44,33],[56,41],[57,30],[72,30],[55,14],[47,13],[72,12],[69,8],[92,0]].map(([x,y])=>point(x,y))
      }
      form('M' + side(1).join('') + side(-1).reverse().join('') + 'Z', 224)
      vine('M-9 0 L21 0', 5)
      for (const f of [-1, 1]) at(0,0,0,1,f, () => {
        vein('M15 0 L79 0 M19 0 L53 34 M31 12 L48 15 L61 27 M47 15 L51 28 M35 0 L55 8 M16 0 L17 20 M58 0 L66 7', 2.4)
      })
    })
  }
  function rose(x: number, y: number, r: number, petals = 10) {
    at(x, y, 0, r / 60, r / 60, () => {
      for (let i = 0; i < petals; i++) at(0,0,i * 360 / petals,1,10 / petals, () => {
        form('M9 0 Q49 -32 60 -8 L57 1 Q56 25 9 0Z', 223)
        vein('M14 0 Q33 -8 51 -6 M27 1 Q44 -2 50 3', 2.6)
      })
      for(let i = 0; i < 6; i++) at(0,0,i * 60,1,1,()=>bead(21,0,8))
      bead(0,0,13)
    })
  }
  function grapes(x: number,y: number,a: number,scale: number) {
    at(x,y,a,scale,scale, () => {
      for(let i = 3; i >= 0; i--) for(let j = i; j <= 3; j++)
        bead(i * 16, (j - (i+3)/2)*17, 9)
    })
  }

  function scroll() {
    vine('M-4 64 C32 125 130 101 127 50 C124 -6 33 -2 37 49 C40 84 106 78 97 46 C94 34 74 33 69 47', 10)
    vine('M110 86 C144 80 137 27 167 13 M9 74 Q40 82 51 100', 6)
    vine('M42 49 C40 22 8 25 12 43 Q17 54 24 45 M102 101 Q137 91 142 79',5)
    leaf(130,56,-108,.71)
    leaf(36,20,145,.58,-1)
    leaf(122,23,70,.73,-1)
    leaf(61,82,195,.78)
    leaf(121,91,-20,.56)
    rose(76,46,24,7)
    grapes(145,41,-88,.47)
    leaf(153,97,-147,.51)
  }

  // Mitred rails surround a running grape scroll.
  for (const [inset, size, level] of [[5,17,245],[21,7,214],[142,8,199],[154,10,232],[164,4,222]]) {
    vine('M' + inset + ' 520 V' + inset + ' H780',size,level)
  }
  for(let i = 0; i < 4; i++)
    at(133 + 159*i,29,0,1,1,scroll)
  for(let i = 0; i < 2; i++)
    at(29,133 + 190*i,90,1.2,-1,scroll)
  for(const a of [0,90,180,270]) at(82,82,a,1,1,()=>leaf(44,-8,93,.81,-1))
  rose(82,82,45)
  
  function lotus() {
    for(const f of [1,-1]) at(0,0,0,1,f,()=>{
      leaf(4,3,63,1.24)
      leaf(20,3,42,1.42)
      leaf(13,0,25,1.56)
    })
    form('M0 0 Q42 -51 118 0 Q42 51 0 0Z',235)
    vein('M5 0 L105 0 M15 0 Q44 -27 87 -5 M15 0 Q44 27 87 5',2.6)
    bead(5,0,12)
  }

  // A boteh enclosing a flower and curling stem.
  function paisley() {
    const d = 'M-81 34 C-114 -45 -36 -113 91 -72 C126 -61 154 -84 137 -105 C181 -96 174 -42 113 -34 C67 -28 94 20 68 59 C31 115 -55 99 -81 34Z'
    form(d, 135)
    vine(d,15,211)
    at(0,0,0,.84,.83,()=>vine(d,6,196))
    vine('M-57 24 C-78 -35 -9 -87 51 -42 Q72 -25 98 -52 M-3 -52 C30 -56 72 -3 40 40 Q13 75 -32 48',7)
    leaf(-49,-22,-15,.96)
    leaf(27,-57,40,.8,-1)
    leaf(51,25,145,.89,-1)
    leaf(28,55,-170,.9,-1)
    rose(-13,9,42,9)
  }

  at(166,166,0,1,1, () => {
    vine('M-4 345 C19 300 100 328 74 384 M21 322 C79 208 -34 66 83 22 C154 -5 215 52 167 111 C127 161 45 108 74 58 Q101 24 128 66',14)
    vine('M20 207 C30 272 114 250 115 187 C117 132 49 129 55 170 Q59 201 80 187 M120 147 C187 137 192 9 299 13 Q371 19 416 113',9)
    leaf(54,30,146,.94,-1)
    leaf(18,132,-62,1.18)
    leaf(31,210,72,1.35,-1)
    leaf(112,154,113,1.08,-1)
    leaf(103,128,-156,.96,-1)
    leaf(170,39,162,.94,-1)
    rose(116,80,36,8)
    grapes(82,254,117,.94)

    vine('M370 345 C317 323 275 280 323 250 C358 226 392 264 365 289 C354 298 333 292 341 275 M307 285 C271 219 372 180 392 107 C417 23 317 13 298 60 Q284 116 351 109',12)
    vine('M145 346 C254 289 287 375 302 318 M331 218 Q456 239 475 127 C493 17 392 -17 368 26 M421 74 C482 72 462 173 412 168 Q378 155 420 133',10)
    leaf(313,55,106,.99)
    leaf(402,56,-150,1.14)
    leaf(386,197,-50,.96,-1)
    leaf(386,185,154,1.15,-1)
    leaf(305,273,88,1,-1)
    rose(343,80,36,8)

    vine('M430 30 Q524 24 531 116 C537 188 475 187 479 230 Q495 276 560 229 C607 197 537 156 519 199 Q518 222 537 215',10)
    vine('M458 195 C535 142 537 11 611 12 M610 137 Q551 162 561 188',7)
    leaf(490,39,-14,1.03)
    leaf(512,61,87,1.1,-1)
    leaf(486,174,97,.88)
    leaf(573,184,-124,.99,-1)
    leaf(563,220,172,.83,-1)
    leaf(400,221,166,.85)
    grapes(461,177,139,1)
    chinar(450,112,-107,1.05)
    at(602,155,-90,1.08,1.08,lotus)
    rose(602,214,32,8)
    at(176,234,-27,1,1,paisley)
    chinar(203,83,-25,.95)
    vine('M359 145 C306 185 323 250 278 245 Q245 238 273 197 M381 304 C414 294 373 248 428 249',9)
    vine('M20 345 Q20 328 50 345 M172 346 Q192 328 244 346',6)
    leaf(338,122,155,1.07,-1)
    leaf(269,199,-54,1.04)
    leaf(430,233,154,.79)
    leaf(358,316,-46,.68,-1)
    leaf(295,330,-148,.85)
    rose(287,220,20,7)
    bead(66,169,8)
    bead(338,274,10)
    bead(422,139,8)
    bead(40,346,11)
    bead(207,346,12)
    rose(97,346,35,8)
    rose(285,346,26,8)

    // Scalloped central shield with an untooled reserve.
    at(602,346,0,1,1,()=>{
      const edge = 'M-235 0 C-192 -6 -211 -62 -151 -57 C-125 -51 -155 -97 -97 -85 C-46 -69 -43 -119 0 -119'
      form(edge + ' H9 V9 H-235Z', 180)
      vine(edge,13,242)
      at(0,0,0,.89,.84,()=>vine(edge,6,221))
      leaf(-207,-28,-35,.83)
      leaf(-156,-85,-14,.88)
      leaf(-94,-101,-9,.91)
      at(-178,0,-25,1,1,()=>leaf(0,0,0,1.05))
      rose(0,0,60,12)
      vine('M-63 0 Q-108 -58 -130 -10',7)
      leaf(-68,-17,-138,1.04)
    })
  })

  const raw = ctx.getImageData(0,0,w,h).data
  const relief = new Uint8Array(w*h)
  for (let i=0;i<w*h;i++) relief[i] = raw[i*4]
  const tmp = new Uint8Array(w*h)
  // Repeated separable five-tap blur rounds over each bevel.
  for (let pass=0;pass<2;pass++) {
    for(let i=0;i<w*h;i++) {
      const x=i%w
      tmp[i]= x<2 ? relief[i] :
        (relief[i-2]+relief[i-1]+relief[i]+relief[x===w-1 ? i : i+1]+relief[x===w-1 ? i-1 : x===w-2 ? i+1 : i+2])/5
    }
    for(let i=0;i<w*h;i++) {
      const last = i>=(h-1)*w
      relief[i]= i<w*2 ? tmp[i] :
        (tmp[i-2*w]+tmp[i-w]+tmp[i]+tmp[last ? i : i+w]+tmp[last ? i-w : i>=(h-2)*w ? i+w : i+2*w])/5
    }
  }

  const pixels = new Uint8Array(width*height*4)
  let seed = 391
  for(let y=0;y<height;y++) {
    const v = Math.min(y,height-y-1)
    for(let x=0;x<width;x++) {
      const u = Math.min(x,width-x-1)
      const i=v*w+u, j=(y*width+x)*4
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
      const jitter = Math.sin(x*.05+y*.08)*.44 + Math.cos(x*.12-y*.09)*.48 + (seed/4294967296-.5)*1.6
      const order = Math.round(255*orderAt((x+.5)*3/width-1.5,1-(y+.5)*2/height)+jitter)
      pixels[j]=relief[i]
      pixels[j+1]=Math.min(255,order)
      pixels[j+2]=raw[i*4+1]
      pixels[j+3]=raw[i*4+2]
    }
  }
  return { width, height, pixels }
}
