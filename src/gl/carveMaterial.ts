import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderMaterial, Vector3, Vector4,
  type Texture,
} from 'three'
import { MALLET_STRIKES, type CarveState } from '../core/contract'
import { vertexShader, fragmentShader } from './shaders/carve'

// Texture-filtered value noise keeps the cost of the many grain octaves low.
function noiseTable() {
  const bytes = new Uint8Array(256 * 256 * 4)
  let seed = 128117
  for (let i = 0; i < bytes.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    bytes[i] = seed >>> 24
  }
  const texture = new DataTexture(bytes, 256, 256)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

export function createCarveMaterial(map: Texture): ShaderMaterial {
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const noise = noiseTable()
  const material = new ShaderMaterial({
    uniforms: {
      uHeightOrder: { value: map },
      uSketch: { value: map },
      uDetail: { value: map },
      uNoise: { value: noise },
      uSketchP: { value: 0 },
      uRoughP: { value: 0 },
      uDeepP: { value: 0 },
      uDetailP: { value: 0 },
      uPolishP: { value: 0 },
      uProgress: { value: 0 },
      uLightPos: { value: new Vector3(-2, 2, 1.6) },
      uTime: { value: 0 },
      uRails: { value: new Vector3(1.5,1.5,0) },
      uTools: { value: Array.from({length:3},()=>new Vector4(9,9,0,0)) },
      uHandles: { value: Array.from({length:3},()=>new Vector4(9,9,0,0)) },
    },
    vertexShader,
    fragmentShader,
  })
  material.addEventListener('dispose', () => noise.dispose())
  return material
}

export function updateCarveMaterial(material: ShaderMaterial, state: CarveState, time: number) {
  const u = material.uniforms
  u.uProgress.value = state.progress
  u.uSketchP.value = state.sketch
  const strikes = MALLET_STRIKES * Math.PI * 2
  u.uRoughP.value = state.rough + .77 * Math.sin(state.rough * strikes) / strikes
  u.uDeepP.value = state.deep
  u.uDetailP.value = state.detail
  u.uPolishP.value = state.polish
  u.uTime.value = time
}
