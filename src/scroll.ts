import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CHAPTERS, setProgress, type CarveState } from './core/contract'
import { chapters } from './content/chapters'

gsap.registerPlugin(ScrollTrigger)
const number = (index: number) => String(index + 1).padStart(2, '0')

export function setupScroll(state: CarveState, reduced: boolean) {
  const lenis = reduced ? null : new Lenis({ lerp: .085 })
  const main = document.querySelector('main')!
  const contents = document.querySelector<HTMLElement>('#contents')!
  const toggle = document.querySelector<HTMLButtonElement>('#chapters')!
  const step = document.querySelector<HTMLButtonElement>('#step')!
  const current = document.querySelector('.position span')!
  const bar = document.querySelector<HTMLElement>('.position i')!
  const last = chapters.length - 1

  function menu(open: boolean) {
    toggle.setAttribute('aria-expanded', String(open))
    contents.hidden = !open
  }

  function jump(index: number) {
    const { start, end } = CHAPTERS[index]
    const p = index === 0 ? 0 : index === last ? 1 : start + (end - start) * .62
    const to = Math.round(ScrollTrigger.maxScroll(window) * p)
    if (!contents.hidden) {
      menu(false)
      toggle.focus({ preventScroll: true })
    }
    if (lenis) lenis.scrollTo(to, { duration: 1.3 })
    else window.scrollTo(0, to)
  }

  const sections = chapters.map(({ heading, body }, index) => {
    const link = document.createElement('button')
    link.dataset.number = number(index)
    link.textContent = index === 0 ? 'Introduction' : heading
    link.onclick = () => jump(index)
    contents.append(link)

    const section = index === 0 ? main.querySelector('section')! : document.createElement('section')
    if (index > 0) {
      const label = document.createElement('div')
      label.className = 'label'
      label.textContent = 'Chapter ' + number(index)
      const title = document.createElement('h2')
      title.textContent = heading
      section.append(label, title, document.createElement('p'))
      main.append(section)
    }
    section.querySelector('p')!.textContent = body
    return { section, link }
  })

  toggle.onclick = () => menu(contents.hidden)
  document.querySelector<HTMLButtonElement>('#home')!.onclick = () => jump(0)
  step.onclick = () => jump(state.chapter === last ? 0 : state.chapter + 1)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !contents.hidden) {
      menu(false)
      toggle.focus()
    }
  })
  function dismiss(e: Event) {
    if (!contents.hidden && !contents.contains(e.target as Node) && !toggle.contains(e.target as Node)) menu(false)
  }
  document.addEventListener('pointerdown', dismiss)
  document.addEventListener('focusin', dismiss)

  let previous = -1
  function render({ progress }: ScrollTrigger) {
    setProgress(state, progress)
    const active = state.chapter
    if (previous !== active) {
      current.textContent = number(active)
      step.querySelector('span')!.textContent = active === last ? 'Carve again' : active ? 'Next chapter' : 'Scroll to carve'
      step.classList.toggle('restart', active === last)
      for (const [i, { section, link }] of sections.entries()) {
        section.hidden = i !== active
        if (i === active) link.setAttribute('aria-current', 'step')
        else link.removeAttribute('aria-current')
      }
      previous = active
    }
    const { start, end } = CHAPTERS[active]
    const distance = Math.min(active ? progress - start : 1, active === last ? 1 : end - progress)
    const t = Math.min(1, distance / .024)
    const opacity = t * t * (3 - 2 * t)
    const section = sections[active].section
    section.style.opacity = String(opacity)
    if (!reduced) section.style.transform = 'translateY(' + ((progress < (start + end) / 2 ? 1 : -1) * (1 - opacity) * 16) + 'px)'
    bar.style.transform = 'scaleX(' + ((1 + last * progress) / chapters.length) + ')'
  }

  if (lenis) {
    lenis.on('scroll', () => ScrollTrigger.update())
    gsap.ticker.add(time => lenis.raf(time * 1000))
  }
  render(ScrollTrigger.create({ start: 0, end: 'max', onUpdate: render, onRefresh: render }))
}
