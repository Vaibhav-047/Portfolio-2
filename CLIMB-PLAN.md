# The Climb: One Shot, One Blade

> Decided 1 December 2026: **realism**, using the Blender renders, on branch `realism-climb`. Section 4 (ink) no longer applies. Built so far: realistic grove opening, depth fly-through, slash anywhere, Supremo AI commands.

One continuous camera move up one ink mountain, from a misty grove to sunrise at the summit. Scrolling climbs. Dragging cuts. Your projects shape the world.

**Success test:** someone who has never seen it cuts something within 10 seconds, remembers one project by what it did, and can still reach any fact in two clicks.

## 1. What I checked first

| Finding | What it means for the plan |
|---|---|
| The prototype averaged 8.3ms a frame here, with about 190 pieces, on OGL | Stay on OGL. No Three.js |
| PERPLEX's models are 137MB and 786MB | No model on this site. Use real, pre-recorded scores for five sentences, and link to PERPLEX for typing your own. **This replaces my earlier "type any sentence" idea** |
| SYNAPSE needs a visitor's Groq key, and its README work was tested on mocked replies | Replay a stream, labelled "Recorded" or "Simulated", whichever is true |
| The world tree's textures total about 25MB; its model is 2.3MB | Use a simplified tree with ink shading and no textures |
| Supremo AI parses commands with fixed rules | A tiny version of that idea works here, with no AI needed |
| Blender is installed | Models can be built by script, as you did for the tree |
| Another session is doing a *realism* pass on the old design, uncommitted, in this folder | The two directions conflict. See section 9 |

## 2. The climb

Each stop has **one thing to cut, one thing to learn, one quiet moment.** Scrolling is never blocked: pass by and the stop opens on its own.

| # | Stop | Light | The cut | What it gives |
|---|---|---|---|---|
| 1 | Bamboo grove | Mist before dawn | The grove | Name, role, pitch |
| 2 | Cedar pass | First sun | Ropes holding a banner | About, and the path so far |
| 3 | The forge | Morning, furnace glow | Four straw targets | HTML, CSS, JavaScript, Python, each with its proof |
| 4 | Command shrine | Noon | The bell rope | **Supremo AI** |
| 5 | The ridges | Maple dusk | A cloud bank | **PERPLEX** |
| 6 | Lantern bridge | Blue hour | Lantern cords | **SYNAPSE** |
| 7 | Scroll stair | Night | Ten cords | Pull requests, live from GitHub |
| 8 | Snow temple | Moonlit snow | Snow off the bell | Education |
| 9 | The summit | Storm, then sunrise | The moon | World tree, the duel, contact |

Nine stops, about 9 to 11 screens of scroll. The current page is over 20.

## 3. Projects that change the world

- **Supremo AI.** Type or pick: "make it snow", "bring night", "call the birds", "ring the bell". A fixed list with synonyms. Unknown commands get an honest "I don't know that one". "Delete everything" is refused, which demonstrates its safety check.
- **PERPLEX.** Five sentences, real recorded scores. Each token becomes a ridge as tall as it was surprising, and water rises to the mean. The ridges *are* the mountains around you.
- **SYNAPSE.** One reply streams across the bridge: tokens light lanterns, pauses leave gaps, and the numbers appear as it goes.
- **Personal portfolio.** The tree stands at the summit. Its leaves carry the light when the sun rises.

Each also has a plain panel: problem, solution, stack, what works, what is simulated, live link, code.

## 4. Look

- **Ink, not realism.** The prototype's outline, wash and paper grain, pushed looser: broken outlines, drier strokes, less green.
- **Two colours and one accent per stop.** Red is reserved for the blade's effects and your seal.
- **Text sits in bare paper**, areas of the scene left unpainted. No card boxes. Real HTML, contrast measured at every stop.
- **One ambient effect per stop**, and none while someone is reading.
- **Black-and-white freeze:** grove, ridges, moon only.

## 5. How the cut grows

1. Any stroke, any angle (working now).
2. Different materials: rope snaps and drops, paper parts, cloud opens, snow slides.
3. Fallen pieces roll apart and fade sooner, fixing the pile-up.
4. A **Cut** button and key at every stop; nothing needs a drag.
5. On touch, a horizontal swipe cuts and a vertical swipe scrolls. **This is the biggest interaction risk, so it is tested first.**

## 6. Structure

```
climb/
  index.html, main.tsx     page and scroll
  path.ts                  camera path, light and stop positions (pure, tested)
  cut.ts                   from prototype (tested)
  engine.ts, shaders.ts    renderer and ink pass
  stops/*.ts               one file per stop: build, update, cut, dispose
  ui/*.tsx                 text panels and stop list
  data/perplex.json, synapse.json
```

- **Reuse:** `src/data/*`, `src/Recruiter.tsx`, `src/lib/{audio,audioEngine,github,faq,duel,state,store,time}.ts`, `src/components/{Archivist,Settings,ui}.tsx`, the prototype.
- **Retire at the end:** map, old sections, rooftop run, guided tour, weather options, painted backgrounds, old effects engine. Moved to `archive/`, not deleted.
- **Only the current stop and its neighbours are loaded.**

## 7. Budgets

| | Desktop | Phone |
|---|---|---|
| Frame rate | 60fps | 30fps or better |
| First load | 1.5MB | 1MB |
| Whole climb | 5MB | 3MB |
| Draw calls per frame | 300 | 120 |
| Starting JavaScript (gzip) | 200KB | 200KB |

Quality drops automatically: resolution, then distant stalks, then ink bleed. Without WebGL or with reduced motion: nine still ink images and the same text.

## 8. Build order

| Step | Work | Continue only if |
|---|---|---|
| **0. Safe start** | Checkpoint current work; settle section 9 | Nothing can be lost |
| **1. Risk slice** | Grove, cedar pass and ridges joined by one camera move; touch test | It feels like one shot, and works on your real phone |
| **2. Whole mountain** | All nine stops in rough shapes, real text, stop list, Recruiter Mode | A stranger can find your projects and contact |
| **3. Living projects** | Shrine, ridges, lanterns, scroll stair | Each is clear without explanation |
| **4. Summit** | Duel (optional to play), cutting the moon, sunrise, tree, contact | The ending beats the opening |
| **5. Finish** | Sound, ink polish, loading, accessibility, phones | Budgets met |
| **6. Swap** | Becomes the home page; old site to `archive/` | You approve it |

My guess is 6 to 9 working sessions of this size. Step 1 will make that estimate trustworthy. If Step 1 fails, the fallback is the grove alone as a new hero on the existing site.

**Tests:** cutting maths, camera path continuity, command parsing, PERPLEX data (scores and mean agree), GitHub fallback, touch swipe decision. Browser checks at 375, 768, 1024 and 1440px, plus keyboard only and reduced motion.

## 9. Decisions for you

1. **Ink or realism?** *My pick: ink.* Pause the realism session so two sessions are not rebuilding the same site in opposite directions.
2. **Checkpoint?** *My pick: yes.* A local commit of everything on a new branch, not pushed. Many unfinished changes have no backup right now.
3. **New pitch line?** *My pick:* "I build interfaces you can feel."
4. **Still missing:** resume link, a portrait if you want one, the duel's secret, and whether Khoj AI should appear (its link returned 404).

## 10. Left out on purpose

No AI model on the site, no multiplayer or high scores, no blog, no 3D character walking, no photorealism, no forced games. The world commands are a fixed list.
