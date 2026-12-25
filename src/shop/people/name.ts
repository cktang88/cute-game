/** What the player calls themselves, made safe to say aloud, and what Barnaby makes of it. */
const LONGEST = 14
/** Letters, digits and the marks names have in them; '' when there is nothing left to say. */
export function sayable(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const s = raw.slice(0, 200).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '’.-]/gu, ' ').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, ''); if (!/[\p{L}\p{N}]/u.test(s)) return ''
  const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(x => x.segment); if (parts.length <= LONGEST) return s.length > 60 ? '' : s
  // too long to say: as many whole words as fit, or the start of the first
  let out = ''; for (const w of s.split(' ')) { if ([...(out + ' ' + w).trim()].length > LONGEST) break; out = (out + ' ' + w).trim() } const cut = out || parts.slice(0, LONGEST).join('')
  return cut.length > 60 ? '' : cut.replace(/[^\p{L}\p{M}\p{N}]+$/gu, '')
}
/** One letter or so out: Tom is Ton, Rosa is Rosin, Leo is Leon. '' for names he would not dare to try. */
export function misheard(name: string): string {
  const m = /^([A-Za-zÀ-ÖØ-öø-ÿ]{3,})(.*)$/u.exec(name.split(' ')[0]); if (!m || m[2]) return ''
  const w = m[1], up = w === w.toUpperCase(), end = w.at(-1)!.toLowerCase(), vowel = (c: string) => /[aeiouyà-æè-ïò-öù-ý]/i.test(c)
  const r = end === 'n' ? w.slice(0, -1) + 'm' : end === 'm' ? w.slice(0, -1) + 'n' : !vowel(end) ? w + 'in' : vowel(w.at(-2)!) ? w + 'n' : w.slice(0, -1) + 'in'
  return up ? r.toUpperCase() : r
}
