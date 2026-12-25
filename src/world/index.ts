import * as THREE from 'three'
import type { Ctx, Pipeline, System } from '../core/types.ts'
import { heightAt, normalAt, pathDist, WORLD_SIZE } from './layout.ts'
// STUB: replaced by the world stream.
export function createPipeline(ctx: Ctx): Pipeline { return { render: (s, c) => ctx.renderer.render(s, c), resize() {} } }
export const worldSystems: System[] = [{
  name: 'world',
  setup(ctx) {
    const s = ctx.spaces.world.scene, g = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 256, 256).rotateX(-Math.PI / 2), p = g.attributes.position, n = g.attributes.normal
    const col = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, heightAt(x, z)); n.setXYZ(i, ...normalAt(x, z)); col.set(pathDist(x, z) < 1.8 ? [0.6, 0.45, 0.25] : [0.25, 0.42, 0.12], i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    s.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })))
    const w = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4aa0a8', transparent: true, opacity: 0.8, roughness: 0.1 })); s.add(w)
    s.add(new THREE.HemisphereLight('#cfe6ff', '#6a7a40', 1.6)); const l = new THREE.DirectionalLight('#fff0d0', 3); l.position.copy(ctx.uniforms.uSunDir.value).multiplyScalar(100); s.add(l)
    s.background = ctx.uniforms.uFogColor.value; s.fog = new THREE.Fog('#cfe0e6', 60, 420)
  },
}]
