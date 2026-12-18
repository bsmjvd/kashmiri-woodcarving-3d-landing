import type { CarveState } from '../core/contract'

// Pointer hover moves the lamp. A direct drag gives a much wider inspection
// angle, including horizontal touch drags without consuming vertical scroll.
export function trackPointer(state: CarveState, reduced: boolean, canvas: HTMLCanvasElement) {
  const touch = matchMedia('(hover: none), (pointer: coarse)')
  let x = 0, y = 0, id = -1, startX = 0, startY = 0, rx = 0, ry = 0
  function reset() { x = y = 0; id = -1; rx = ry = 0 }
  if (!reduced) {
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || id !== -1) return
      id = e.pointerId
      startX = e.clientX
      startY = e.clientY
      canvas.setPointerCapture(id)
    })
    canvas.addEventListener('lostpointercapture', reset)
    window.addEventListener('pointermove', e => {
      if (e.pointerId === id) {
        rx = Math.tanh(4*(e.clientX-startX)/innerWidth)*.54
        ry = Math.tanh(4*(e.clientY-startY)/innerHeight)*.44
      }
      if (e.pointerType === 'touch') return
      x = 2 * e.clientX / innerWidth - 1
      y = 1 - 2 * e.clientY / innerHeight
    }, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
  }
  return {
    tiltX: 0, tiltY: 0,
    update(dt: number) {
      const blend = 1 - Math.exp(-7 * dt)
      state.pointer.x += (x - state.pointer.x) * blend
      state.pointer.y += (y - state.pointer.y) * blend
      const response = 1 - Math.exp(-(id===-1?6:19)*dt)
      this.tiltX += (rx-this.tiltX)*response
      this.tiltY += (ry-this.tiltY)*response
      return !reduced && touch.matches
    },
  }
}
