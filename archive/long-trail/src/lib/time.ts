export type Time = 'dawn' | 'golden' | 'night'
export const timeOfDay = (hour: number): Time => (hour >= 5 && hour < 11 ? 'dawn' : hour >= 11 && hour < 19 ? 'golden' : 'night')
