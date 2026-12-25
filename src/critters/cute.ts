/** The numbers that decide how sweet an animal is, for all of them in one place. Everything here multiplies or replaces what species.ts says, so a change shows on all twelve at once. */
export const CUTE = {
  /** the head against the body; the height of everything below it */ head: 1.12, tall: 0.92,
  /** reach of the muzzle; its size; nose; mouth */ snout: 0.6, muzzle: 0.86, nose: 0.76, mouth: 0.76,
  /** hair length: head, trunk, limbs, tail */ fur: { head: 0.5, body: 0.62, limb: 0.6, tail: 0.95 },
  /** breadth of the belly, and of the chest */ hip: 1.16, chest: 0.94, /** arms and legs: thickness */ limb: 1.1,
  /** colour in the cheeks, 0 to 1 */ blush: 0.34, /** ears */ ear: 1.16, /** how much taller than wide the eyes are */ oval: 1.17, /** whiskers */ whisker: 0.62, /** the most a villager's own character may lower a lid: in general, and for the cat, the fox and the frog */ lid: 0.07, sly: 0.18, /** lower lid at rest */ low: 0.12,
}
