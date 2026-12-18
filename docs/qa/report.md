# Naqsh browser QA

[All 14 captures](sheet.jpg) · [Measurements](checks.json) · [Chrome trace](scroll.json.gz) · [Build log](build.txt)

Chrome 158 on Intel Graphics via ANGLE Direct3D11. The screenshots cover 0, 15, 30, 45, 65, 80 and 100 percent of scroll at 1440×900 and 390×844. Chrome used a touch-enabled mobile context at the narrower size. The test used DPR 1 at both sizes.

| Check | Result |
|---|---|
| Production build | Strict TypeScript and Vite passed with no warnings. |
| Full scroll after loading | 2560×1440, 10,800 CSS pixels in 6.017 seconds, 361 animation intervals and 361 DirectRenderer draw events between the scroll markers. 60.00 fps. |
| Frame timing | 95th percentile 16.8 ms, worst 17.2 ms. No long tasks over 50 ms reported by PerformanceObserver. |
| Console | No warnings, errors or uncaught exceptions. |
| Keyboard | Home, Page Down, Page Up and End reached scroll positions 0, 787, 0 and 6750. |
| Chapters | All 14 chapter numbers matched the expected scroll positions. The live panel remains clear of the active text in the captures. |
| Contrast | Minimum 6.37 to 1 desktop and 6.11 to 1 mobile. Body text reached 8.11 and 7.78 to 1. |
| Reduced motion | Three sampled positions displayed decoded stills 0, 2 and 6 with a 250 ms opacity transition. No WebGL canvas was mounted. |
| WebGL disabled | All three positions displayed the decoded finished panel. |

The trace measures a scripted, linear full-page scroll in headless hardware-accelerated Chrome. Timing can change with system load and device. Contrast compares the full-opacity text colors with the brightest pixel of each CSS workshop background. It excludes moving dust and transition frames. The mobile checks emulate touch and viewport dimensions on the same GPU.

## Fix list

1. **Resolved before capture** — A4, `src/gl/scene.ts`. The corrected camera offset keeps the panel above the copy on mobile. Verified at all seven positions.
2. **Resolved before capture** — A5, `src/styles/story.css`. Reduced motion leaves the opacity transition available on stills. Verified in Chrome.

No open defects in these checks.

## Repeat

Run `npm run build`, then `npm run preview -- --port 4193`. In another terminal, run `node docs/qa/run.mjs` with Chrome installed. It writes the per-position PNGs, measurements and compressed trace. To use a different preview URL, pass it as the first argument. Import the trace into the Chrome DevTools Performance panel and examine the interval between the scroll-start and scroll-end marks.
