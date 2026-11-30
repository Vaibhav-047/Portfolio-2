# Art prompts

Every painting is a stand-in made by `npm run art` (`scripts/make-art.mjs`). To replace one, export 1600×900 and 800×450 WebP over `public/art/<name>-1600.webp` and `<name>-800.webp`.

**Add to every prompt:** Ink wash (sumi-e) and gouache on paper, visible brush, mist between planes, long stillness. A mountain province in a mythic late-1500s Japan, an invented place. 16:9. No text, no lettering, no faces, no imagery from any existing game or film. Palette: #0B1020, #18233F, #22403B, #A9B8C4, #F2EAD9, #E2583E, #D8B15A, #DCE8F5.

## Hero: five layers, four lights
Files: `hero-{dawn,dusk,night,snow}-{sky,far,castle,mid,fore,sit}`. All layers of one light share one composition, and all four lights are identical in composition. Every layer but `sky` is transparent.

| Layer | Prompt |
|---|---|
| `sky` | Sky with a very large full moon centred at 72% across, 26% down, radius 7% of the width. Thin clouds. |
| `far` | Three planes of steep ridges, dark at the crest, dissolving to mist at the foot. Transparent above. |
| `castle` | A four-tier mountain castle at 60% across on a stone crag, a few lit windows. Transparent elsewhere. |
| `mid` | A cedar slope falling from upper left to lower centre, very dark, keeping the left third calm; small tiled roofs with lit windows along the foot. Transparent elsewhere. |
| `fore` | A tiled roof ridge at lower right with a cloaked, hooded figure standing on it, seen from behind, both arms under the cloak, a vermilion scarf blowing right. A maple branch at the top right corner. Transparent elsewhere. |
| `sit` | As `fore`, with the figure seated in meditation. |

Lights: **dawn** rose and pale gold mist. **dusk** burning maple orange. **night** deep indigo, stars. **snow** grey-blue, white roofs, white branch.
The shader bends the scarf (80–88% across, 53–63% down) and the branch (top right corner): keep them there, or edit `heroFrag` in `src/fx/shaders.ts`.

## Scenes
| File | Prompt |
|---|---|
| `map` | A province painted bottom to top: pine valley, river, a central mountain with a castle at its summit, mist bands. Small buildings at (18,79), (42,67), (24,48), (58,44), (80,62), (84,19) percent. |
| `mist` | Soft white mist bands, transparent. |
| `dojo` | A timber dojo at right in dawn mist, four wooden training posts, tall cedars. |
| `forge` | Inside a swordsmith's forge: glowing hearth, anvil, a rack of blades, one still hot. |
| `archive` | A hall of shelved scrolls in one-point perspective, a bright paper window at the end, hanging scrolls. |
| `battlement` | A ruined castle wall with banners under a burning maple dusk, castle at left, low sun at right. |
| `temple` | A snowbound temple at night, warm paper windows, lit stone lanterns, a bell. |
| `tower` / `tower-clear` | A timber signal tower on a dark summit in storm cloud. Identical composition: beacon lit, sky clear, stars and moon. |
| `final` | An enormous moon over ridges and mist, dark roof edges at lower left and right. |
| `waterfall` (project 1) | A red arched bridge over a waterfall gorge. |
| `bamboo` (project 2) | A path through tall bamboo toward light. |
| `harbor` (project 3) | Square-sailed boats on moonlit water. |
| `beacon` (project 4) | Signal fires on a chain of peaks at violet dusk, pines in front. |
