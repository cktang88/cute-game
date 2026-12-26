/** A line on the sail of a bark boat, and who writes back. The words only; where and when is in src/shop/boats.ts. Plan: docs/refs/almanac.md, `boats`. */

/** What can be written, what the other side of the sail says the next day, and who wrote that. */
export const LINES: { say: string; back: string; note: string }[] = [
  { say: 'Good morning.', back: 'Received at the fountain, nine o\'clock. It is a good morning. This has been checked.', note: 'A straight hand, ruled underneath. There is only one person here who rules a sail.' },
  { say: 'Is anybody there?', back: 'Yes. Sorry. I was going to put more, but it\'s a small sail.', note: 'There are a great many crossings out, for so few words.' },
  { say: 'Nothing is the matter.', back: 'Are you all *right*, pet? I\'m coming round. B.', note: 'It has been written in a hurry, and there is flour on it.' }]

/** In the fountain of a morning, from then on: whose cloth it is, and what is on it. Never to anybody in particular. */
export const SAILS: { cloth: string; of: string; say: string }[] = [
  { cloth: '#e9dfc6', of: 'A sail of flour sack', say: 'It has stopped raining.' },
  { cloth: '#38465c', of: 'A sail of dark blue wool', say: 'If this finds you well, I am so glad. If it does not, there is a lamp on.' },
  { cloth: '#d86f63', of: 'A sail cut from a red apron', say: 'There\'s a pie. It\'s on the wall. I\'m not saying whose.' },
  { cloth: '#7f9a5c', of: 'A sail that was a seed packet', say: 'One boat. The bark was free.' },
  { cloth: '#d9a441', of: 'A sail of gold lining', say: 'For sale: one boat. One careful owner, on the whole.' },
  { cloth: '#5f86b8', of: 'Half an envelope for a sail', say: 'I ran beside this one all the way down. We tied.' },
  { cloth: '#8a7a68', of: 'A sail of old net', say: '' },
  { cloth: '#f2ede0', of: 'The corner of a towel', say: 'The boat, being mostly' },
  { cloth: '#a48ee0', of: 'A sail of violet silk', say: 'Chin up. The water is doing the work.' },
  { cloth: '#4d5a55', of: 'A sail with a hem', say: 'This is a boat. There is no rule against it. I looked.' },
  { cloth: '#c9b28a', of: 'A sail of clock paper', say: 'I timed it. It took as long as it took. I was so pleased.' }]
