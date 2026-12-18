# Naqsh build log

## Live workshop revision

The live workshop now covers ten viewport heights of scrolling. A 540 px wheel input at 1440 × 900 advances the carve by 6%, down from 8%. Chapter jumps take 1.3 seconds. Reduced motion keeps the shorter distance.

The speaker button enables procedural Web Audio. The cutting edge controls scraping and emits free-moving shavings. The mallet drives a wood knock and a burst of chips. The [sound check](../scripts/sound-test.mjs) measured output for each pass, including reverse strikes, and silence during a tool lift and after scrolling stopped.

The landing page now renders the tools and the walnut in the same Three.js scene. The former study link returns to the landing page. Scroll position controls tool position and carving depth. Drag to change the angle or choose Inspect 3D for a closer look. A pencil, chisel, mallet and gouge are visible. The hands are outside the frame. The shader groups several fine cuts into each pass.

- The [production build](workshop/build.txt) passed strict TypeScript and Vite. Chrome loaded the GLB and WebGL2 scene without console errors or media controls. [Desktop and mobile screenshots](workshop/sheet.jpg) show the seven stages and inspection mode.
- [Reverse scroll](workshop/reverse.txt) matched at the seven sampled positions in both viewports. Chapter navigation, return to the start, zoom, drag and Escape passed.
- [Chrome trace](workshop/scroll.json.gz) and [measurements](workshop/trace.json) recorded 60.00 fps with sound enabled at 2560 × 1440 on Intel Graphics with no tasks over 50 ms during the scripted scroll. The worst interval was 17.1 ms. Device performance will vary.
- [Network and fallback tests](verification.json) measured 1,045,153 gzip-compressed bytes excluding fonts. Panel ready took 1.67 seconds on simulated fast 4G. Reduced motion uses chapter stills and browsers without WebGL2 show the finished carving.

Run node scripts/workshop-test.mjs against the production preview on port 4193 to regenerate the live workshop screenshots. The notes below describe the earlier version.

## Initial build

The source brief and photo are local references only. See SPEC.md for the interface and assignment table. Three concurrent worker slots are available. Work is staggered within phase 1.

- Master established the chapter and texture contract before starting work. Searched for Three, WebGL, GSAP, scroll, design, performance, accessibility and Playwright skills. Selected the installed UI UX Pro Max guidance and native Playwright/Chrome tooling. No third party skills installed.
- A2, A3, A5 started in parallel. Master installed dependencies and checked local Chrome for hardware WebGL2 (Intel Direct3D11).
- A1 accepted. Read copy and checked GI specification, Global InCH and Incredible India evidence. Seven chapters, 12 to 25 body words. The dark line represents pencil according to the documented practice. Citations live in sources.md.
- A2 accepted. Read generator and preview script, inspected all four channels and rendered them through the shader. Natural mirrored vines, flowers, scalloped centre and a separate scrolling border echo the reference. The 1536×1024 maps took 104 ms in Chrome on the review run. Worker isolates this step.
- A3 accepted. Read material, shader and test page. Exercised the sliders with the pattern to produce seven original WebP stills and reviewed the series for grain, sketch, deep shadows and polished finish.
- A5 accepted after one correction. The initial reduced-motion reset would suppress the required still crossfade. Scoped reset to controls and verified reverse scroll at 14 positions across two viewports. The alternating chapter number and progress bar were identical going up and down.
- A4 and A1 were assigned as slots opened. The session was interrupted after the scene and copy files were written. Master resumed review of the files in place. A6 assigned the final phase 1 slot.
- A4 accepted on correction. Master rejected the first 390×844 rendering because the vertical lens offset put the board over the heading. A4 reversed the sign. Master reviewed all seven new mobile captures. Tilt moves gradually under a desktop pointer. A touch context holds the tilt constant and varies the lamp. Scene RAF stops on document hide.
- A6 accepted. Reviewed the seeded particles and matched their sampling interval to the material. Intercepting WebGL draws during chapter navigation confirmed at most one draw per effect in a frame. The independent test recorded 420 motes and up to 80 shavings in the sample, zero in the low-core and reduced-motion samples.
- Integration complete. Original WebP exports replace animation for reduced motion. The no-WebGL view uses the finished panel throughout. Progress reports map completion, module load, scene setup and the first rendered frame. The loading overlay fades over 240 ms.
- A7 accepted. Read the test harness and report, inspected the desktop and mobile captures and checked the trace. [QA report](qa/report.md) includes the fix list. Independent rerun after the loading overlay change produced [final checks](final-checks.json) and a [second trace](final-trace.json.gz). All 14 captures reviewed. No outstanding failures at the requested viewports.

## Original panel verification

|Check|Evidence|
|---|---|
|Fresh install|Copied source, public files, lockfile and project config to an empty directory. npm install, npm run build and npm run dev passed. Chrome loaded the title and one live scene. No reference image was present in the clean test.|
|Production|Strict TypeScript and Vite passed with zero warnings. No console warnings or errors. Chrome 158 on Intel Graphics via D3D11.|
|Performance|Measured 60.00 fps in both 2560×1440 Chrome traces. The second trace had a 17.0 ms worst animation interval. No tasks over 50 ms during either scroll. An additional untraced run during concurrent QA measured 58.5 fps. An isolated repeat reached 60 fps. Results depend on GPU and system load.|
|Network|The original test measured 960,585 bytes for all gzip-compressed production files excluding fonts, including alternate stills. At simulated 4 Mbps down, 2 Mbps up and 40 ms latency, FCP was 368 ms and panel-ready was 959 ms. The full reveal including the fade was about 1.20 s. Panel-ready is an application timing mark after the first render.|
|Interaction|Seven scroll positions matched on reversal at each viewport. Keyboard Home, Page Down, Page Up, End, chapter jump and replay passed. The stills crossfade in 250 ms. Minimum measured full-opacity text contrast was 6.11 to 1. Touch and reduced motion were emulated in desktop Chrome.|

Use npm run build then node scripts/verify.mjs to repeat the independent network and rendering checks. With npm run preview -- --port 4193 running, use node scripts/navigation.mjs and node scripts/reverse.mjs live for menu, effect draw counts and reverse scroll. The tests use the locally installed Chrome channel.

