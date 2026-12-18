import { bench } from './workshop'
import {
  BoxGeometry, Group, MathUtils, Mesh, PerspectiveCamera, PlaneGeometry,
  Scene, ShaderMaterial, WebGLRenderer,
} from 'three'
import { CHAPTERS, type CarveState } from '../core/contract'
import { trackPointer } from './pointer'

// The four narrow faces show long grain along the rails and cross-cut rings at each end.
function makeEdges(material: ShaderMaterial) {
  const geometry = new BoxGeometry(3, 2, .16)
  geometry.setDrawRange(0, 24)
  geometry.translate(0, 0, -.08)
  const edges = new ShaderMaterial({
    uniforms: material.uniforms,
    vertexShader: `
      varying vec3 p, n;
      void main() {
        p = position;
        n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 p, n;
      uniform sampler2D uNoise;
      uniform vec3 uLightPos;
      uniform float uPolishP;
      float noiseAt(vec2 uv) { return texture2D(uNoise, uv).r - .5; }
      void main() {
        bool end = abs(n.x) > .5;
        float along = end ? p.y : p.x;
        float d = -p.z;
        float radius = end ? length(vec2(p.y-.12,.6-p.z)) : d + .018 * sin(5.*p.x);
        radius += .007 * noiseAt(vec2(.09*along,.14*radius));
        float fibres = noiseAt(vec2(along*(end ? 1.5 : .19),1.8*radius));
        float tone = .53 + .18*sin(195.*radius) + .39*fibres
            + .30*noiseAt(vec2(along*1.6,d*1.7));
        vec3 wood = mix(vec3(.17,.063,.018),vec3(.67,.34,.16),tone);
        vec3 light = normalize(uLightPos - p);
        float bevel = 1. - smoothstep(0.,.016,d);
        float diffuse = max(0.,dot(light,normalize(n + vec3(0.,0.,bevel))));
        float rail = smoothstep(.0,.009,abs(d-.035))*.29 + .71;
        vec3 color = wood*(.56 + diffuse*.8 + .6*bevel)*rail;
        gl_FragColor = vec4(color*(1.-.22*uPolishP),1.);
      }
    `,
  })
  return new Mesh(geometry, edges)
}

export function createScene(canvas: HTMLCanvasElement, material: ShaderMaterial, state: CarveState, reduced: boolean) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new Scene()
  const panel = new Group()
  const camera = new PerspectiveCamera(35, 1, .1, 30)
  const pointer = trackPointer(state, reduced, canvas)
  bench(panel,material)
  const segments = innerWidth < 800 ? 256 : 512
  panel.add(new Mesh(new PlaneGeometry(3, 2, segments, segments), material), makeEdges(material))
  scene.add(panel)

  let w = 0, h = 0, scale = 1, mobile = false
  function resize() {
    w = innerWidth
    h = innerHeight
    mobile = w < 800
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    scale = mobile ? Math.min(w*.81,h*.48) : Math.min(w*.514,h*.78)
    camera.fov = 2 * Math.atan(1.5*h / (scale * 7)) * MathUtils.RAD2DEG
  }
  window.addEventListener('resize', resize)
  resize()

  const inspect = document.querySelector<HTMLButtonElement>('#inspect')!
  const controls = document.querySelector<HTMLElement>('.inspection')!
  const outButton = document.querySelector<HTMLButtonElement>('#out')!
  const inButton = document.querySelector<HTMLButtonElement>('#in')!
  const main = document.querySelector('main')!
  let inspecting = false, focus = 0, zoom = 1, magnification = 1
  function setZoom(value:number) {
    zoom = MathUtils.clamp(value,.8,1.8)
    outButton.disabled = zoom <= .8
    inButton.disabled = zoom >= 1.8
  }
  function inspectModel(open:boolean) {
    inspecting = open
    document.body.classList.toggle('inspecting',open)
    inspect.setAttribute('aria-pressed', String(open))
    inspect.querySelector('span')!.textContent = open ? 'Exit 3D' : 'Inspect 3D'
    controls.hidden = !open
    main.inert = open
    if(!open && controls.contains(document.activeElement)) inspect.focus()
    if (!open) setZoom(1)
  }
  inspect.onclick=()=>inspectModel(!inspecting)
  outButton.onclick=()=>setZoom(zoom-.2)
  inButton.onclick=()=>setZoom(zoom+.2)
  window.addEventListener('keydown', event=>{
    if(event.key==='Escape' && inspecting) inspectModel(false)
  })
  const smooth = MathUtils.smoothstep
  function compose(time: number, dt: number) {
    const drift = pointer.update(dt)
    const { progress: p, pointer: { x, y } } = state
    const finish = smooth(state.polish, 0, 1)
    const hero = 1 - smooth(p, .04, .25)
    let side = 1
    for (let i = 1; i < CHAPTERS.length; ++i) {
      const boundary = CHAPTERS[i].start
      side += (i % 2 ? -2 : 2) * smooth(p, boundary-.024, boundary+.024)
    }
    // Shift the lens, keeping the same view of the wood on either side of the page.
    const blend = 1 - Math.exp(-9 * dt)
    focus += (Number(inspecting)-focus)*blend
    magnification += (zoom-magnification)*blend
    const storyZ = 7 - .38*smooth(p,.2,.53) + .62*finish
    const closeZ = 7 * scale / Math.min(.84*w,1.04*h) / magnification
    camera.position.z = MathUtils.lerp(storyZ,closeZ,focus)
    camera.setViewOffset(w,h,mobile ? 0 : -w*.17*side*(1-focus), h*(mobile ? .17 : .01)*(1-focus),w,h)
    panel.rotation.set(
      -.31 - .19*hero + .18*finish - y*.098 + pointer.tiltY,
      .14 + .08*hero - .10*finish + x*.098 + pointer.tiltX,
      (.075 + .14*hero - .065*finish)*(1-focus*.74), 'ZYX',
    )

    const sweep = Math.sin(Math.PI * smooth(p, .08, .2))
    material.uniforms.uLightPos.value.set(
      -2 + 2.55*x + sweep*2.25 + (drift ? .85*Math.sin(.43*time) : 0),
      2 + y*1.9 + (drift ? .48*Math.cos(.36*time) : 0), 1.6,
    )
  }

  function start(tick: (time: number, dt: number) => void) {
    inspect.hidden = false
    let previous = 0, elapsed = 0, request = 0
    function frame(now: number) {
      const dt = Math.min(.05, (now-previous)*.001)
      previous = now
      elapsed += dt
      compose(elapsed, dt)
      tick(elapsed, dt)
      renderer.render(scene, camera)
      request = requestAnimationFrame(frame)
    }
    function resume() {
      cancelAnimationFrame(request)
      if (!document.hidden) request = requestAnimationFrame(frame)
    }
    document.addEventListener('visibilitychange', resume)
    resume()
  }
  return { scene, panel, renderer, start }
}

