import { type Maps, type CarveState } from './core/contract'
import { setupScroll } from './scroll'
import './presentation.css'

const state: CarveState = {
  progress: 0, chapter: 0, sketch: 0, rough: 0, deep: 0, detail: 0, polish: 0,
  pointer: { x: 0, y: 0 },
}
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const cover = document.createElement('div')
cover.className = 'preparing'
const loader = document.createElement('progress')
loader.className = 'loading'
loader.setAttribute('aria-label', 'Preparing the walnut panel')
loader.max = 4
loader.value = 0
cover.append(loader)
document.body.append(cover)

function loaded() {
  loader.value = loader.max
  document.documentElement.dataset.ready = 'true'
  performance.mark('panel-ready')
  setTimeout(() => cover.remove(), 300)
}

function mapsFromWorker(): Promise<Maps> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./maps.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      worker.terminate()
      performance.measure('pattern', { end: performance.now(), duration: data.elapsed })
      loader.value++
      resolve(data.maps)
    }
    worker.onerror = event => {
      worker.terminate()
      reject(event)
    }
    worker.postMessage(innerWidth < 800 ? 960 : 1536)
  })
}

async function interactive() {
  const [maps, scene] = await Promise.all([
    mapsFromWorker(),
    import('./experience').then(module => { loader.value++; return module }),
  ])
  await scene.start(canvas, state, maps)
  loader.value++
  requestAnimationFrame(() => requestAnimationFrame(loaded))
}

// Each still is an export of the same material. Keeping both sides stationary
// during a dissolve avoids a pan across the text in reduced motion mode.
async function stills(reduced: boolean) {
  const layer = document.createElement('div')
  layer.className = 'stills'
  layer.setAttribute('role', 'img')
  layer.setAttribute('aria-label', reduced ? canvas.getAttribute('aria-label')! :
    'A finished walnut panel with scrolling vines, flowers and a central cartouche')
  canvas.replaceWith(layer)
  const images = Array.from({ length: 7 }, (_, index) => {
    const image = new Image()
    image.alt = ''
    image.src = '/panels/' + (reduced ? index : 6) + '.webp'
    if (index % 2) image.className = 'on-left'
    layer.append(image)
    return image
  })
  let active = -1
  const sync = () => {
    if (active === state.chapter) return
    if (active >= 0) images[active].classList.remove('visible')
    active = state.chapter
    images[active].classList.add('visible')
  }
  sync()
  addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true })
  loader.max = images.length
  await Promise.all(images.map(image => image.decode().then(() => loader.value++)))
  loaded()
}

motion.addEventListener('change', () => location.reload())
const reduced = motion.matches
const gl = !reduced && canvas.getContext('webgl2', { alpha: true, antialias: true })
setupScroll(state, reduced || !gl)
if (gl) {
  interactive().catch(error => {
    console.error(error)
    return stills(false)
  })
} else {
  void stills(reduced)
}
