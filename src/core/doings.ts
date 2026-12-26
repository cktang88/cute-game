/** What there is to do with your paws, and where. The map shows a small paw at each, once the place is known; a place's page says it in words. */
export interface Doing { /** id of the place it belongs to, see POIS */ place: string; x: number; z: number; /** what one does there, as a player would say it: 'Skip flat stones' */ text: string; /** not yet, or not now */ when?: () => boolean }
export const doings: Doing[] = []
