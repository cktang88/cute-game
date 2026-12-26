import type * as THREE from 'three'
/** The other side of the record on any gramophone indoors: src/play/tune.ts says when there is something on it. */
export const otherSide: { label?(): string | null; turn?(horn: THREE.Vector3): void } = {}
