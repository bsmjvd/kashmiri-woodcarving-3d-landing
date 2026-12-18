import type { Stroke } from './core/contract'

// Body resonance, edge noise, body level, edge level for each pass.
const profiles = [
  [490, 2450, .43, .23],
  [490, 2450, .43, .23],
  [970, 5100, .08, .18], // graphite
  [380, 1750, .34, .15], // chisel, with separate mallet impacts
  [540, 2920, .48, .24],
  [790, 3900, .23, .17],
  [320, 1020, .29, .14], // buffing
]

function workshop(ctx: AudioContext) {
  const pan = ctx.createStereoPanner()
  const output = ctx.createGain()
  output.gain.value = .74
  pan.connect(output).connect(ctx.destination)

  // Rough fibres catch and release in small irregular clusters.
  const grain = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate)
  const samples = grain.getChannelData(0)
  let snag = 0, texture = 0
  for (let i=0; i<samples.length; i++) {
    if (Math.random() < 95/ctx.sampleRate) snag = Math.random()**2
    if (Math.random() < 28/ctx.sampleRate) texture = Math.random()
    samples[i] = (Math.random()*2-1)*(.22+.26*texture+.51*snag)
    snag *= .992
  }

  // Excite the short, inharmonic resonances of the timber under a blunt attack.
  const knock = ctx.createBuffer(1, Math.ceil(.26*ctx.sampleRate), ctx.sampleRate)
  const waveform = knock.getChannelData(0)
  const modes = [[172,.28,24],[388,.34,36],[673,.18,43],[1340,.11,62],[2780,.055,94]]
  for (let i=0; i<waveform.length; i++) {
    const t = i/ctx.sampleRate
    let v = (Math.random()*2-1)*.54*Math.exp(-390*t)
    for (const [hz,level,decay] of modes) v += level*Math.sin(2*Math.PI*hz*t)*Math.exp(-decay*t)
    waveform[i] = Math.tanh(v*1.55)
  }
  let lastHit = -1
  function tap(level: number) {
    const now = ctx.currentTime
    if (now-lastHit < .075) return
    lastHit = now
    const impact = ctx.createBufferSource()
    const gain = ctx.createGain()
    impact.buffer = knock
    impact.playbackRate.value = .91+Math.random()*.17
    gain.gain.value = level
    impact.connect(gain).connect(pan)
    impact.start()
  }

  const friction = ctx.createGain()
  friction.gain.value = 0
  function band(q: number) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    const volume = ctx.createGain()
    friction.connect(filter).connect(volume).connect(pan)
    return { frequency:filter.frequency, level:volume.gain }
  }
  const body = band(1.8), edge = band(.82)
  let source: AudioBufferSourceNode | undefined
  let stopAt = 0
  function update(chapter: number, stroke: Stroke) {
    const { pressure, speed, x, hit } = stroke
    if (!pressure || !speed || ctx.state !== 'running') return
    const now = ctx.currentTime
    pan.pan.setTargetAtTime(x*.3, now, .042)
    if (hit) tap(.53)
    if (!source || now >= stopAt) {
      source = ctx.createBufferSource()
      source.buffer = grain
      source.loop = true
      source.connect(friction)
      source.start(now, Math.random()*grain.duration)
    }
    const [low, high, warmth, hiss] = profiles[chapter]
    const pitch = .76+.34*speed
    body.frequency.setTargetAtTime(low*pitch, now, .024)
    edge.frequency.setTargetAtTime(high*pitch, now, .024)
    body.level.setTargetAtTime(warmth, now, .012)
    edge.level.setTargetAtTime(hiss, now, .012)
    source.playbackRate.setTargetAtTime(.65+.63*speed, now, .035)
    // Schedule release on the audio clock even if animation frames stop.
    friction.gain.cancelScheduledValues(now)
    friction.gain.setTargetAtTime(pressure*Math.sqrt(speed), now, .012)
    friction.gain.setTargetAtTime(0, now+.033, .024)
    stopAt = now+.19
    source.stop(stopAt)
  }
  function close() {
    output.gain.setTargetAtTime(0, ctx.currentTime, .005)
    setTimeout(() => void ctx.close(), 45)
  }
  return { update, tap, close }
}

export function setupSound() {
  const button = document.querySelector<HTMLButtonElement>('#sound')!
  let active: ReturnType<typeof workshop> | undefined
  function toggle(enabled: boolean) {
    button.setAttribute('aria-pressed', String(enabled))
    button.querySelector('span')!.textContent = enabled ? 'Sound on' : 'Sound off'
    button.title = enabled ? 'Mute carving sounds' : 'Enable carving sounds'
  }
  function mute() {
    active?.close()
    active = undefined
    toggle(false)
  }
  button.hidden = !window.AudioContext
  toggle(false)
  button.onclick = async () => {
    if (active) return mute()
    try {
      const ctx = new AudioContext({ latencyHint:'interactive' })
      const sound = active = workshop(ctx)
      toggle(true)
      await ctx.resume()
      if (active === sound) sound.tap(.27)
    } catch {
      mute()
      button.title = 'Sound unavailable'
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) mute() })
  window.addEventListener('pagehide', mute)
  return (chapter: number, stroke: Stroke) => active?.update(chapter, stroke)
}
