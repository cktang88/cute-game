/** The steps of a drink, one verb each, and a small picture for every one. */
export type Verb = 'Beans' | 'Grind' | 'Press' | 'Pull' | 'Steam' | 'Pour' | 'Scoop' | 'Sift' | 'Water' | 'Whisk' | 'Mix'
const P: Record<Verb, string> = {
  Beans: '<ellipse cx="11" cy="13" rx="6" ry="8" transform="rotate(28 11 13)"/><path d="M8 6c4 4 1 9 5 14"/><ellipse cx="22" cy="20" rx="5" ry="7" transform="rotate(-32 22 20)"/><path d="M19 15c4 2 2 7 6 10"/>',
  Grind: '<path d="M9 5h14l-4 8h-6z"/><rect x="9" y="13" width="14" height="14" rx="2"/><path d="M13 21h6M16 5V2h8"/><circle cx="25" cy="2.5" r="1.5"/>',
  Press: '<path d="M16 3v11"/><circle cx="16" cy="4" r="2.5"/><path d="M8 14h16v4H8z"/><path d="M6 21h20l-2 7H8z"/>',
  Pull: '<path d="M6 5h20v5H6z"/><path d="M12 10v3M20 10v3"/><path d="M12.5 15v5M19.500 15v5" stroke-dasharray="2 2"/><path d="M8 21h16c0 5-3 8-8 8s-8-3-8-8zM24 22c4 0 4 4 0 4"/>',
  Steam: '<path d="M8 13h13l2 15H7z"/><path d="M22 16c6 0 6 8 1 8"/><path d="M25 2 15 19"/><path d="M8 10c-2-2 2-4 0-7M13 9c-2-2 2-4 0-6"/>',
  Pour: '<path d="M16 3l11 2-3 9-9-2z"/><path d="M16 4c-3 2-4 5-4 12"/><path d="M5 18h16c0 6-3 10-8 10s-8-4-8-10zM21 19c5 0 5 5 0 5"/>',
  Scoop: '<path d="M4 13h13v15H4z"/><path d="M3 9h15v4H3z"/><path d="M29 3 15 21"/><path d="M15 21c-3 2-5 0-4-2"/>',
  Sift: '<path d="M4 8h18c0 6-4 9-9 9S4 14 4 8zM22 9l8-3"/><path d="M9 20v1M13 20v1M17 20v1M11 24v1M15 24v1M13 28v1"/>',
  Water: '<path d="M14 6h12v9H14z"/><path d="M14 9 8 6v7"/><path d="M8 14v4" stroke-dasharray="2 2"/><path d="M3 20h20c0 5-4 8-10 8S3 25 3 20z"/><path d="M17 6V3h6v3"/>',
  Whisk: '<path d="M13 2h6v9h-6z"/><path d="M13 11c-1 4-4 6-4 12M16 11v13M19 11c1 4 4 6 4 12M14.500 11c0 5-2 7-2 12M17.500 11c0 5 2 7 2 12"/><path d="M3 21c1 6 6 9 13 9s12-3 13-9"/>',
  Mix: '<path d="M8 4h16l-2 24H10z"/><path d="M9 13h14"/><rect x="12" y="8" width="5" height="5" transform="rotate(12 14 10)"/><path d="M11 20c3-2 6 2 10 0"/>',
}
export const picto = (v: Verb) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[v]}</svg>`
const D = 'M8 12 28 48 48 14 68 48 88 14 108 48 128 12'
/** A whisk's path, with something running along it. */
export const W = `<svg viewBox="0 0 136 60" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${D}" stroke-width="3" opacity=".45"/><circle r="8" fill="currentColor" stroke="none"><animateMotion dur="1.1s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear" path="${D}"/></circle></svg>`
