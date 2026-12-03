# BRIEF R1 — "Merry Christmas" decorate-the-tree (3D scene + look)

You are building run 1 of 2 for a small private Christmas gift web page. The owner sends the link to their partner on the evening of 24/12. She opens it on her PHONE (portrait, ~390×844). Goal of the whole piece: a cosy, premium-looking 3D toy room where she decorates a Christmas tree; when the star goes on top the room lights up and a gift opens with "Merry Christmas!".

The owner asked for **the most realistic and sharp 3D possible, in a cute chibi toy style** (think high-end vinyl/felt collectible toys photographed in a warm room — not low-poly, not flat cartoon).

## Project (already set up — do not change tooling)
- Folder: this repo. `package.json` has `three@0.187` and `vite@8`. `node_modules` installed. **No network inside your sandbox** — do not npm install anything new. Use `npm.cmd` / `npx.cmd` (PowerShell .ps1 shims are blocked).
- Create `index.html` + `src/*.js` (plain ES modules, no TypeScript, no framework). Import three via `three` and `three/addons/...`.
- `npm.cmd run build` must succeed (output `dist/`, use `base: './'` in `vite.config.js`).

## R1 scope (this run): the scene, the characters, the rendering quality. Interaction comes in R2.
1. **Room** (portrait-friendly framing, camera slightly above, looking at the tree): cosy corner — wood plank floor (procedural canvas texture with grain + normal-ish variation), knitted rug, warm plaster wall with a window showing a dark-blue night outside, a small sofa/armchair, a fireplace or warm lamp glow. Everything procedural (geometry + CanvasTexture). No downloaded assets.
2. **Christmas tree** in the centre: layered, bushy, soft-looking (stacked cone tiers made of many needle-ish clusters or displaced geometry — NOT 3 plain cones), subtle snow-dust tips optional, a wooden/fabric pot or tree skirt. The tree starts **bare** (no ornaments). Export from the module a function to get valid attach points on the tree surface (R2 will snap ornaments there) and the star socket position at the top.
3. **Chibi Santa** asleep on the sofa: big round head (~1/2 body height), rosy cheeks, closed eyes, soft fluffy white beard and hat trim (e.g. many small spheres / instanced puffs with sheen), red felt suit (MeshPhysicalMaterial with `sheen`), black belt with gold buckle, mittens, boots. Idle animation: slow breathing, head nodding, a floating "Z z" made of 3D shapes (no text font needed — build the Z from boxes). Must read as cute and finished, not as a stack of primitives: use smooth high-segment geometry, `LatheGeometry`/`CapsuleGeometry`, rounded joins, soft subsurface-ish colours.
4. **Chibi cat** curled next to Santa, slow tail sway.
5. **Ornament set** (for R2's tray) built and exported as factories: glass baubles (MeshPhysicalMaterial transmission or clearcoat + iridescence, 3 colours), candy cane, gingerbread man, small gift, felt heart-free (keep it Christmas, not romantic), string of warm fairy lights (emissive bulbs), and a **gold star** topper (beveled star via ExtrudeGeometry, metallic). Put them on a small display shelf/tray at the bottom of the view for this run so they can be reviewed.
6. **Lighting & rendering (the most important part)**:
   - `WebGLRenderer` with SRGB output, `ACESFilmicToneMapping` or `AgXToneMapping` (choose what looks best), physically correct lights.
   - Environment reflections from `RoomEnvironment` via `PMREMGenerator` (no HDRI download).
   - One warm key light that casts soft shadows (PCFSoftShadowMap, tuned bias), warm fill, cool moonlight from the window, small warm point light from fireplace/lamp with gentle flicker.
   - Post-processing via `EffectComposer`: render into a **multisampled render target (samples: 4)** so edges stay sharp (antialias on the renderer does nothing with a composer), selective-looking bloom tuned so only emissive bits (lights, star, fireplace) glow, `OutputPass` last. Optional subtle vignette.
   - `setPixelRatio(Math.min(devicePixelRatio, 2))`. A simple adaptive-quality guard: measure fps over ~2 s, if < 40 drop pixel ratio to 1.5 then 1 and lower shadow map size.
   - Contact shadows / ambient occlusion feel under objects (a blurred shadow plane or baked radial gradient decals is fine).
7. **State hooks for R2**: expose a small API in `src/scene.js` (or similar): `setLightsOn(bool)` (dark cosy mood → full festive light; animate over ~1.5 s), `wakeSanta()` (stub animation: jump up + small dance loop), `showGift()` (a wrapped gift box appears under the tree; lid can open), `snowOutside(bool)` (particle snow visible through the window). For R1 add a hidden debug: pressing keys `1`…`4` triggers these so they can be reviewed.
8. **Mobile**: canvas fills `100dvh`, `touch-action:none`, `<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">`, handle resize/orientation. Framing must look composed at 390×844 portrait AND acceptable on a desktop landscape window (adjust camera FOV/distance by aspect).
9. **No on-screen text at all in R1** (the only text the final piece will ever show is "Merry Christmas!", added in R2). No external fonts, no CDN, no analytics.

## Quality bar
- Look target: a warm, softly lit miniature photographed with a good lens — gentle depth, rich materials (felt, glass, gold, wood, wool), no harsh black shadows, no z-fighting, no visible faceting on round shapes.
- Smooth on a mid-range phone: keep draw calls reasonable (InstancedMesh for needles/puffs/snow), total triangles < ~400k.
- Code organised: `src/main.js`, `src/scene.js`, `src/room.js`, `src/tree.js`, `src/santa.js`, `src/cat.js`, `src/ornaments.js`, `src/post.js`. Short comments only where non-obvious.

## Before you finish
- `npm.cmd run build` passes.
- If Chromium works in your sandbox, render a screenshot at 390×844 (e.g. a tiny Playwright script with `vite preview`) and save to `review/r1-mobile.png`, plus `review/r1-lights-on.png` after triggering lights on. Look at them and fix anything that looks crude before finishing. If you cannot launch Chromium, say so.
- Final message: what you built, file list, anything you could not do. Keep it short.
- Budget: work in one focused pass; don't dump long logs; no more than 2 build/screenshot review loops.
