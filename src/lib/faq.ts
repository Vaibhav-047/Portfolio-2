import { isTodo, portfolio as p, type Portfolio } from '../data/portfolio'

export const NO_RECORD = 'That is not in my scrolls.'
const HIDDEN = 'That detail is hidden in settings.'
const list = (a: string[]) => a.filter((s) => !isTodo(s)).join(', ')

export const suggested = ['Who is this?', 'What do they study?', 'Where are they based?', 'What projects have they built?', 'What skills do they have?', 'How do I get in touch?']

type Intent = { words: string[]; answer: (p: Portfolio, hide: boolean) => string }
const intents: Intent[] = [
  { words: ['who', 'name', 'role', 'roles', 'yourself', 'they'], answer: (p) => `${p.name.full}. ${list(p.roles)}.` },
  { words: ['study', 'studies', 'education', 'degree', 'college', 'school', 'university', 'graduate', 'graduation'], answer: (p) => `${p.education.degree}, ${p.education.school}, ${p.education.years}.` },
  { words: ['where', 'based', 'location', 'live', 'city', 'hometown', 'from'], answer: (p, hide) => (hide ? HIDDEN : p.location) },
  { words: ['project', 'projects', 'built', 'build', 'contract', 'contracts', 'portfolio', 'work'], answer: (p) => list(p.projects.map((x) => x.name)) },
  { words: ['skill', 'skills', 'stack', 'technology', 'technologies', 'tools', 'languages', 'know'], answer: (p) => list(p.skills.flatMap((g) => g.skills.map((s) => s.name))) },
  { words: ['touch', 'contact', 'email', 'mail', 'reach', 'hire'], answer: (p, hide) => (hide ? HIDDEN : list([p.contact.email])) },
  { words: ['available', 'availability', 'freelance'], answer: (p) => p.contact.availability },
  { words: ['linkedin'], answer: (p) => list([p.contact.linkedin]) },
  { words: ['github'], answer: (p) => list([p.contact.github]) },
  { words: ['resume', 'cv'], answer: (p) => list([p.contact.resume]) },
  { words: ['open', 'source', 'contribution', 'contributions', 'contribute'], answer: (p) => list([p.openSource.repo]) },
  { words: ['focus', 'goal', 'goals', 'internship', 'internships', 'year', 'about', 'story', 'background', 'bio'], answer: (p) => list(p.about) },
  { words: ['secret'], answer: (p) => list([p.secret]) },
]

export function answer(question: string, hide = false, data: Portfolio = p): string {
  const q = question.toLowerCase()
  // A named project or skill is the most specific thing that can be asked.
  const proj = data.projects.find((x) => !isTodo(x.name) && q.includes(x.name.toLowerCase()))
  if (proj) return [proj.problem, proj.solution].filter((x) => !isTodo(x)).join(' ') || NO_RECORD
  const words = new Set(q.match(/[a-z]+/g) ?? [])
  const skill = data.skills.flatMap((g) => g.skills).find((s) => !isTodo(s.name) && s.name.toLowerCase().split(/\s+/).every((w) => words.has(w)))
  if (skill) return list([skill.description]) || NO_RECORD
  // "they" and "who" appear in most questions, so they only count when nothing else matched.
  const score = (i: Intent) => i.words.reduce((n, w) => n + (words.has(w) ? (w === 'they' || w === 'who' ? 0.1 : 1) : 0), 0)
  const best = intents.map((i) => ({ i, s: score(i) })).sort((a, b) => b.s - a.s)[0]
  // A lone "they" is not a question about identity.
  if (best.s === 0 || (best.s < 1 && !words.has('who'))) return NO_RECORD
  // "who" with other content words ("who is the mayor") is not about this person either.
  if (best.s < 1 && [...words].some((w) => !['who', 'is', 'are', 'this', 'they', 'you', 'the', 'developer', 'person'].includes(w))) return NO_RECORD
  return best.i.answer(data, hide) || NO_RECORD
}
