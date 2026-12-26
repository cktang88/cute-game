/** A few held tones the shared effects list does not have: singing stones, crystals. They go through the game's own mixing desk, so volume, a hidden tab and the browser's rules hold for them too. */
import type { Ctx } from '../core/types.ts'
export function tone(ctx: Ctx, f: number, len: number, vol: number, kind: 'glass' | 'stone' | 'hum' | 'record' = 'glass') { ctx.audio.tone?.(f, len, vol, kind) }
