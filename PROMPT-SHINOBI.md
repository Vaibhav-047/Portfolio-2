Build a complete, production-ready interactive portfolio called **"THE QUIET BLADE: A Developer's Path"**, set in **Kagehara**, an original fictional mountain province in a mythic late-1500s Japan. It should feel like the opening hour of a great shinobi action game: moonlit castle, ink and steel, a vertical world crossed by grappling line, and a sword duel you can actually play. Long stillness, then sudden, precise violence of motion. Be spectacular, but a recruiter must still reach any fact within two clicks.

## 1. My content (use only this; never invent facts, numbers, testimonials or skill percentages)

- Name: [NAME] · Roles: [ROLE | ROLE | ROLE] · One-line pitch: [PITCH]
- Location: [CITY] · Education: [DEGREE, SCHOOL, YEARS] · Clubs/achievements: [LIST]
- About (3–4 short paragraphs): [TEXT] · Journey, 4–5 dated entries: [DATE, TITLE, TEXT]
- Skills in 3 categories, each with description, practical uses, tools, linked projects: [LIST]
- Projects (4), each with name, problem, solution, stack, architecture stages, working features, simulated or planned parts, live URL, repo URL, screenshot: [LIST]
- Open source: GitHub username [USER], repo [OWNER/REPO]
- Contact: [EMAIL], [GITHUB], [LINKEDIN], [RESUME URL]

Keep it all in one typed `src/data/portfolio.ts`. Missing items stay as visible TODO placeholders; list them for me at the end.

## 2. Originality

Genre inspiration only: shinobi, mountain castles, deflection-based swordplay, grappling, shrines, ink painting. Do not use the name, logo, characters, story, bosses, place names, map layout, interface, icons, fonts, music, sounds, dialogue or screenshots of Sekiro or any other game. Specifically avoid: a one-armed hero or prosthetic arm, a full-screen red kanji death screen, a red danger kanji over an enemy, and any carved-idol checkpoint. All art, names and audio are original or properly licensed. Treat Japanese culture with care: real, correct Japanese only, always with an English label, and list every Japanese string at the end so I can have it checked.

## 3. Art direction

- **Idea:** a living ink painting cut by moonlight. Sumi-e washes on paper, gold leaf that cracks and heals, lacquered wood, cold steel. Every section is a scene in one unrolling handscroll.
- **Signature element:** *the cut*. One thin diagonal slash of light that opens the site, divides sections and reveals projects. Reserve the full-screen version for five moments: intro, map travel, project change, duel win, final scene.
- **Palette tokens:** night `#0B1020`, indigo `#18233F`, pine `#22403B`, mist `#A9B8C4`, paper `#F2EAD9`, maple `#E2583E`, gold `#D8B15A`, moon `#DCE8F5`. Gold is the action color; maple appears only for blades, leaves and alerts. Not a grey-brown world: deep indigo night, warm paper, one hot accent.
- **Type:** Shippori Mincho B1 (800) for the name and titles; Zen Kaku Gothic New for body and interface; IBM Plex Mono for data. Vertical Japanese section names as secondary ornament only (`aria-hidden` when decorative).
- **Surfaces:** paper, dark lacquer, brushed edges from SVG masks, red seal stamps, gold kintsugi lines. No glass cards, neon, or rounded-pill interface.
- **Images (painterly ink and gouache, no text, no faces, WebP, 1600w and 800w):** hero as five separate transparent depth layers (sky and moon, far ridges, castle, mid pines and rooftops, foreground branch and cloaked figure seen from behind on a roof ridge), composed with a calm dark left third; province map; mountain dojo; forge; scroll archive; battlement; temple school; signal tower; one scene per project. If you cannot generate images, write each generation prompt to `ART_PROMPTS.md` and build strong layered SVG and canvas ink landscapes as finished-looking stand-ins.

## 4. Stack

React + TypeScript + Vite + Tailwind; GSAP with ScrollTrigger, SplitText, DrawSVG, MorphSVG and CustomEase; Lenis for smooth scroll; OGL for one shared WebGL canvas; Web Audio API; lucide-react. No backend, no heavy 3D engine. Lazy-load the duel, map ride, guided tour and settings. Deploy to Vercel with a working `/recruiter` deep link.

One effects engine owns the canvas and the single render loop (GSAP ticker drives Lenis, ScrollTrigger and WebGL). Do not mount a canvas per effect.

## 5. Motion language

- **Stillness** (ambient): 6–30s loops, sine ease, small distances.
- **Draw** (anticipation): 250–400ms, slow in.
- **Strike** (impact): 80–140ms, expo.out, then a 60ms hold where everything freezes.
- **Settle:** 500–900ms, power4.out, ink or leaves drifting after it.

Every major interaction runs draw, strike, hold, settle. Put these in named CustomEases and reuse them.

## 6. Opening (about 6s, once per session, skippable at once by button or Escape)

1. 0s: black. One bell tone if sound was enabled. A single ink drop falls and spreads across paper.
2. 0.9s: the ink becomes mountain ridges (shader threshold reveal).
3. 1.8s: the five hero layers push in at different depths; moon rises, mist parts.
4. 3.0s: the figure's scarf moves; 120ms of total stillness.
5. 3.3s: *the cut*. A white-gold line crosses the screen in 110ms; the image splits along it, offsets 18px, freezes 60ms, slides back together. Sparks, 3px shake, 120ms chromatic split.
6. 3.6s: name revealed by brush-stroke SVG masks, one stroke per letter; last name filled with gold leaf that shimmers once; a red seal stamps in with a thud and paper ripple.
7. 4.6–6s: roles, pitch, buttons, scroll cue shaped as falling leaves.

**Buttons:** Enter Kagehara (primary), View Contracts (projects), Recruiter Mode. Secondary: guided tour, the duel, replay, replay with sound.

## 7. Living hero

Scene follows the visitor's local time: dawn mist, maple dusk, moonlit night, snow after midnight. Manual override. Changing it sweeps an ink wash across the sky while lighting, particles and music crossfade. Wind is one shared value that gusts every 8–14s and drives leaves, mist, scarf, grass, banners and lantern flames together. Pointer parallax across the five layers (lerp 0.1, max 24px). Moving quickly over foliage knocks leaves loose. Clouds cross the moon and dim the whole scene.

## 8. Province map (main navigation)

An unrolling handscroll: rollers spin, paper curls flat, then ink paints terrain, paths and place names in order. Vertical world: valley at the bottom, castle at the summit, connected by grapple lines rather than one road.

| Place | Section | Scene |
|---|---|---|
| 1 Cedar Dojo | About | dawn mist, training posts |
| 2 Ember Forge | Skills | sparks, molten steel |
| 3 Hall of Scrolls | Open source | hanging scrolls, dust light |
| 4 Broken Battlement | Projects | burning maple dusk |
| 5 Lantern Temple | Education | lanterns, snow, bells |
| 6 Signal Tower | Contact | summit, moon, storm clouds |

Parallax tilt on hover; volumetric mist parts around the cursor; locked-looking fog clears permanently on places visited (never blocking access). Zoom, reset, and a dossier with all six as a plain list. Explored 0/6, saved locally; at 6/6 all gold cracks in the map heal at once and light rays rise, once.

**Travel transition:** rope shoots to the pin, line snaps taut, camera whips along it with radial blur and speed lines, *the cut*, place title by brush, land in section. 1.1s total; skippable by clicking.

**Rooftop run (optional mode):** a side-scrolling 2D-canvas traverse through the six places. Run, jump, and press E to grapple to glowing hooks; trail afterimages, landing dust, roof tiles clattering. No fail state: falling returns you to the last lantern. Touch controls, Escape, instant warp.

## 9. Sections

Each pins briefly, its painting layered behind. Between sections, use a different transition: ink bleed, diagonal cut, sliding shoji doors, paper burning from the edge with embers, snow whiteout, storm lightning. Scroll velocity bends images slightly and stretches ink trails. Titles write themselves by brush. Each has "Back to map".

- **Cedar Dojo (About):** bio on an unrolling scroll that inks in line by line; portrait or monogram in brush; quick facts as hanging wooden tags that swing when touched. Journey as a kintsugi crack: a gold line draws with scroll and each date lights a fragment.
- **Ember Forge (Skills):** each skill is a blade on a rack. Select one: it heats, hammers strike sparks in rhythm, quench steam covers the panel and clears to show uses, tools and projects. Glowing threads draw from skill to project. Cursor throws embers. No percentages.
- **Hall of Scrolls (Open source):** GitHub pull requests as hanging scrolls on spring physics that sway with scroll velocity; opening one unrolls it. Totals for all, open, merged, closed-unmerged; filters; 6 then all. Public GitHub API with bundled snapshot fallback; always state live or snapshot plus date. Merged gets a gold seal, open a paper seal, closed a broken grey seal, each also labelled in words.
- **Broken Battlement (Projects):** four contracts. Pinned horizontal sequence on desktop, stacked on mobile. Changing project slashes the current painting in two, halves fall with physics, the next ink-bleeds in. Inside: real screenshot in a tilting lacquer frame, clickable architecture pipeline with energy pulses, problem, solution, stack, separate "Working today" and "Simulated or planned", live and repo links. The real project name is always the largest text.
- **Lantern Temple (Education):** lanterns light one by one on scroll, casting moving light on the cards; snow settles on card tops and shakes off on hover; clubs as original crests, marked unofficial.
- **Signal Tower (Contact):** storm, rain, rare soft lightning (no strobing). Light the beacon to clear the storm and reveal a sky of stars; contact details appear as a sealed letter whose wax breaks. Copy email with stamp confirmation, mailto, GitHub, LinkedIn, resume. Final scene: the figure leaps from the roof, one last cut, the painting rolls shut on "THE PATH CONTINUES. WALK IT WITH ME."

## 10. The Duel (hidden centerpiece, also linked from the hero)

A 30–45s original 2D-canvas duel against a masked straw-hat swordsman in silhouette under a huge moon, reeds bending in wind. Attack and timed deflect by two keys or two touch buttons. Deflects fill the opponent's **Balance**, drawn as a crack spreading over the moon (not a bar). Three clean deflects slow time; when the moon shatters, one finishing cut: monochrome frame, 200ms freeze, reeds fall along the line, a secret about me is revealed from `portfolio.ts`. Losing: ink floods in, "Rise again" instantly. Include practice mode with wider timing, a skip, and no blood or gore. Never required to see content.

## 11. Effects library (build all; reuse everywhere)

**WebGL:** ink diffusion transition (noise + flow map + threshold), cursor flow-map ink trail, velocity image distortion, heat haze, rain on lens, fog with cursor displacement, moon god-rays, gold-leaf shimmer, paper-burn dissolve, slash split, shockwave ripple, subtle bloom, grain and paper texture.
**Particles (pooled and instanced):** maple leaves, petals, embers, sparks with gravity, snow, rain with splashes, fireflies, dust motes, ink droplets, smoke, birds that scatter on fast scroll.
**SVG and type:** brush-stroke titles, self-drawing paths, kintsugi cracks, seal stamps, rope physics, ink-splat morphs, letters that slice and rejoin on hover, vertical text wipe.
**DOM:** magnetic buttons, hover = brush underline, press = slash plus spark burst, 3D tilt with moving sheen, shoji dialogs, scroll-unroll dialogs, staggered ink lists, number roll on real data only.
**Camera:** depth push, whip travel, micro shake, freeze hold, letterbox, short slow motion in the duel only.
**Cursor:** steel point with an ink tail; sword-slash arc on click; changes to hook on map, ember at forge, brush on text links, lantern glow at temple. Blade/Minimal/Native options; never hide the text caret.
**Easter eggs:** type "deflect" for a blade-clash shockwave; stay idle 40s and the figure meditates while fireflies gather; long-press the seal to turn the page to pure ink monochrome; moon click calls a bird flock.

## 12. Systems

- **Nav:** slim lacquer bar, brush underline on active section, Settings, Recruiter Mode; full accessible mobile menu.
- **Recruiter Mode** (`/recruiter`): one fast, quiet, printable page with every fact and link; no intro, WebGL or audio; opens at the top; always one click away.
- **Guided tour:** about 60s, 8 captioned chapters, play/pause, previous/next, replay, exit.
- **The Archivist:** local FAQ answering only from `portfolio.ts`, honest "That is not in my scrolls". Labelled local; no API key.
- **Audio:** off until opted in. Original or licensed shakuhachi, koto, taiko layers following time and section; taiko joins in the duel. Wind, rain, fire, bells; blade draw, clash, paper, stamp, rope. Cooldowns, separate volumes, master mute, pauses when hidden. Missing files never break anything.
- **Settings, saved locally in try/catch:** effects (Cinematic / Balanced / Still), time of day, weather, reduce motion, cursor, audio, privacy, reset exploration.

## 13. Quality bar

- **Frame budget:** Cinematic targets 60fps on a mid-range laptop. Measure 60 frames; if average exceeds 20ms, drop resolution, then particles, then post effects, automatically. DPR cap 1.75 desktop, 1.25 mobile. Pause when hidden or offscreen. At most one full-screen shader effect and two particle systems active at once.
- **Hierarchy:** effects peak at transitions and go quiet while someone reads. Never animate behind body text at more than 15% contrast change.
- **Safety:** nothing flashes more than 3 times a second; shake under 4px; `prefers-reduced-motion` gives a beautiful still version with fades, and Still mode does the same by choice. Without WebGL, fall back to images and CSS.
- WCAG 2.2 AA: contrast, keyboard, visible focus, focus-trapped dialogs with focus return, 44px targets, split text readable by screen readers.
- No horizontal scroll 320–1920px. Mobile keeps the cut, ink transitions and leaves; drops flow-map and heavy post. Floating controls never cover content; status chips never overlap the nav; no small text on bright art.
- Preload only the correct hero layers. Initial JS under 280KB gzip, effects lazy. Lighthouse mobile goals: Performance 80+, Accessibility 95+. Title, description, social image, favicon.

## 14. How to work

Build in order: (1) data, tokens, static sections, Recruiter Mode; (2) effects engine, the cut, ink transition, quality scaling; (3) hero and intro; (4) map and travel; (5) section scenes; (6) duel and rooftop run; (7) audio, cursor, easter eggs; (8) polish. After each stage run the build and look at it in a browser at 375, 768, 1024 and 1440px. Record and fix frame drops. Add tests for FAQ answers, GitHub fallback, exploration persistence and deflect timing. If you run out of room, finish the current stage properly and say what remains; never leave half-wired features. End with what works, what uses placeholder art or audio, the Japanese strings, and unfilled brackets. Do not claim a check you did not run.
