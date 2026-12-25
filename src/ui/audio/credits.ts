/** Recorded music and sound made by others. Shown on the Credits page (Settings), and what a CC BY licence asks for: title, author, licence, link, and whether it was changed. */
export interface Credit { /** heading it stands under */ group: string; what: string; by: string; licence: string; link?: string; /** e.g. "Shortened and looped" */ changed?: string }
export const CREDITS: Credit[] = []
