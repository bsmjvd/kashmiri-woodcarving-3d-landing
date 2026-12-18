import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, InstancedMesh,
  MeshBasicMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial,
  type Group, type Scene,
} from 'three'
import type { CarveState, Stroke } from '../../core/contract'

const MOTES = 420
const SHAVINGS = 32

function dust(rand: () => number) {
  const positions = new Float32Array(3 * MOTES)
  for (let i = 0; i < positions.length; i++) positions[i] = rand()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, lamp: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float time, lamp;
      varying float intensity, blur;
      void main() {
        float phase = position.z*141. + time*(.18 + .23*position.x);
        vec3 p = (position-.5)*vec3(6.5,5.,3.);
        p.y = 5.*fract(position.y - time*(.003+.004*position.z)) - 2.5;
        p.x += .1*sin(phase) - .14*p.y;
        float radius = 1.3 - .28*p.y;
        float distanceFromBeam = (p.x + .59*p.y + .32 - lamp)/radius;
        float beam = exp(-distanceFromBeam*distanceFromBeam);
        blur = pow(position.z, 8.);
        intensity = (.11 + .72*beam)*(.66+.33*sin(phase*1.8))*(1.-.5*blur);
        intensity *= smoothstep(0.,.35,2.5-abs(p.y));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize = (2.7+3.*position.x+7.*blur)*min(2.,${Math.min(2, devicePixelRatio).toFixed(2)});
      }
    `,
    fragmentShader: /* glsl */ `
      varying float intensity, blur;
      void main() {
        vec2 v = gl_PointCoord*2.-1.;
        float d = dot(v,v);
        float glow = exp(-d*mix(8.,4.,blur))*(1.-smoothstep(.55,1.,d));
        gl_FragColor = vec4(1.,.76,.45,intensity*glow);
      }
    `,
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  return points
}

function shavings(rand: () => number) {
  // Curl a narrow ribbon, with a different brightness along each bend.
  const geo = new PlaneGeometry(1, 1, 6, 1)
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) * 4.2
    pos.setXYZ(i, Math.sin(a), pos.getY(i)*.7+a*.14, Math.cos(a))
    colors.fill(.58 + .39*Math.sin(a+1), i*3, i*3+3)
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3))
  const mat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false })
  mat.forceSinglePass = true
  const mesh = new InstancedMesh(geo, mat, SHAVINGS)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  const c = new Color()
  for (let i = 0; i < SHAVINGS; i++) mesh.setColorAt(i, c.setRGB(.97,.4+.26*rand(),.12+.1*rand()))
  return mesh
}

export function createFX(scene: Scene, panel: Group) {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  if (matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (memory && memory <= 4) || navigator.hardwareConcurrency <= 4) {
    return (_s: CarveState, _time: number, _dt: number) => {}
  }
  let seed = 94851
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const motes = dust(rand)
  scene.add(motes)
  const curls = shavings(rand)
  panel.add(curls)

  const piece = new Object3D()
  // Keep each curl in panel space after it breaks free of the cutting edge.
  const chips = Array.from({length:SHAVINGS}, () => ({
    x:0, y:0, vx:0, vy:0, age:0, life:0, size:0, spin:0,
  }))
  let cursor = 0, carry = 0
  return (s: CarveState, time: number, dt: number, stroke: Stroke) => {
    motes.material.uniforms.time.value = time
    motes.material.uniforms.lamp.value = s.pointer.x*.9
    const { x, y, speed, pressure, hit } = stroke
    const cutting = s.chapter !== 2 && s.chapter !== 6
    const fine = s.chapter === 5
    const rate = s.chapter === 3 ? 13 : fine ? 32 : 48
    carry = cutting && pressure > 0 && speed > 0 ? carry + dt*rate*pressure*speed : 0
    if (hit) carry += 9
    while (carry >= 1) {
      carry--
      const chip = chips[cursor]
      cursor = (cursor+1)%SHAVINGS
      chip.x = x
      chip.y = y
      chip.vx = (rand()-.55)*(hit ? 1.65 : .85)
      chip.vy = (rand()-.4)*(hit ? 1.3 : .7)
      chip.age = 0
      chip.life = .22 + rand()*.25 + (hit ? .1 : 0)
      chip.size = (.004 + rand()**2*.014)*(fine ? .55 : 1)
      chip.spin = (rand()-.5)*35
    }
    let count = 0
    for (const chip of chips) {
      if (chip.age >= chip.life) continue
      const t = chip.age
      const u = t / chip.life
      piece.position.set(chip.x+chip.vx*t, chip.y+chip.vy*t-.68*t*t, .01+3.1*t*(chip.life-t))
      piece.rotation.set(chip.spin+t*8, t*chip.spin, chip.vy*9+t*5)
      piece.scale.setScalar(chip.size*Math.min(1,(1-u)*4))
      piece.updateMatrix()
      curls.setMatrixAt(count++,piece.matrix)
      chip.age += dt
    }
    curls.count = count
    curls.visible = count > 0
    if (count) curls.instanceMatrix.needsUpdate = true
  }
}
