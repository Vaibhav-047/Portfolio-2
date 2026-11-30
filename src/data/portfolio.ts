// The only place content lives. Anything still written as "[TODO: …]" is hidden from the site until it is filled in.
export type Link = { label: string; url: string }
export type Skill = { id: string; name: string; description: string; uses: string[]; tools: string[]; projects: string[]; proof: Link[] }
export type SkillGroup = { category: string; skills: Skill[] }
export type Project = {
  id: string; name: string; problem: string; solution: string; stack: string[]
  architecture: { stage: string; detail: string }[]
  /** What you did yourself. */
  contribution: string
  working: string[]; planned: string[]
  live: string; repo: string
  /** Path under public/, e.g. "/shots/one.webp" */
  screenshot: string
  scene: 'waterfall' | 'bamboo' | 'harbor' | 'beacon'
}
export type Portfolio = {
  name: { full: string; first: string; last: string; monogram: string }
  roles: string[]; pitch: string; location: string; portrait: string
  education: { degree: string; school: string; years: string; work: { text: string; date: string; url: string } }
  about: string[]
  skills: SkillGroup[]; projects: Project[]
  openSource: { user: string; repo: string }
  contact: { email: string; github: string; linkedin: string; resume: string; availability: string }
  /** Shown to duel winners, to anyone who skips the duel, and in Recruiter Mode. */
  secret: string
}

export const isTodo = (s: string) => !s || s.includes('[TODO')

const skill = (c: number, n: number, known: Partial<Skill> = {}): Skill => ({
  id: `skill-${c}-${n}`,
  name: `[TODO: Skill ${c}.${n}]`,
  description: '[TODO: one sentence on what this skill is]',
  uses: ['[TODO: practical use 1]', '[TODO: practical use 2]'],
  tools: ['[TODO: tool 1]', '[TODO: tool 2]'],
  projects: [], // ids of projects this skill really helped build
  proof: [],
  ...known,
})
const project = (n: number, scene: Project['scene'], known: Partial<Project> = {}): Project => ({
  id: `project-${n}`,
  name: `[TODO: Project ${n}]`,
  problem: '[TODO: the problem, in two sentences]',
  solution: '[TODO: the solution, in two sentences]',
  stack: ['[TODO: stack item 1]', '[TODO: stack item 2]', '[TODO: stack item 3]'],
  architecture: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4'].map((s) => ({ stage: `[TODO: ${s}]`, detail: `[TODO: what happens in ${s.toLowerCase()}]` })),
  contribution: '[TODO: what you did yourself]',
  working: ['[TODO: working feature 1]', '[TODO: working feature 2]'],
  planned: ['[TODO: simulated or planned part]'],
  live: '[TODO: live URL]',
  repo: '[TODO: repo URL]',
  screenshot: '[TODO: screenshot]',
  scene,
  ...known,
})

const source: Portfolio = {
  name: { full: 'Vaibhav Tripathi', first: 'Vaibhav', last: 'Tripathi', monogram: 'VT' },
  roles: ['Aspiring Developer'],
  pitch: 'I make good frontend for people willing to pay.',
  location: 'Khalilabad, Uttar Pradesh',
  portrait: '[TODO: portrait]',
  education: { degree: 'B.Tech. CSE (AI & ML)', school: 'Newton School Of Technology', years: '2026 – 2030', work: { text: 'S&AI coursework: 10 pull requests submitted to S-AI-Projects/ML-For-Beginners', date: '15 – 19 November 2026', url: 'https://github.com/S-AI-Projects/ML-For-Beginners/pulls?q=is%3Apr+author%3AVaibhav-047' } },
  about: ['I am a first-year B.Tech. student in Computer Science and Engineering (AI & ML) at Newton School Of Technology, in the class of 2030. My technical focus is front-end development, and I work with HTML, CSS, JavaScript and Python. I am seeking internships and roles in software development, particularly as a front-end developer. Outside of code, I enjoy listening to music.'],
  skills: [
    { category: 'Frontend', skills: [skill(1, 1, { name: 'HTML', description: 'Structure & semantics.', projects: ['project-3', 'project-5'], proof: [{ label: 'Araldi, code', url: 'https://github.com/Vaibhav-047/Araldi' }] }), skill(1, 2, { name: 'CSS', description: 'Layout & visual expression.', projects: ['project-3', 'project-5'], proof: [{ label: 'Araldi, code', url: 'https://github.com/Vaibhav-047/Araldi' }] }), skill(1, 3, { name: 'JavaScript', description: 'Interactive web pages. The linked projects use TypeScript, its typed form.', projects: ['project-3', 'project-4', 'project-5'] })] },
    { category: 'Programming', skills: [skill(2, 1, { name: 'Python', description: 'Programming & problem-solving.', projects: ['project-1', 'project-3'], proof: [{ label: 'Pull request 65, tool dispatch', url: 'https://github.com/S-AI-Projects/ML-For-Beginners/pull/65' }, { label: 'Pull request 79, time-series split', url: 'https://github.com/S-AI-Projects/ML-For-Beginners/pull/79' }] })] },
  ],
  // Details below are drafted from each repository's README.
  projects: [
    project(1, 'waterfall', {
      name: 'Supremo AI',
      problem: 'Everyday desktop tasks such as opening apps, finding files and taking screenshots work differently on every operating system. A command assistant that can act on a computer also needs to be kept from running something dangerous.',
      solution: 'A desktop assistant for macOS, Windows and Linux, driven by text or voice from a window or the terminal. It blocks dangerous commands and asks before running a shell command.',
      stack: ['Python', 'Tkinter', 'SpeechRecognition', 'Shell'],
      architecture: [{ stage: 'Input', detail: 'Text or push-to-talk voice, from the window (jarvis.py) or the terminal.' }, { stage: 'Parse', detail: 'supremo.py matches the request to a command or a registered skill.' }, { stage: 'Safety check', detail: 'Dangerous commands are blocked, shell commands need confirmation, and voice cannot run them.' }, { stage: 'Act', detail: 'The right native tool runs for macOS, Windows or Linux.' }],
      contribution: 'The only contributor recorded on GitHub.',
      working: ['Apps, files, clipboard, screenshots and notifications', 'Skills that can be added with register_skill()', 'Unit tests for parsing, safety and commands'],
      planned: [],
      repo: 'https://github.com/Vaibhav-047/Supremo-AI',
    }),
    project(2, 'bamboo', { name: 'Khoj AI', repo: '[TODO: https://github.com/Vaibhav-047/Khoj-AI returned 404 on 2026-11-30]' }),
    project(3, 'harbor', {
      name: 'Personal portfolio',
      problem: 'A portfolio has to show work that is visual and interactive, yet still let a visitor reach any section directly, on slower devices and with reduced motion.',
      solution: 'An interactive 3D world tree in a blue-hour grove. Each section is a glowing vine: choose one and a pulse of light travels from the roots to a gem, which opens into that section. Built with React, TypeScript, Three.js and GSAP; the tree was modelled with a Blender script.',
      stack: ['React', 'TypeScript', 'Three.js', 'GSAP', 'Blender', 'Python'],
      architecture: [{ stage: 'Model', detail: 'A Blender Python script builds the trunk, branches and vine splines.' }, { stage: 'World', detail: 'Three.js adds the bark, leaves, sky, fog and fireflies.' }, { stage: 'Scene', detail: 'Picks a quality tier, handles picking and runs the GSAP vine journey.' }, { stage: 'Interface', detail: 'React shows labels and panels, with a hash link for each section.' }],
      contribution: 'The only contributor recorded on GitHub.',
      working: ['Five linked sections', 'Automatic quality tiers', 'Reduced-motion path'],
      planned: [],
      live: 'https://vaibhav-portfolio-ai.vercel.app',
      repo: 'https://github.com/Vaibhav-047/Portfolio',
      screenshot: '/shots/portfolio.webp',
    }),
    project(4, 'beacon', {
      name: 'PERPLEX',
      problem: 'Perplexity is usually shown as one number, which hides how a language model judged each word of a sentence.',
      solution: 'A website that runs a real language model in the browser and draws each token as a ridge, as tall as it was surprising. The mean height is a water plane, and perplexity is how high the water rises.',
      stack: ['React', 'TypeScript', 'Transformers.js', 'Canvas 2D', 'GSAP', 'Vitest'],
      architecture: [{ stage: 'Load', detail: 'A Web Worker loads the model and probes it, falling back from WebGPU to WASM when its numbers look wrong.' }, { stage: 'Score', detail: 'One forward pass becomes a probability per token through a stable log-softmax.' }, { stage: 'Signal', detail: 'Results go to a signal bus, advanced by one frame loop.' }, { stage: 'Draw', detail: 'Canvas 2D draws the terrain, the water plane and the readouts.' }],
      contribution: 'The only contributor recorded on GitHub.',
      working: ['Two models, with no API key or backend', 'Continue, up to 30 new tokens', 'Vitest suite for the perplexity math'],
      planned: [],
      live: 'https://perplex-nine.vercel.app',
      repo: 'https://github.com/Vaibhav-047/PERPLEX',
      screenshot: '/shots/perplex.webp',
    }),
    project(5, 'waterfall', {
      name: 'SYNAPSE',
      problem: 'A chat window hides what a language-model request costs: the tokens used, the time taken and the quota left.',
      solution: 'A one-page playground for Groq-hosted models that shows the tokens, timing and quota behind every reply as a live signal.',
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'GSAP', 'Framer Motion', 'Vitest'],
      architecture: [{ stage: 'Compose', detail: 'The page builds the request from the prompt and controls.' }, { stage: 'Stream', detail: 'The browser calls Groq directly and parses the streamed reply.' }, { stage: 'Signal', detail: 'Stream events update a read-only signal bus.' }, { stage: 'Draw', detail: 'One frame loop draws every visual and skips those off screen.' }],
      contribution: 'The only contributor recorded on GitHub.',
      working: ['Token, timing and quota readouts', 'API key stays in the browser tab', 'Model output is never rendered as HTML'],
      planned: ['Tested with mocked replies, not a live Groq call'],
      live: 'https://synapse-three-rust.vercel.app',
      repo: 'https://github.com/Vaibhav-047/SYNAPSE',
      screenshot: '/shots/synapse.webp',
    }),
  ],
  openSource: { user: 'Vaibhav-047', repo: 'S-AI-Projects/ML-For-Beginners' },
  contact: { email: 'raunaktripathi047@gmail.com', github: 'https://github.com/Vaibhav-047', linkedin: 'https://www.linkedin.com/in/vaibhav-tripathi-229203413/', resume: '[TODO: resume URL]', availability: 'Available for freelance' },
  secret: '[TODO: one true, surprising thing about you]',
}

/** Blanks every TODO and drops entries that cannot stand without it, so no placeholder reaches a visitor. */
export function publish(p: Portfolio): Portfolio {
  const strip = (v: unknown): unknown =>
    typeof v === 'string' ? (isTodo(v) ? '' : v)
    : Array.isArray(v) ? v.map(strip).filter((x) => x !== '')
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x)]))
    : v
  const s = strip(p) as Portfolio
  const projects = s.projects.filter((x) => x.name && x.problem && x.solution).map((x) => ({ ...x, architecture: x.architecture.filter((a) => a.stage) }))
  const skills = s.skills.map((g) => ({ ...g, skills: g.skills.filter((k) => k.name).map((k) => ({ ...k, projects: k.projects.filter((id) => projects.some((x) => x.id === id)) })) })).filter((g) => g.category && g.skills.length)
  return { ...s, projects, skills }
}
export const portfolio = publish(source)
