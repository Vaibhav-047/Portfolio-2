Build a complete, production-ready interactive portfolio called **"THE LONG TRAIL: A Developer's Story"**, set in **Amber Territory**, an original fictional American frontier in 1893. It should feel like arriving in an open-world Western: cinematic opening, living landscape, territory map to ride across, and each portfolio section as a place. Recruiters must still reach any fact within two clicks.

### 1. My content (use only this; never invent facts, numbers, testimonials or skill percentages)
- Name: Vaibhav Tripathi · Roles: Aspiring Developer · One-line pitch: [PITCH]
- Location: Khalilabad, Uttar Pradesh · Education: Btech. CSE ( AI & ML) from Newton School Of Technology (2026 - 2030)  
- About (3–4 short paragraphs): [TEXT] · Journey, 4–5 dated entries: [DATE, TITLE, TEXT]
- Skills, grouped in 3 categories, each with description, practical uses, tools, linked projects: [LIST]
- Projects (4), each with name, problem, solution, stack, architecture stages, working features, simulated or planned parts, live URL, repo URL, screenshot: [LIST]
- Open source: GitHub username [USER], repo [OWNER/REPO]
- Contact: [EMAIL], [GITHUB], [LINKEDIN], [RESUME URL]

Keep all of it in one typed `src/data/portfolio.ts`. Missing items stay visible as TODO placeholders; list them for me at the end.

### 2. Originality
Genre inspiration only. Do not use the name, logo, characters, gangs, towns, map, UI, fonts, music, dialogue or screenshots of Red Dead Redemption or any other game, and do not imitate its blood-red/black/white ink-splatter branding. Everything is original or properly licensed. Invent all place names.

### 3. Art direction
- **Idea:** painted gouache landscapes meet 1890s letterpress print: survey maps, telegrams, ledgers, railway tickets. Wide skies, long shadows, dust, quiet.
- **Palette tokens:** ink `#1C1512`, saddle `#33241B`, bone `#F1E4C8`, ochre `#D9973B`, clay `#B5583A`, sage `#86A07F`, dusk blue `#6C8CA3`, muted text `#CDBEA3`. Ochre is the action color; clay, sage and dusk blue identify places.
- **Type:** Rye for the name and major titles only; Roboto Slab for subheads; Source Serif 4 for body; IBM Plex Mono for telegrams and data. No Western display face below 24px.
- **Surfaces:** dark leather or aged paper, thin engraved rules, stamped badges, squared corners. Subtle grain. No glass panels, neon or purple gradients.
- **Images (16:9, painterly, no text, no people's faces, 1600w and 800w, WebP):** hero valley in dawn, golden hour and night versions with identical composition; hand-drawn territory map; ranch cabin; blacksmith forge; railroad depot; mining town; schoolhouse; telegraph hill; one scene per project. Hero: river bending through a canyon valley, railway trestle, small town, lone rider in distant silhouette, calm dark left third for text. If you cannot generate images, write each generation prompt to `ART_PROMPTS.md` and ship coherent layered SVG landscapes as stand-ins.

### 4. Stack
React + TypeScript + Vite + Tailwind, GSAP + ScrollTrigger, lucide-react, Web Audio API. No 3D engine, no backend. Lazy-load the trail ride, guided tour, saddlebag and settings. Deploys to Vercel, with working deep links including `/recruiter`.

### 5. Opening (about 5s, once per browser session, skippable immediately)
1. 0–1.2s: two black letterbox bars retract while the landscape settles from scale 1.1 to 1.
2. 1.7s: atmosphere fades in (dust, birds, drifting cloud).
3. 2.4s: eyebrow "THE LONG TRAIL · A DEVELOPER'S STORY · AMBER TERRITORY".
4. 2.9s: name rises by masked syllables, 0.075s stagger, power4.out; first name bone, last name ochre-to-clay like sunlit wood type.
5. 3.9–5s: roles, pitch, buttons, then scroll cue.

Skip with the button or Escape. Offer "Replay" and "Replay with sound". Reduced-motion users see the finished state at once.

**Buttons:** Ride the Territory (primary), View Bounties (projects), Recruiter Mode. Secondary links: open source, guided tour, replay.

**Living hero:** three crossfading versions chosen by the visitor's local time, with a pocket-watch chip showing time and a manual Auto/Dawn/Golden/Night switch; a masked 2D-canvas shimmer on the river only; slow clouds; chimney smoke; a train crossing the trestle every 40s; fireflies and stars at night; smoothed pointer parallax (lerp 0.12, max 12px) on fine pointers.

### 6. The territory map (the main navigation)
"Choose your trail", six places, explored 0/6. Painted map left with zoom in/out/reset, dashed trails and labelled pins; dossier right showing the selected place, description, travel button and all six as a list.

| Place | Section |
|---|---|
| 01 Homestead | About |
| 02 The Forge | Skills |
| 03 Railroad Depot | Open source |
| 04 Bounty Town | Projects |
| 05 The Schoolhouse | Education |
| 06 Telegraph Hill | Contact |

Traveling plays a short letterboxed title card with the place name, then smooth-scrolls there. Save visited places locally. At 6/6, stamp "TERRITORY CHARTED" for 4s, once, with a reset in settings.

**Ride the trail:** full-screen dialog. Move a top-down horse marker by WASD/arrows or an on-screen pad, with acceleration and a dust trail. Within 46 units of a place, show "Arrived at…" and Open Section. Include instant travel and Escape.

### 7. Sections
Each has its own painting fixed behind it under a dark scrim. Scrub between paintings while the next section moves from 88% to 18% of the viewport (opacity, scale 1.055 to 1, top clip-path wipe). Fade only on mobile. Each section has an eyebrow, large title and "Back to map".

- **Homestead:** open-journal layout, portrait or monogram, quick facts, links, bio; the journey as a trail with dated campsites.
- **The Forge:** skills by category as tools on a wall. Selecting one updates a workbench (uses, tools, linked projects) and draws animated SVG lines from skill to projects. No percentages.
- **Railroad Depot:** contributions as a freight ledger. Totals for all, open, merged and closed-unmerged; filters; 6 rows then "view all"; detail dialog. Fetch from GitHub's public API with a bundled snapshot fallback; always state whether data is live or a snapshot and its date. Closed pull requests must never look merged.
- **Bounty Town:** four projects as original job notices on a board, with previous/next. Selecting one transforms the scene with that project's painting and a small animated SVG of its idea; then the real screenshot, clickable architecture pipeline, problem, solution, stack, and separate "Working today" and "Simulated or planned" lists, plus live and repo links. Job names like "The [NAME] Job", but the real title is always visible.
- **Schoolhouse:** education as framed certificate, clubs as original stamped emblems, marked unofficial.
- **Telegraph Hill:** signal pulses along the wire, contact details as a telegram, copy email with a typed confirmation, mailto, GitHub, LinkedIn, resume. End with a full-width dusk scene of the rider leaving and: "EVERY TRAIL STARTS WITH A FIRST STEP."

### 8. Systems
- **Nav:** fixed bar with monogram, sections, active underline by IntersectionObserver, Settings and Recruiter Mode; accessible full menu on small screens.
- **Recruiter Mode** (`/recruiter`): one fast, quiet, printable page with every fact and link, no intro, audio or parallax. Always one click away; starts at the top.
- **Guided tour:** about 60s, 8 captioned chapters that scroll the page; play/pause, previous/next, progress, replay, exit.
- **Saddlebag:** menu of shortcuts (map, journal, forge, ledger, bounties, links, settings).
- **The Postmaster:** local FAQ answering only from `portfolio.ts`, with suggested questions and an honest "I don't have that on record". No API key; label it as local.
- **Audio:** silent until the visitor opts in. Three original or licensed tracks (dawn guitar, golden-hour fiddle, night harmonica) that follow the time of day; section ambience (river, wind, campfire); quiet effects (paper, stamp, hoofbeat, telegraph key) with cooldowns. Separate volumes, master mute, pause when the tab is hidden, silent in Recruiter Mode. Missing files must never break the UI.
- **Cursor:** optional compass ring, fine pointers only: needle follows direction, changes by context (trail dots on map, spark at forge, ripple on river). Compass/Minimal/Native options; never hides the text caret.
- **Settings, saved locally:** time of day, graphics quality, reduce motion, pause background, cursor, audio, hide email/hometown, reset exploration. Wrap storage in try/catch.

### 9. Fix these weaknesses of the reference
- Status chips never overlap the nav at 1024–1440px.
- Small links never sit on bright art without a scrim.
- No visible boxes or cropped edges behind animated letters.
- At most three hero actions on mobile; floating buttons never cover content.
- Text panels stay readable; don't dim the art so far that places look alike.

### 10. Quality bar
- WCAG 2.2 AA: contrast, keyboard access, visible focus, focus-trapped dialogs with return focus, 44px targets, screen-reader-safe split text. Honor `prefers-reduced-motion`.
- No horizontal scroll from 320px to 1920px. Transform/opacity animation only; pause work when offscreen or hidden; smooth on a mid-range laptop, reduced effects on weak devices.
- Preload only the correct hero image. Initial JS under 250KB gzip. Lighthouse mobile targets: Performance 85+, Accessibility 95+.
- Page title, description, social image, favicon, semantic headings.

### 11. How to work
Build in order: data and tokens; static sections and Recruiter Mode; map and navigation; intro and scroll motion; interactive systems; audio; polish. After each stage run the build and check in a browser at 375, 768, 1024 and 1440px. Add a few tests: FAQ answers, GitHub fallback, visited persistence. Finish with what works, what uses placeholder art or audio, and which brackets still need content. Do not claim a check you did not run.

