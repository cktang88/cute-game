/** Media keys and lock screens see the game's players as a music app. Their pause button is for somebody else's music, so it does nothing here. */
export function navSession() {
  const s = navigator.mediaSession; if (!s) return
  for (const a of ['play', 'pause', 'stop', 'seekbackward', 'seekforward', 'seekto', 'previoustrack', 'nexttrack'] as const) try { s.setActionHandler(a, () => { /* not ours */ }) } catch { /* this browser has no such key */ }
}
