export type Time = 'dawn' | 'dusk' | 'night' | 'snow'
export const timeOfDay = (h: number): Time => (h < 5 ? 'snow' : h < 11 ? 'dawn' : h < 19 ? 'dusk' : 'night')
