# Naqsh
See PROMPT.md for full requirements and acceptance checks. Use Vite, strict TS, Three, GSAP ScrollTrigger, Lenis. Original procedural artwork only. Full viewport sticky dark warm atmospheric workshop, natural walnut slab at a striking three-quarter angle. Typography like an art book. Seven reversible chapters via src/core/contract.ts. Ink then rough then deep then detail then polish. Reveal mirrored vine border, dense floral ground and central cartouche in that order. Follow artisan.jpg for mood and motif density. Target 60fps, 1.5MB transfer excluding fonts, meaningful paint <2s. Keyboard and touch. Reduced motion crossfades, static fallback.
 
## File ownership and integration interfaces
|Owner|Files|Named exports / contract|
|---|---|---|
|A1|src/content/chapters.ts, docs/sources.md|chapters array of {heading:string,body:string} in order, exact hero title, closing CTA separate in UI|
|A2|src/textures/*, docs/previews/*|generate.ts exports generate(width=1536,height=1024): Maps synchronous, OffscreenCanvas safe, master runs in worker. RGBA packed, white raised, black ground, detail and sketch white strokes on black.|
|A3|src/gl/carveMaterial.ts, src/gl/shaders/*, material.html|createCarveMaterial(map: Texture): ShaderMaterial, updateCarveMaterial(material:ShaderMaterial,state:CarveState,time:number):void. A4 sets uLightPos vec3. Local 3x2 plane XY front +Z, height moves from 0 to -0.085 at ground. Include procedural photoreal grain.|
|A4|src/gl/scene.ts, src/gl/pointer.ts|createScene(canvas: HTMLCanvasElement,material: ShaderMaterial,state:CarveState,reduced:boolean) returns {scene:Scene,panel:Group,renderer:WebGLRenderer,start(tick:(time:number,dt:number)=>void):void}. seconds. Own RAF, pointer, resize, updates uLightPos local xyz, calls tick then renders. Slab 3x2x0.16, face z=0.|
|A5|index.html, src/styles/*, src/scroll.ts|setupScroll(state:CarveState,reduced:boolean):void sets state via setProgress, builds HTML narration from chapters. canvas#scene full viewport transparent. script /src/main.ts.|
|A6|src/gl/fx/*|index.ts exports createFX(scene:Scene,panel:Group,maps:Maps): (s:CarveState,time:number,dt:number)=>void. seconds.|
|A7|docs/qa/*|Playwright QA, trace, report|
|Master|all other files|main, worker, fallback, loading, reduced motion, test harness and review|
 
## Alignment
Desktop >= 800px. Hero, even chapter text LEFT, odd RIGHT. Text occupies x=6..37% or 63..94%, panel center x=67% or 33%, y=49%, projected width ~54-56vw capped for short screens. Mobile panel above y=34%, ~87vw wide, text below y=56%. Keep away from header and footer. Smooth lateral movement across chapter boundaries. Hero angle slightly rotated counterclockwise (top edge rises to right), left/bottom thickness and grain visible. Warm amber spotlight from upper left. Light position default (-2,2,1.6). Hero composition should feel physical, luxurious, tactile.
