# Naqsh

**Live demo:** https://bsmjvd.github.io/kashmiri-woodcarving-3d-landing/

Install with npm install and start with npm run dev. The production commands are npm run build and npm run preview. The landing page ships from dist at the site root. The former study URL redirects to the same page.

Scroll or use the Chapters menu to move through seven stages. Move the pointer to change the lamp and tilt. Touch uses a drifting lamp. With reduced motion, each chapter dissolves to its own still. Without WebGL2 the page shows the finished carving alongside the story.

## Artwork

The texture worker mirrors hand-authored botanical curves and encodes height, order, fine cuts and lines into one RGBA texture. The shader synthesizes grain and relief. The supplied reference stays outside the build.

For the material controls, start npm run dev -- --port 5187 and open /material.html?pattern. Run node src/textures/preview.mjs to regenerate the map previews and node scripts/stills.mjs to refresh fallback images. These commands use Playwright with Chrome installed.

[Build and test evidence](docs/progress.md) · [Workshop screenshots](docs/workshop/) · [Chapter sources](docs/sources.md) · [Team interfaces](SPEC.md)


## Live workshop

The panel, tools and workbench share one Three.js scene. Drag to tilt the view. Inspect 3D centres the model and reveals zoom controls. Scroll or use Chapters while inspecting to change the cut. Exit 3D or Escape brings the text back at the current stage. Vertical touch swipes still scroll.

Use the speaker button to enable sound in the live scene. Web Audio synthesizes the pencil, gouge, chisel, mallet and polishing sounds locally. Pressure and speed control the scrape, and each mallet impact triggers a knock and a burst of shavings. Switching tabs mutes the workshop. Run `node scripts/sound-test.mjs` against the preview on port 4193 to check the sound levels, silent intervals and header controls.

The gouge source is art/gouge.blend. Run Blender 4.5 with --background --factory-startup --python-exit-code 1 --python scripts/gouge.py in this directory to rebuild the Blender model and public/gouge.glb. The chisel, mallet, pencil and shavings are built in src/gl. Each cutting edge follows the same passes that the texture worker uses to time the relief. Several fine cuts are grouped together in each sweep. The artist's hands stay outside the frame.

Run node scripts/workshop-test.mjs http://localhost:4193 against a running preview to check the live scene and generate screenshots. Run node scripts/verify.mjs after building for performance and fallback checks.
