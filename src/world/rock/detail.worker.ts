import { type Tile, refine, valleyGround } from './detail.ts'
import { mass, wear } from './weather.ts'
import type { Cut } from './solid.ts'
import type { Block } from './stack.ts'

let ground: ReturnType<typeof valleyGround>, groups: Block[][]
type Request = { heights: Float32Array; groups: Block[][]; tops: Map<Cut[], Float32Array>; hard: boolean } | { more: Block[][]; tops: Map<Cut[], Float32Array> } | { group: number; tile: Tile }
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if ('heights' in data) {
    wear.hard = data.hard
    ground = valleyGround(data.heights); groups = data.groups
    // Structured cloning preserves the identity of each cut list in groups and tops.
    for (const [cuts, values] of data.tops) mass(cuts).map = values
    return
  }
  if ('more' in data) {
    groups.push(...data.more)
    for (const [cuts, values] of data.tops) mass(cuts).map = values
    return
  }
  const job = refine(groups[data.group], data.tile, ground)
  for (;;) {
    const step = job.next()
    if (!step.done) continue
    const transfer: Transferable[] = []
    for (const part of [step.value.stone, step.value.sod, step.value.tufts]) {
      if (part) transfer.push(part.P.buffer, part.N.buffer, part.S.buffer, part.I.buffer)
    }
    self.postMessage(step.value, { transfer })
    return
  }
}
