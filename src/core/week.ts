/** The valley's week. Day 1 is a Monday, so the first Tuesday is the player's second day. Anything that names a weekday as an appointment must keep to it. */
export const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
export type Weekday = typeof WEEK[number]
export const weekday = (day: number): Weekday => WEEK[(((Math.floor(day) - 1) % 7) + 7) % 7]
/** Days from `day` until the next one of that name, 0 if it is today. */
export const daysUntil = (name: Weekday, day: number) => (WEEK.indexOf(name) - WEEK.indexOf(weekday(day)) + 7) % 7
