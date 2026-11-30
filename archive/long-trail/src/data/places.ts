// Map coordinates are in the 1200×675 units the painted map uses (see scripts/make-art.mjs).
export const MAP = { w: 1200, h: 675 }
export type Place = { id: string; no: string; name: string; section: string; nav: string; x: number; y: number; color: string; art: string; text: string }
export const places: Place[] = [
  { id: 'homestead', no: '01', name: 'Homestead', section: 'About', nav: 'Homestead', x: 235, y: 455, color: 'var(--color-sage)', art: 'ranch', text: 'A cabin, a journal and the story so far.' },
  { id: 'forge', no: '02', name: 'The Forge', section: 'Skills', nav: 'Forge', x: 430, y: 235, color: 'var(--color-clay)', art: 'forge', text: 'Skills hung up like tools, each tied to the work it made.' },
  { id: 'depot', no: '03', name: 'Railroad Depot', section: 'Open source', nav: 'Depot', x: 640, y: 420, color: 'var(--color-dusk)', art: 'depot', text: 'A freight ledger of open-source contributions.' },
  { id: 'bounties', no: '04', name: 'Bounty Town', section: 'Projects', nav: 'Bounties', x: 860, y: 250, color: 'var(--color-clay)', art: 'town', text: 'Four jobs on the board, with what works and what does not yet.' },
  { id: 'schoolhouse', no: '05', name: 'The Schoolhouse', section: 'Education', nav: 'School', x: 905, y: 520, color: 'var(--color-sage)', art: 'school', text: 'A framed certificate and the clubs beside it.' },
  { id: 'telegraph', no: '06', name: 'Telegraph Hill', section: 'Contact', nav: 'Telegraph', x: 1060, y: 130, color: 'var(--color-dusk)', art: 'telegraph', text: 'Send word down the wire.' },
]
export const TRAILS = [
  'M235,455 C290,400 330,290 430,235', 'M430,235 C500,290 560,360 640,420', 'M640,420 C700,370 780,320 860,250',
  'M860,250 C920,210 980,170 1060,130', 'M640,420 C740,450 820,470 905,520', 'M235,455 C360,470 500,460 640,420',
]
