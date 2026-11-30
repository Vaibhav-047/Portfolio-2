// The only place content lives. Anything written as "[TODO: …]" shows on the site as a visible placeholder.
export type Skill = { id: string; name: string; description: string; uses: string[]; tools: string[]; projects: string[] }
export type SkillGroup = { category: string; skills: Skill[] }
export type Project = {
  id: string; name: string; problem: string; solution: string; stack: string[]
  architecture: { stage: string; detail: string }[]
  working: string[]; planned: string[]
  live: string; repo: string
  /** Path under public/, e.g. "/shots/one.webp" */
  screenshot: string
  scene: 'bridge' | 'windmill' | 'mine' | 'ferry'
}
export type Portfolio = {
  name: { full: string; first: string[]; last: string[]; monogram: string }
  roles: string[]; pitch: string; location: string; portrait: string
  education: { degree: string; school: string; years: string }
  clubs: string[]; about: string[]
  journey: { date: string; title: string; text: string }[]
  skills: SkillGroup[]; projects: Project[]
  openSource: { user: string; repo: string }
  contact: { email: string; github: string; linkedin: string; resume: string }
}

export const isTodo = (s: string) => s.includes('[TODO')

const skill = (c: number, n: number, projects: string[]): Skill => ({
  id: `skill-${c}-${n}`,
  name: `[TODO: Skill ${c}.${n}]`,
  description: '[TODO: one sentence on what this skill is]',
  uses: ['[TODO: practical use 1]', '[TODO: practical use 2]'],
  tools: ['[TODO: tool 1]', '[TODO: tool 2]'],
  projects,
})
const project = (n: number, scene: Project['scene']): Project => ({
  id: `project-${n}`,
  name: `[TODO: Project ${n}]`,
  problem: '[TODO: the problem, in two sentences]',
  solution: '[TODO: the solution, in two sentences]',
  stack: ['[TODO: stack item 1]', '[TODO: stack item 2]', '[TODO: stack item 3]'],
  architecture: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4'].map((s) => ({ stage: `[TODO: ${s}]`, detail: `[TODO: what happens in ${s.toLowerCase()}]` })),
  working: ['[TODO: working feature 1]', '[TODO: working feature 2]'],
  planned: ['[TODO: simulated or planned part]'],
  live: '[TODO: live URL]',
  repo: '[TODO: repo URL]',
  screenshot: '[TODO: screenshot]',
  scene,
})

export const portfolio: Portfolio = {
  name: { full: 'Vaibhav Tripathi', first: ['Vaib', 'hav'], last: ['Tri', 'pa', 'thi'], monogram: 'VT' },
  roles: ['Aspiring Developer'],
  pitch: '[TODO: one-line pitch]',
  location: 'Khalilabad, Uttar Pradesh',
  portrait: '[TODO: portrait]',
  education: { degree: 'B.Tech. CSE (AI & ML)', school: 'Newton School Of Technology', years: '2026 – 2030' },
  clubs: ['[TODO: club or achievement 1]', '[TODO: club or achievement 2]', '[TODO: club or achievement 3]'],
  about: ['[TODO: about, paragraph 1]', '[TODO: about, paragraph 2]', '[TODO: about, paragraph 3]'],
  journey: [1, 2, 3, 4].map((n) => ({ date: `[TODO: date ${n}]`, title: `[TODO: journey entry ${n}]`, text: '[TODO: what happened, in one or two sentences]' })),
  skills: [
    { category: '[TODO: Category 1]', skills: [skill(1, 1, ['project-1', 'project-2']), skill(1, 2, ['project-1']), skill(1, 3, ['project-3'])] },
    { category: '[TODO: Category 2]', skills: [skill(2, 1, ['project-2', 'project-4']), skill(2, 2, ['project-3']), skill(2, 3, ['project-2'])] },
    { category: '[TODO: Category 3]', skills: [skill(3, 1, ['project-4']), skill(3, 2, ['project-1', 'project-3', 'project-4']), skill(3, 3, ['project-2'])] },
  ],
  projects: [project(1, 'bridge'), project(2, 'windmill'), project(3, 'mine'), project(4, 'ferry')],
  openSource: { user: '[TODO: GitHub username]', repo: '[TODO: OWNER/REPO]' },
  contact: { email: '[TODO: email]', github: '[TODO: GitHub URL]', linkedin: '[TODO: LinkedIn URL]', resume: '[TODO: resume URL]' },
}
