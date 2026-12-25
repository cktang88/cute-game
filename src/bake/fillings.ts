/** What can go into a bake. Any fruit goes into anything; name, colour, taste and price follow from what is in it. */
export type Taste = 'sharp' | 'sweet' | 'dark' | 'flowery' | 'nutty'
export interface Filling {
  /** "Plum tart" */ word: string
  /** cooked with sugar */ jam: string
  /** fresh: the skin, and the flesh where it is cut */ skin: string; flesh: string
  /** how a piece of it lies on a tart */ cut: 'half' | 'slice' | 'berry' | 'round' | 'nut'
  taste: Taste
}
const f = (word: string, jam: string, skin: string, flesh: string, cut: Filling['cut'], taste: Taste): Filling => ({ word, jam, skin, flesh, cut, taste })
export const FILLINGS: Record<string, Filling> = {
  apple: f('Apple', '#d9983c', '#c22a26', '#f3dfa8', 'slice', 'sweet'),
  russet: f('Russet', '#b9762c', '#a8763a', '#f0dca6', 'slice', 'nutty'),
  pear: f('Pear', '#dcb45a', '#b9b04a', '#f5e8c0', 'slice', 'sweet'),
  quince: f('Quince', '#d0592c', '#e3c23a', '#f0d79a', 'slice', 'flowery'),
  plum: f('Plum', '#7a1836', '#4a2468', '#d98a3a', 'half', 'dark'),
  damson: f('Damson', '#4d1038', '#2c2350', '#a7a04a', 'half', 'sharp'),
  apricot: f('Apricot', '#ec8a24', '#f0a040', '#f7b85a', 'half', 'flowery'),
  fig: f('Fig', '#6e2438', '#48294a', '#c2495a', 'half', 'sweet'),
  medlar: f('Medlar', '#7a4422', '#8a6236', '#a8703c', 'half', 'dark'),
  cherry: f('Cherry', '#8f0c22', '#a3142a', '#c23a44', 'round', 'sweet'),
  strawberry: f('Strawberry', '#c41a24', '#d8232c', '#f2a08a', 'half', 'sweet'),
  raspberry: f('Raspberry', '#b8143c', '#d8385a', '#d8385a', 'berry', 'sharp'),
  blackberry: f('Blackberry', '#3c0c2c', '#231a3c', '#5a1a3c', 'berry', 'dark'),
  blueberry: f('Bilberry', '#33174e', '#3c4a8c', '#5a2a5a', 'round', 'dark'),
  redcurrant: f('Redcurrant', '#cf1622', '#e0202c', '#ef5a50', 'round', 'sharp'),
  gooseberry: f('Gooseberry', '#a9a43a', '#a8bf52', '#d2dc8c', 'round', 'sharp'),
  elderberry: f('Elderberry', '#2c0c2c', '#1f1428', '#4a143c', 'round', 'dark'),
  rosehip: f('Rosehip', '#d8421a', '#d83a20', '#ee8a3a', 'round', 'flowery'),
  cloudberry: f('Cloudberry', '#e88a24', '#f0a24a', '#f0a24a', 'berry', 'flowery'),
  sloe: f('Sloe', '#5a1030', '#2b3460', '#7a8a3a', 'round', 'sharp'),
  mulberry: f('Mulberry', '#4a0c26', '#3a1030', '#6a1838', 'berry', 'dark'),
  grape: f('Grape', '#5a2448', '#5a3a6e', '#b8a87a', 'round', 'sweet'),
  hazelnut: f('Hazelnut', '#a8743c', '#a9713f', '#ecd6a8', 'nut', 'nutty'),
  walnut: f('Walnut', '#8a5a30', '#b08a58', '#d8b888', 'nut', 'nutty'),
  chestnut: f('Chestnut', '#8c5c38', '#6d3b23', '#e8cf9a', 'nut', 'nutty'),
}
/** The garden marks its best with a prefix. */
export const plain = (id: string) => id.startsWith('perfect-') ? id.slice(8) : id
export const best = (id: string) => id.startsWith('perfect-')
export const filling = (id: string): Filling | null => FILLINGS[plain(id)] ?? null
/** Two together sometimes have a name of their own. Keys in alphabetical order. */
const PAIRS: Record<string, string> = {
  'apple+blackberry': 'Hedgerow', 'apple+hazelnut': 'Squirrel', 'apple+quince': 'October', 'apple+walnut': 'Orchard-floor', 'apple+raspberry': 'Pink-apple',
  'apricot+cherry': 'Midsummer', 'apricot+redcurrant': 'Sunburn', 'blackberry+elderberry': 'Inkpot', 'blackberry+pear': 'Late-September',
  'blackberry+blueberry': 'Purple-paw', 'blueberry+cloudberry': 'High-moor', 'blueberry+raspberry': 'Forest-edge', 'cherry+plum': 'Red-velvet', 'chestnut+pear': 'First-frost',
  'cloudberry+strawberry': 'Long-daylight', 'damson+plum': 'Cousins', 'elderberry+rosehip': 'Cold-remedy', 'fig+walnut': 'Sunny-wall', 'gooseberry+strawberry': 'Garden-gate',
  'hazelnut+pear': 'Old-friends', 'medlar+quince': 'Forgotten', 'raspberry+redcurrant': 'Garden-party', 'raspberry+strawberry': 'Summer', 'redcurrant+strawberry': 'Church-fete',
}
/** "Plum", "Hedgerow", "Fig and cherry". Empty for none. */
export function called(fills: string[]) {
  const l = [...new Set(fills.map(plain))].sort(); if (!l.length) return ''
  if (l.length === 1) return filling(l[0])?.word ?? ''
  return (PAIRS[l.join('+')]?.replaceAll('-', ' ')) ?? `${filling(l[0])!.word} and ${filling(l[1])!.word.toLowerCase()}`
}
