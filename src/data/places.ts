// Pin positions are percentages of the painted map (scripts/make-art.mjs, mapArt).
export type Place = { id: string; no: number; name: string; kanji: string; section: string; nav: string; x: number; y: number; color: string; art: string; text: string }
export const places: Place[] = [
  { id: 'dojo', no: 1, name: 'Cedar Dojo', kanji: '道場', section: 'About', nav: 'Dojo', x: 17.9, y: 78.5, color: 'var(--color-mist)', art: 'dojo', text: 'Dawn mist, training posts, and an introduction.' },
  { id: 'forge', no: 2, name: 'Ember Forge', kanji: '鍛冶場', section: 'Skills', nav: 'Forge', x: 41.7, y: 66.5, color: 'var(--color-maple)', art: 'forge', text: 'Every skill is a blade. Heat one to see what it has made.' },
  { id: 'archive', no: 3, name: 'Hall of Scrolls', kanji: '書庫', section: 'Open source', nav: 'Scrolls', x: 24.2, y: 47.5, color: 'var(--color-gold)', art: 'archive', text: 'Pull requests, hung and sealed.' },
  { id: 'battlement', no: 4, name: 'Broken Battlement', kanji: '城壁', section: 'Projects', nav: 'Contracts', x: 57.5, y: 43.5, color: 'var(--color-maple)', art: 'battlement', text: 'Four contracts, with what works and what does not yet.' },
  { id: 'temple', no: 5, name: 'Lantern Temple', kanji: '灯籠', section: 'Education', nav: 'Temple', x: 80, y: 61.5, color: 'var(--color-gold)', art: 'temple', text: 'Lanterns, snow, and where the studying happens.' },
  { id: 'tower', no: 6, name: 'Signal Tower', kanji: '狼煙台', section: 'Contact', nav: 'Tower', x: 84.2, y: 18.5, color: 'var(--color-moon)', art: 'tower', text: 'Light the beacon and send word.' },
]
// Grapple lines from the valley up to the summit, in the 100×100 space of the map.
export const ROPES = [[0, 1], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [3, 5]]
// Painting behind each section, and the transition (shader mode) that brings it in.
export const SCENES = [
  { id: 'dojo', art: 'dojo', mode: 0 }, { id: 'forge', art: 'forge', mode: 1 }, { id: 'archive', art: 'archive', mode: 2 }, { id: 'battlement', art: 'battlement', mode: 3 },
  { id: 'temple', art: 'temple', mode: 4 }, { id: 'tower', art: 'tower', mode: 5 }, { id: 'finale', art: 'final', mode: 1 },
]
