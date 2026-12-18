# Build: "Naqsh" — a scroll-carved 3D landing page for Kashmiri walnut wood carving

You are the **Master agent**. You plan, split, review and integrate. You write very little feature code yourself.
Your job is to get a polished, 60fps landing page built by a team of sub-agents, each doing one small, verifiable task.

---

## 1. The experience (what the user sees)

A single page. A large **3D walnut-wood panel** sits fixed in the centre of a dark, warm workshop scene.

- **On load:** a plain, uncarved walnut plank. Real wood grain. Title: *"Carved in walnut. Kashmir."*
- **On scroll:** the panel gets carved, stage by stage, until it is a finished Kashmiri panel like `reference/artisan.jpg`
  (scrolling vine border → dense floral field → central cartouche). Scrolling **up** un-carves it, smoothly and exactly.
- **On cursor move:** the panel tilts toward the cursor (max ~8°, damped) and a warm **raking light follows the cursor**,
  like the craftsman's lamp. Raking light is what reveals relief depth, so moving the mouse should make the carving "come alive".
  Dust motes float in the light.
- **On the sides:** real HTML text (not canvas) narrates each stage, alternating left/right. The panel drifts slightly away from the text.
- **At the end:** camera pulls back, the finished panel gets polished sheen, and a closing CTA appears.

### Chapters (scroll is the timeline)

| # | Scroll | Stage | What the 3D panel does | Side text gist |
|---|--------|-------|------------------------|----------------|
| 0 | 0–8%   | Hero        | Raw plank, close camera, light grain shimmer | Title + one-line intro |
| 1 | 8–20%  | The Wood    | Grain intensifies, light sweeps across | Walnut (*Juglans regia*), why Kashmir's walnut is prized |
| 2 | 20–35% | The Design  | The *naqash*'s ink lines draw themselves onto the wood | The pattern is drawn first by a designer |
| 3 | 35–55% | Grounding   | Background cut away, motifs rise in low relief; carving front sweeps across | Rough cutting with mallet and chisel |
| 4 | 55–75% | Undercut    | Depth and shadows deepen, motifs look undercut | Deep / undercut carving |
| 5 | 75–88% | Detail      | Leaf veins, petals, fine texture appear | Motifs: chinar leaf, lotus, grape vine, rose, iris |
| 6 | 88–100%| Finish      | Polish: colour deepens, sheen rises, camera pulls back to full reveal | Legacy of the craft + CTA |

At the moving **carving front**, the freshly cut wood is lighter in colour and small wood shavings spray off.

---

## 2. References

- `reference/artisan.jpg` — the main visual target (panel layout, motif density, warm workshop light, mood).
- Pinterest: https://in.pinterest.com/pin/589760513680602796/ , https://pin.it/64Lx94gyl , https://pin.it/6YMhVQ9w5
- **Visual reference only.** Do not use any reference photo as a texture or ship it in the build (copyright). All carving textures are generated procedurally by us.

---

## 3. Tech stack (fixed — do not swap)

- Vite + TypeScript (strict) + **Three.js** (vanilla, no React)
- **GSAP ScrollTrigger** for scroll → progress, **Lenis** for smooth scroll
- No other runtime dependencies without Master approval.

### Rendering approach (fixed)

Carving is a **shader effect on one subdivided plane**, not real geometry:

- **Height map** (R): final carved relief, generated procedurally (SVG motifs → canvas → blur → height).
- **Carve-order map** (G): per pixel, *when* it gets carved (0..1). Border first, then field, then cartouche, plus noise so the front looks hand-cut, not a clean wipe.
- **Detail map** (B): fine veins/petal lines, only revealed in stage 5.
- **Sketch map** (separate texture or A): ink outlines for stage 2.
- Vertex shader displaces by `height * carved(progress, order)`. Fragment shader uses a normal map derived from the same masked height, plus fresh-cut tint at the front and polish/sheen driven by `uPolish`.
- Mesh density: 512×512 desktop, 256×256 mobile. Generate textures once at load (in a Web Worker / OffscreenCanvas if > 100 ms) or pre-bake at build time.

---

## 4. Shared contract (Master writes this FIRST, before any worker starts)

Create `src/core/contract.ts`. Workers code against it and **never edit it** — only the Master may change it.

```ts
export interface CarveState {
  progress: number;                 // 0..1 overall scroll
  sketch: number;                   // 0..1 per-stage progress, derived from progress
  rough: number;
  deep: number;
  detail: number;
  polish: number;
  chapter: number;                  // 0..6
  pointer: { x: number; y: number };// -1..1, already damped
}
export const CHAPTERS: { id: number; start: number; end: number; key: string }[];
// Uniform names used by the material:
// uHeightOrder, uDetail, uSketch, uSketchP, uRoughP, uDeepP, uDetailP, uPolishP, uLightPos, uTime
```

Also write `SPEC.md` (this prompt, condensed) and a **file ownership table**. One file, one owner.

---

## 5. Team — spawn these agents, small tasks, clear ownership

Before spawning, run **`/find-skills`** (or your skills search) for: three.js / WebGL shaders, GSAP / scroll animation, frontend design / UI-UX, web performance, accessibility, Playwright / browser testing.
Install/load only the ones that are clearly useful. Tell each worker which skills to use.

Run Phase 1 agents **in parallel**. Each gets: the contract, its owned files, its acceptance checks, and the rule
*"Edit only your owned files. If you need a contract change, stop and ask the Master."*

### Phase 1 — parallel workers

| Agent | Owns | Task | Done when |
|-------|------|------|-----------|
| **A1 Research & Copy** | `src/content/chapters.ts`, `docs/sources.md` | Write side text for all 7 chapters (≤ 45 words each, a heading + body). Use only facts you can cite. | Every claim has a source in `sources.md`. Uncertain claims removed, not hedged. |
| **A2 Pattern Generator** | `src/textures/*` | Procedural Kashmiri motifs (chinar leaf, lotus, grape vine scroll, rosette, paisley) with mirror symmetry; output height, carve-order, detail and sketch maps. Layout matches the reference: border / field / central cartouche. | Writes preview PNGs to `docs/previews/` for each map. Generation < 1.5 s on a mid laptop. |
| **A3 Carving Material** | `src/gl/carveMaterial.ts`, `src/gl/shaders/*` | `ShaderMaterial` implementing §3 with the contract uniforms. Works with placeholder textures until A2 delivers. | Test page with sliders for each uniform renders every stage correctly. |
| **A4 Scene & Interaction** | `src/gl/scene.ts`, `src/gl/pointer.ts` | Renderer, camera, workshop lighting, cursor tilt + raking light follow (damped lerp), resize, DPR clamp `min(dpr, 2)`, pause when tab hidden. | Tilt feels weighty, never jittery. No per-frame allocations. |
| **A5 Scroll & Layout** | `index.html`, `src/styles/*`, `src/scroll.ts` | Sticky canvas, alternating side text, Lenis + ScrollTrigger mapping scroll → `CarveState`. Design: dark workshop, warm walnut/amber palette, serif display + clean sans, generous spacing. | Progress is a pure function of scroll position. Scrolling up reverses exactly. |
| **A6 FX** | `src/gl/fx/*` | Instanced wood shavings at the carve front, dust motes in the light cone. Hard caps on particle counts. | ≤ 1 draw call per effect. Disabled automatically on low-end / reduced motion. |

### Phase 2 — integration (Master)

Wire everything in `src/main.ts`. Add: loading screen with real progress, WebGL-unavailable fallback (static image of the finished panel), `prefers-reduced-motion` mode (no tilt, no particles, stages crossfade).

### Phase 3 — QA agent (A7, after integration)

- Playwright screenshots at scroll 0 / 15 / 30 / 45 / 65 / 80 / 100 % at 1440×900 and 390×844 → `docs/qa/`.
- Chrome performance trace of a full scroll: report FPS and any long task > 50 ms.
- Check: console clean, `npm run build` clean, no TS errors, reduced-motion works, keyboard scrolling works, text contrast ≥ WCAG AA.
- Output a numbered fix list with file + owner. Master routes fixes back to the owning agent.

---

## 6. Master review loop (mandatory)

After **every** worker returns:

1. Read its diff. Reject edits outside its owned files.
2. Run its "Done when" check yourself. Look at the preview images / screenshots — do not trust the worker's summary.
3. Compare against `reference/artisan.jpg`: does it look like Kashmiri walnut carving, or generic "noise relief"? Generic = reject with specific notes.
4. Send back concrete fixes, or accept. Max 3 rounds per task, then do it yourself.

Keep a `docs/progress.md` log: task, agent, status, what was rejected and why.

---

## 7. Definition of done (all must be true)

1. `npm install && npm run dev` works from a clean clone; `npm run build` has zero errors/warnings.
2. **60 fps** during a full scroll on a mid-range laptop (Chrome, 1440p); no long tasks > 50 ms after load.
3. Scroll is fully reversible and deterministic; no jumps between chapters.
4. Cursor tilt + light follow are smooth on desktop; on touch, a slow automatic light drift replaces them.
5. The finished panel at 100 % is clearly recognisable as Kashmiri walnut carving next to the reference.
6. Side text is real, cited, readable, and in sync with the carving stage it describes.
7. Total transfer < 1.5 MB gzipped (excluding fonts); first meaningful paint < 2 s on fast 4G.
8. Reduced-motion and no-WebGL fallbacks both work.
9. QA screenshots and perf trace are in `docs/qa/`, and `docs/progress.md` is complete.

Do not report done until you have run every check above yourself and attached the evidence. If something fails, say what failed and why.
