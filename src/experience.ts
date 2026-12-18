import { DataTexture } from 'three'
import type { CarveState, Maps } from './core/contract'
import { createCarveMaterial, updateCarveMaterial } from './gl/carveMaterial'
import { createScene } from './gl/scene'
import { bindTools } from './gl/tools'
import { createFX } from './gl/fx'
import { setupSound } from './sound'

export async function start(canvas: HTMLCanvasElement, state: CarveState, maps: Maps) {
  const map = new DataTexture(maps.pixels, maps.width, maps.height)
  map.flipY = true
  map.needsUpdate = true
  const material = createCarveMaterial(map)
  const { scene, panel, start } = createScene(canvas, material, state, false)
  const tools = await bindTools(scene, panel, material, maps)
  const animateFX = createFX(scene, panel)
  const sound = setupSound()
  start((time, dt) => {
    updateCarveMaterial(material, state, time)
    const stroke = tools(state, dt)
    animateFX(state, time, dt, stroke)
    sound(state.chapter, stroke)
  })
}
