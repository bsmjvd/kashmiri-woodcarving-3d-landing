export interface CarveState {
  progress: number
  sketch: number
  rough: number
  deep: number
  detail: number
  polish: number
  chapter: number
  pointer: { x: number; y: number }
}
export const MALLET_STRIKES = 22
export interface Stroke {
  x: number
  y: number
  pressure: number
  speed: number
  hit: boolean
}
export const CHAPTERS: { id: number; start: number; end: number; key: string }[] =
  ['hero', 'wood', 'design', 'grounding', 'undercut', 'detail', 'finish'].map((key, id) => ({
    id, key, start: [0, .08, .20, .35, .55, .75, .88][id],
    end: [.08, .20, .35, .55, .75, .88, 1][id],
  }))

// uHeightOrder, uDetail, uSketch (same packed texture, RGBA in this order),
// uSketchP, uRoughP, uDeepP, uDetailP, uPolishP, uLightPos, uTime
export interface Maps {
  pixels: Uint8Array // top row first, use DataTexture.flipY = true
  width: number
  height: number
}
export function setProgress(s: CarveState, progress: number) {
  s.progress = Math.max(0, Math.min(1, progress))
  s.chapter = 0
  for (const c of CHAPTERS) if (s.progress >= c.start) s.chapter = c.id
  s.sketch = stage(s.progress, 2)
  s.rough = stage(s.progress, 3)
  s.deep = stage(s.progress, 4)
  s.detail = stage(s.progress, 5)
  s.polish = stage(s.progress, 6)
}
function stage(p: number, i: number) {
  const c = CHAPTERS[i]
  return Math.max(0, Math.min(1, (p - c.start) / (c.end - c.start)))
}
