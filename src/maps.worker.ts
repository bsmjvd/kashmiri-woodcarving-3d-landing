import { generate } from './textures/generate'

self.onmessage = ({ data: width }: MessageEvent<number>) => {
  const start = performance.now()
  const maps = generate(width, width * 2 / 3)
  postMessage({ maps, elapsed: performance.now() - start }, { transfer: [maps.pixels.buffer] })
}
