# Art

Every image is an original render made by script in Blender (Cycles). No outside models, textures or photos are used, so there is nothing to license.

| What | Command |
|---|---|
| One hero light (night, dawn, dusk, snow) | `scripts/blender/hero.sh <light> <work folder>` then `node scripts/blender/export.mjs <work folder>/<light> <light>` |
| One scene | `scripts/blender/scene.sh <scene> <work folder>` |
| Every scene and sprite | `npm run render -- <work folder>` |
| Copy scenes and sprites to the site | `node scripts/blender/export-scenes.mjs <work folder>` (expects hero renders in `night/`) |

- `stage.py` camera, lights, materials. `land.py` hero landscape. `fore.py` hero roof, figure, maple. `places.py` all scenes. `fighter.py` duel and runner sprites. `sky.py`, `comp.py`, `post.py` sky and grading.
- `<scene>-d` is the depth map used for parallax. `forge-off` (low fire) and `tower-flash` (lightning) are blended live by the shader.
- The scarf and maple regions in `heroFrag`, the banner regions in `sway()` (`src/fx/shaders.ts`) and the moon click area in `Hero.tsx` match these compositions.
- The earlier painted art is in `archive/painted/`.
