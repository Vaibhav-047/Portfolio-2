# THE QUIET BLADE: realism pass

Rebuild the visuals of the existing portfolio in this folder so it looks like a cinematic, realistic film set instead of a flat painting. Replace **every background, model, character and lighting setup**. Keep the content, the structure and everything that already works.

Target feeling: the first ten seconds of a big-budget samurai film. Wet roof tiles catching moonlight, real fog between real mountains, cloth that has weight, fire that lights the room. Dark, quiet, expensive. Then one sudden, precise cut of steel.

## 1. Do not change

- `src/data/portfolio.ts`, `src/data/contributions.ts`, `src/data/github-snapshot.json`: no text, link, skill, project or pull request changes. Never invent facts. Never show a TODO.
- Recruiter Mode, Archivist, guided tour, settings, deep links, map progress, duel rules and timing (`src/lib/duel.ts`), easter eggs, keyboard use, reduced motion, the no-WebGL fallback.
- The six places, their names and their Japanese titles. *The cut* stays the signature move, reserved for the same five moments.
- Palette tokens, fonts, and originality rules: no name, character, art, interface or music from any existing game or film. No one-armed hero, no full-screen red kanji, no gore.

## 2. What is wrong now (checked in the browser at 1440 × 900)

| Place | Problem | Must become |
|---|---|---|
| Hero | Flat black figure with no light on it; scarf is a flat orange shape; moon is a white disc; trees are stacked triangles; castle is blurred blocks | Lit 3D figure with rim light and real cloth; a cratered moon that glows through cloud; dense conifers; a timber and stone castle with real roof curves and tile detail |
| Map | The mountain is a blue trapezoid with hard edges | A rendered miniature landscape: carved relief on a table, lit by candle, with real terrain and tiny buildings |
| Cedar Dojo | Cut-out trees on an empty white band; blank ground; posts float | Misty cedar forest with depth, mossy ground, worn timber veranda, dew, low sun shafts |
| Ember Forge | Fire is a blurred orange blob; blades are wavy lines; half the frame is empty | Brick hearth with volumetric fire, glowing coals, an anvil, real steel blades with a temper line, soot, tools on the wall |
| Hall of Scrolls | Shelves are rows of dots; the floor is a glowing yellow grid; scroll marks are squiggles | A deep wooden archive with real shelves and rolled scrolls, paper windows, dust in the light shafts |
| Broken Battlement | Toy castle; flags are flat; stones are trapezoids | Collapsed stone rampart, weathered banners, ember-lit dusk, smoke in the valley |
| Lantern Temple | Cottage shape, floating snow caps, plain lanterns | Snow-loaded temple roof, stone lanterns that light the snow around them, footprints, falling snow with depth |
| Signal Tower | So dark it is nearly unreadable; tower is a grid of lines | Rain-soaked timber watchtower on a cliff, lightning rim light, wet rock, sea of cloud below; lighting the beacon visibly relights everything |
| Finale | Figure looks like a chess piece and floats across the moon | A real leap silhouette with a cloak that folds, opens and trails |
| Duel | Two flat cut-outs; grass is straight lines; the moon has three grey ovals | Two rendered, lit fighters with real sword poses, wind-bent reeds in three depths, ground mist |
| Rooftop run | Plain boxes with yellow squares | Textured tiled roofs, lit paper windows, parallax city and ridge, animated runner |
| Title plates | Large jagged black brush blocks hide up to a third of the art | Text sits in the dark area of the picture, with a soft gradient only where contrast needs it |

## 3. How to make it realistic

Blender is installed at `/Applications/Blender.app` and Cycles can use the Mac's GPU (Metal). Use it headless from scripts in `scripts/blender/`, one command per scene, so every image can be re-rendered.

**Use pre-rendered Cycles scenes with depth, played back in the existing OGL canvas.** This looks far better than real-time 3D, stays fast on a phone, and keeps the current engine. Do not add Three.js or another 3D engine.

For every scene render, from one camera:
1. **Beauty plates** split into 3 to 5 depth layers (sky, far, middle, subject, foreground) with alpha. Render each layer with the hidden parts filled in, so parallax never shows holes.
2. A **16-bit depth map** per scene, used for depth parallax, fog that sits between objects, and focus pull.
3. A **light pass per key light** (moon, fire, lantern, lightning, beacon) as separate images, so the shader can flicker, dim and switch lights live.
4. A **mask** for anything that moves in the wind (scarf, banners, branches, grass, smoke).

Rules for realism:
- Real-world scale, real lens (28 to 50 mm), shallow depth of field, filmic tone (AgX), physically based materials with roughness variation, dirt, moss, wetness and edge wear. Nothing perfectly straight, clean or evenly spaced.
- One strong key light per scene, a cool fill, a thin rim on the subject. Volumetric fog in every exterior.
- Trees, rocks, tiles, scrolls and grass are instanced from several varied models. No repeated shape may be recognizable.
- **The hero is one 3D model used everywhere** (hero, finale, duel, rooftop run): hooded, seen from behind or in shadow, layered cloak, leg wraps, sheathed sword, vermilion scarf. Run real cloth simulation for cloak and scarf. No visible face.
- **The rival** is a second model: wide straw hat, long coat, drawn sword.
- Render animation as sprite sheets: hero idle (48 frames, looping scarf and breathing), meditation, run, jump, grapple, leap; each duel pose and transition (guard, wind-up, strike, deflect, stagger, finish).

**Assets you may download, only from Poly Haven and ambientCG (CC0):** sky lighting, textures, rocks, trees, plants. Show me the list with sizes before downloading. Record every file and its source page in `ASSETS.md`. Everything else must be modelled by script or be original. If something cannot be made to look real, say so and show me the best version instead of pretending.

## 4. The twelve shots

1. **Hero:** standing on a wet tiled ridge above the valley, castle across the gap, moon behind cloud. Four lights (dawn, dusk, night, snow) from the same camera, really relit, not recolored. Keep the left 40% dark and calm for the name.
2. **Map:** the carved table relief, camera slowly drifting; hovering a place lights a tiny lamp there and moves the focus.
3. **Cedar Dojo**, 4. **Ember Forge**, 5. **Hall of Scrolls**, 6. **Broken Battlement**, 7. **Lantern Temple**, 8. **Signal Tower** (storm and beacon-lit): as in the table above.
9. **Four project scenes:** gorge with waterfall, bamboo grove, night harbor, mountain beacon chain.
10. **Finale leap**, 11. **Duel field**, 12. **Rooftop city**.

## 5. Motion and effects

Every effect must react to the scene's depth and light.

- **Camera:** slow push-in on arrival, mouse parallax from the depth map, focus pull from foreground to subject, handheld drift under 2 px, letterbox bars during the intro, travel and finale.
- **Wind:** one shared value drives scarf, cloak, grass, banners, branches, smoke, hanging tags, lanterns and flames together, with gusts that visibly travel across the frame.
- **Fog:** layered, moving between depth planes, parting around the cursor.
- **Fire and lantern light:** flicker that changes the light pass, with embers and heat haze.
- **Rain:** streaks at three depths, splashes on surfaces, wet reflections, drops on the lens. Lightning relights the whole scene from its light pass, softly, at most once every 10 seconds.
- **Snow and leaves:** depth-sorted, some out of focus close to the lens, lit by nearby lanterns.
- **Smoke:** soft, lit, drifting with the wind, in the forge, the battlement and the beacon.
- **Travel:** a rope with real physics is thrown, snaps taut and whips the camera forward through the depth layers.
- **Seal stamp:** paper ripples outward from the impact.
- **Section changes:** dissolve by depth (far to near), so the new place emerges from the fog.
- **Post:** gentle bloom, film grain, vignette, slight lens color fringing, one consistent grade per place. No effect may reduce text contrast.

Text panels stay readable paper and lacquer, with real photographed or rendered material, soft contact shadows and no jagged black plates.

## 6. Performance and quality limits

- 1920 px, 1280 px and 800 px versions in AVIF with a WebP fallback. Hero first load at most 900 KB on desktop and 400 KB on mobile. Each other scene at most 700 KB, loaded one scene ahead. All visuals at most 25 MB.
- Sprite sheets load only when their mode opens. Duel and run each at most 3 MB.
- First-load JavaScript at most 170 KB gzipped. Largest paint under 2.5 s and Lighthouse mobile Performance at least 85, Accessibility at least 95.
- 60 fps on this Mac at 1440 px. Keep the automatic quality steps. Phones get two layers and no heavy post effects.
- Reduced motion and no-WebGL show the finished beauty image of each scene.
- Text contrast at least 4.5:1, measured over the real images. No sideways scroll from 320 to 1920 px.

## 7. Order of work

1. Render **one** finished shot: the hero at night, figure included. Put it in the site and stop. Show me a before and after. Continue only when I approve the look.
2. The other three hero lights, then the idle animation.
3. The engine changes: depth parallax, light passes, depth fog, wind masks.
4. The six places, one at a time, checking each in the browser at 375 and 1440 px.
5. Map, project scenes, finale.
6. Duel and rooftop run sprite sheets.
7. Remaining effects, title plates, polish, then the limits in section 6.

After each step: build, run the tests, look at the real page and fix what looks fake before moving on. Reject any render that shows flat shading, visible repetition, hard cut-out edges, floating objects or an empty area with nothing in it.

Keep the old art in `archive/painted/` so it can be restored. Do not commit, push or deploy unless I ask.

Finish with: before and after images of all twelve shots, what is fully realistic and what is not, the asset and license list, measured sizes and frame times, and anything not checked. Do not claim a check you did not run.
