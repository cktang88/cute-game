import { hex, type V } from './geo.ts'
/** Crown colours in KINDS order: sunlit leaf, shaded leaf, light coming through. Sun leans yellow, shade leans teal. */
const P: [string, string, string][] = [
  ['#a3c961', '#4f9684', '#d2e04e'], // oak
  ['#bccf6c', '#5fa184', '#d8dc70'], // birch
  ['#7fae68', '#397a78', '#9cc060'], // pine
  ['#93c35e', '#3f8e7c', '#b8d458'], // beech
  ['#c6d472', '#69a27e', '#dce07a'], // willow
  ['#ffd6d6', '#dba3b4', '#ffb0b0'], // cherry
  ['#f2a83c', '#b04c58', '#ff9038'], // maple
  ['#8fbc5c', '#3a8478', '#acd050'], // elder
  ['#6c8733', '#3a6638', '#8a9a34'], // moss tufts
  ['#98b25c', '#3f6d58', '#a3a468'], // tamarisk: grey green, and little light comes through
  ['#86ab62', '#3a7468', '#8fae50'], // shore pine: deep, not lime against the sun
  ['#86b25c', '#2f6f6a', '#c4d846'], // tower cedar: dark within, and lit through like stained glass against the sun
  ['#8b9f55', '#33584a', '#8f9a40'], // hawthorn: olive, dark at heart
  ['#54786a', '#1f3b48', '#6f8f6a'], // fir under snow: near black, blue in the shade
]
export const KIND_COUNT = P.length
export const PALETTE: [V, V, V][] = P.map(p => [hex(p[0]), hex(p[1]), hex(p[2])])
