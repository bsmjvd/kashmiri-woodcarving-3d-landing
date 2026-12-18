/** Tool tip coordinates on the front of the 3 × 2 walnut panel. 
 * A short gap between passes lets the blade clear the wood before repositioning.
 * The worker uses the same intervals to assign cutting times to the relief. */
export const passes = [
  // x, y, x end, y end, start, end
  [1.34,.84,-1.34,.84,.023,.149],
  [-1.34,.84,-1.34,-.84,.158,.236],
  [1.34,.84,1.34,-.84,.269,.347],
  [1.34,-.84,-1.34,-.84,.36,.53],
  [1.12,.34,-1.12,.34,.575,.695],
  [1.12,-.34,-1.12,-.34,.729,.862],
  [.43,0,-.43,0,.894,.981],
]

// A slight scallop follows the vine scrolls, with a wider sweep in the field.
export function arc(index:number, t:number) {
  return Math.sin(Math.PI*t) * Math.sin((index<4?14:5)*Math.PI*t) * (index<4?.061:index===6?.085:.17)
}

export function orderAt(x:number,y:number) {
  const ax=Math.abs(x), ay=Math.abs(y)
  let i:number
  if (ax>1.176 || ay>.676) {
    i=ax-ay>.5 ? (x<0?1:2) : (y>0?0:3)
  } else i=x*x*4.45+y*y*18 < 1 ? 6 : y>0 ? 4 : 5
  const p=passes[i]
  const u=(p[2]===p[0] ? (y-p[1])/(p[3]-p[1]) : (x-p[0])/(p[2]-p[0]))
  const t=Math.min(1,Math.max(0,u))
  const offset=(p[2]===p[0]?x-p[0]:y-p[1])-arc(i,t)
  return p[4]+(p[5]-p[4])*t+Math.min(.013,offset*offset*.14)
}
