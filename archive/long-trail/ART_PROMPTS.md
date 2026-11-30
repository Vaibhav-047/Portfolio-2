# Art prompts

Every painting on the site is a stand-in made by `npm run art` (`scripts/make-art.mjs`). To replace one, export it at 1600×900 and 800×450 as WebP and save over `public/art/<name>-1600.webp` and `<name>-800.webp`. No code change is needed, except for the hero and map (see notes).

**Add to every prompt:** Gouache painting, visible flat brushwork, matte pigment, long shadows, dust in the air, quiet. American frontier, 1893, an invented place. 16:9. No text, no lettering, no logos, no people's faces, no existing film or game imagery. Palette anchored in #1C1512, #33241B, #F1E4C8, #D9973B, #B5583A, #86A07F, #6C8CA3.

| File | Prompt |
|---|---|
| `hero-golden` | A river enters at the right of centre, bends right, then left, and widens toward the bottom through a canyon valley. A wooden railway trestle crosses the distance from 58% to 90% of the width, at 46% of the height. A small town with two smoking chimneys on the right bank. A lone rider, tiny, seen from behind on a dark bluff at lower right. The left third is a calm canyon wall in deep shadow. Golden hour, low sun right of centre. |
| `hero-dawn` | Edit of `hero-golden`, identical composition: cool rose dawn, mist on the river, sun just above the far ridge. |
| `hero-night` | Edit of `hero-golden`, identical composition: moonlit blue night, stars, warm lit windows in the town. |
| `map` | Hand-drawn survey map on aged paper: mountains top left and top right, a river down the middle, a railway left to right, pine woods lower right, dry grass lower left, a compass rose at right. Small drawings of a cabin, forge, depot, town, schoolhouse and telegraph pole. No lettering. |
| `ranch` | A timber ranch cabin with a porch right of centre, split-rail fence, golden meadow, one cottonwood, soft hills. |
| `forge` | Inside a blacksmith forge: brick hearth glowing at right, anvil left of it, tools hanging from a beam, dark timber. |
| `depot` | A small railroad depot at left, rails running to the horizon, a distant steam engine, a water tower at right, cool clear sky. |
| `town` | A mining town's main street seen head on, false-front buildings on both sides, a mesa at the end, dusty sunset, one far rider. |
| `school` | A white one-room schoolhouse with a bell tower on a green hill, autumn tree at left, white fence, soft sage light. |
| `telegraph` | A dusk hill with telegraph poles receding from lower left to a small lit hut at upper right, purple sky, sun on the horizon. |
| `farewell` | A rider seen from behind leaving along a pale trail toward a low sun between two mesas, dusk, wide empty sky above. |
| `bridge` (project 1) | A tall timber trestle across a deep red gorge over blue water, cool morning. |
| `windmill` (project 2) | A wind pump and a small red barn in tall golden grass, low sun. |
| `mine` (project 3) | A lantern-lit mine entrance in a dark hillside under a moonlit sky, rails running in. |
| `ferry` (project 4) | A cable ferry carrying one distant rider across a wide grey river, pines on the far bank, storm light. |

**Hero note:** the river shimmer, train and chimney smoke are drawn on top of the painting. After replacing it, update the coordinates in `src/data/heroGeometry.ts` (1600×900 space).
**Map note:** pin positions are in `src/data/places.ts` (1200×675 space).
