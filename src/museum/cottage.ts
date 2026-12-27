import * as THREE from 'three'
import { COTTAGE, paintMaterial } from './shading'
import { type Puff, limb, merge, part, rng } from './world'

/**
 * The woodworker's shop seen from the garden. It is a little cottage from outside and a great barn within,
 * as such places are. Everything is laid out round its own middle, door towards +z, then set down at the end of its path.
 */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const W = 4, D = 3.8, WALL = 3.1, RIDGE = 6.5
const PLANK = '#d9a566', PLANK2 = '#cc9553', DARK = '#6d4528', STONE = '#cfc3b2', TILE = ['#b95f48', '#c56d50', '#ad5642', '#cc7a58']

export const place = new THREE.Matrix4().makeRotationY(COTTAGE.yaw).setPosition(COTTAGE.x, COTTAGE.y, COTTAGE.z)
const inside = place.clone().invert(), tmp = V()

/** Keep walkers out of the walls. */
export function holdOff(p: THREE.Vector3) {
  const l = tmp.copy(p).applyMatrix4(inside), a = W + 0.55, b = D + 0.55
  if (Math.abs(l.x) >= a || Math.abs(l.z) >= b) return
  if (a - Math.abs(l.x) < b - Math.abs(l.z)) l.x = a * Math.sign(l.x || 1)
  else l.z = b * Math.sign(l.z || 1)
  const y = p.y
  p.copy(l.applyMatrix4(place)).y = y
}
/** Are you on the doorstep? */
export const atDoor = (p: THREE.Vector3) => { const l = tmp.copy(p).applyMatrix4(inside); return Math.abs(l.x) < 1.15 && l.z > 0 && l.z < D + 1.1 }

/** A painted board with a word or two on it. `arrow` points the way. */
export function sign(text: string, wide: number, arrow?: 'left' | 'right') {
  const cv = document.createElement('canvas'), w = Math.round(wide * 230)
  cv.width = w; cv.height = 150
  const g = cv.getContext('2d')!
  g.beginPath()
  if (arrow === 'right') { g.moveTo(6, 8); g.lineTo(w - 62, 8); g.lineTo(w - 6, 75); g.lineTo(w - 62, 142); g.lineTo(6, 142) }
  else if (arrow === 'left') { g.moveTo(w - 6, 8); g.lineTo(62, 8); g.lineTo(6, 75); g.lineTo(62, 142); g.lineTo(w - 6, 142) }
  else g.rect(6, 8, w - 12, 134)
  g.closePath(); g.fillStyle = '#6d4528'; g.fill(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#e0b070'; g.stroke()
  g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.textBaseline = 'middle'
  let size = 74
  do g.font = `700 ${size}px ui-sans-serif, -apple-system, "Segoe UI", sans-serif`; while (g.measureText(text).width > w - (arrow ? 130 : 60) && (size -= 3) > 30)
  g.fillText(text, w / 2 + (arrow === 'right' ? -16 : arrow === 'left' ? 16 : 0), 79)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * 150) / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.FrontSide }))
}

/** Lantern-lit cottage; returns what grows on it so the garden can plant it. */
export function buildCottage(scene: THREE.Scene): Puff[] {
  const r = rng(61), w: THREE.BufferGeometry[] = []
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, color: string, tilt = 0) =>
    w.push(part(new THREE.BoxGeometry(a, b, c), color, (m) => m.makeRotationZ(tilt).setPosition(x, y, z)))
  // stone footing, set a little into the hill
  box(0, -0.35, 0, W * 2 + 0.35, 1.2, D * 2 + 0.35, STONE)
  for (let i = 0; i < 34; i++) {
    const side = i % 4, t = r() * 2 - 1, s = 0.24 + r() * 0.18
    const [x, z] = side < 2 ? [t * W, (side ? 1 : -1) * (D + 0.17)] : [(side === 2 ? 1 : -1) * (W + 0.17), t * D]
    if (z > 0 && side < 2 && Math.abs(x) < 1.6) continue
    w.push(part(new THREE.SphereGeometry(s, 9, 7), r() < 0.5 ? STONE : '#bdb09e', (m) => m.makeScale(1.25, 0.72, side < 2 ? 0.4 : 1).setPosition(x, 0.02 + r() * 0.16, z)))
  }
  // walls of upright planks, tall enough to meet the roof
  const gable = (x: number) => WALL + (RIDGE - 0.25 - WALL) * (1 - Math.abs(x) / W)
  for (const f of [-1, 1]) for (let i = 0; i < 16; i++) {
    const x = -W + 0.25 + i * 0.5, top = gable(Math.abs(x) + 0.2)
    // leave the doorway open, and a round window above it
    const from = f > 0 && Math.abs(x) < 1.3 ? 1.55 + Math.sqrt(Math.max(0, 1.69 - x * x)) : 0
    box(x, (from + top) / 2, f * D, 0.485, top - from, 0.16, i % 2 ? PLANK : PLANK2)
  }
  // boards behind the planks, so no sky shows under the roof
  const gap = new THREE.Shape([new THREE.Vector2(-W, 0), new THREE.Vector2(W, 0), new THREE.Vector2(W, WALL), new THREE.Vector2(0, RIDGE), new THREE.Vector2(-W, WALL)])
  for (const f of [-1, 1]) w.push(part(new THREE.ShapeGeometry(gap), PLANK2, (m) => m.makeRotationY(f > 0 ? 0 : Math.PI).setPosition(0, 0, f * (D - 0.02))))
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) box(s * W, WALL / 2, -D + 0.27 + i * 0.505, 0.16, WALL, 0.49, i % 2 ? PLANK : PLANK2)
  // corner posts and a crooked beam
  for (const x of [-W, W]) for (const z of [-D, D]) w.push(limb([V(x, 0, z), V(x * 1.01, 1.6, z), V(x, WALL + 0.1, z)], 0.21, 0.18, DARK, 6, 8))
  for (const z of [-D, D]) w.push(limb([V(-W, WALL, z * 1.03), V(0, WALL + 0.14, z * 1.04), V(W, WALL, z * 1.03)], 0.15, 0.15, DARK, 8, 8))
  // roof: rows of clay tiles, sagging a little at the eaves
  const slope = Math.hypot(W + 0.7, RIDGE - WALL + 0.55), lean = Math.atan2(RIDGE - WALL + 0.55, W + 0.7)
  for (const s of [-1, 1]) for (let row = 0; row < 9; row++) for (let k = 0; k < 13; k++) {
    const t = (row + 0.5) / 9, x = s * (W + 0.7) * t, y = RIDGE - (RIDGE - WALL + 0.55) * t + 0.12 * Math.sin(t * 3.1) * -1 + 0.05
    w.push(part(new THREE.BoxGeometry(slope / 9 + 0.17, 0.11, 0.66), TILE[Math.floor(r() * TILE.length)], (m) =>
      m.makeRotationZ(-s * (lean - 0.09)).setPosition(x, y + r() * 0.03, (k - 6) * 0.68 + (row % 2 ? 0.17 : -0.17))))
  }
  w.push(limb([V(0, RIDGE + 0.1, -D - 0.85), V(0, RIDGE - 0.02, 0), V(0, RIDGE + 0.1, D + 0.85)], 0.2, 0.2, DARK, 8, 8))
  for (const f of [-1, 1]) for (const s of [-1, 1]) w.push(limb([V(0, RIDGE, f * (D + 0.8)), V(s * 2.3, 4.7, f * (D + 0.8)), V(s * (W + 0.75), WALL - 0.55, f * (D + 0.8))], 0.13, 0.12, DARK, 8, 7))
  // chimney
  box(-2.2, 5.7, -1.6, 0.95, 2.6, 0.95, STONE); box(-2.2, 7.02, -1.6, 1.2, 0.2, 1.2, '#bdb09e')
  // door frame, doorstep, open door
  w.push(part(new THREE.TorusGeometry(1.3, 0.17, 9, 26, Math.PI), DARK, (m) => m.makeTranslation(0, 1.55, D + 0.08)))
  for (const s of [-1, 1]) w.push(limb([V(s * 1.3, -0.1, D + 0.08), V(s * 1.33, 0.8, D + 0.08), V(s * 1.3, 1.6, D + 0.08)], 0.19, 0.17, DARK, 5, 8))
  w.push(part(new THREE.CylinderGeometry(1.7, 1.8, 0.2, 26), STONE, (m) => m.makeTranslation(0, 0.02, D + 0.5)))
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.lineTo(1.2, 0); leaf.lineTo(1.2, 1.5); leaf.quadraticCurveTo(1.1, 2.6, 0, 2.7)
  w.push(part(new THREE.ExtrudeGeometry(leaf, { depth: 0.1, bevelEnabled: false }), '#3f8f9f', (m) => m.makeRotationY(-1.15).setPosition(1.36, 0.12, D + 0.2)))
  // round windows
  for (const [x, y, z, turn] of [[0, 4.35, D + 0.1, 0], [W + 0.09, 1.75, 0.4, Math.PI / 2], [-W - 0.09, 1.75, 0.4, Math.PI / 2]]) {
    const at = (m: THREE.Matrix4) => m.makeRotationY(turn).setPosition(x, y, z), R = turn ? 0.72 : 0.55
    w.push(part(new THREE.TorusGeometry(R, 0.11, 8, 24), DARK, at))
    for (const q of [0, Math.PI / 2]) w.push(part(new THREE.CylinderGeometry(0.035, 0.035, R * 2, 6).rotateZ(q), DARK, at))
  }
  // a cartwheel, some logs and the lantern bracket
  w.push(part(new THREE.TorusGeometry(0.7, 0.09, 8, 26), DARK, (m) => m.makeRotationX(-0.2).setPosition(-2.75, 0.78, D + 0.34)))
  for (let i = 0; i < 4; i++) w.push(part(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 6), PLANK, (m) => m.makeRotationZ(i * 0.785).premultiply(new THREE.Matrix4().makeRotationX(-0.2)).setPosition(-2.75, 0.78, D + 0.34)))
  for (const [x, y] of [[2.4, 0.3], [2.95, 0.3], [3.5, 0.3], [2.68, 0.76], [3.22, 0.76]]) w.push(part(new THREE.CylinderGeometry(0.27, 0.27, 0.8, 12).rotateX(Math.PI / 2), '#a8703f', (m) => m.makeTranslation(x, y, D + 0.55)), part(new THREE.CircleGeometry(0.22, 12), '#efcf98', (m) => m.makeTranslation(x, y, D + 0.955)))
  w.push(limb([V(-1.75, 2.6, D + 0.05), V(-1.75, 2.75, D + 0.45), V(-1.75, 2.62, D + 0.75)], 0.045, 0.04, DARK, 6, 6), part(new THREE.ConeGeometry(0.24, 0.18, 8), DARK, (m) => m.makeTranslation(-1.75, 2.52, D + 0.72)))
  scene.add(new THREE.Mesh(merge(w).applyMatrix4(place), paintMaterial()))

  // lamplight: the lantern, the windows, and the glow through the doorway
  const glow: THREE.BufferGeometry[] = [part(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.25, 1), '#ffd98a', (m) => m.makeTranslation(-1.75, 2.25, D + 0.72))]
  glow.push(part(new THREE.CircleGeometry(0.55, 24), '#ffd88e', (m) => m.makeTranslation(0, 4.35, D + 0.095)))
  for (const s of [-1, 1]) glow.push(part(new THREE.CircleGeometry(0.72, 24), '#ffd88e', (m) => m.makeRotationY((s * Math.PI) / 2).setPosition(s * (W + 0.085), 1.75, 0.4)))
  scene.add(new THREE.Mesh(merge(glow).applyMatrix4(place), new THREE.MeshBasicMaterial({ vertexColors: true })))
  const way = new THREE.Shape(); way.moveTo(-1.3, 0); way.lineTo(1.3, 0); way.lineTo(1.3, 1.55); way.absarc(0, 1.55, 1.3, 0, Math.PI, false); way.lineTo(-1.3, 0)
  scene.add(new THREE.Mesh(new THREE.ShapeGeometry(way, 20).translate(0, 0.1, D + 0.02).applyMatrix4(place), new THREE.ShaderMaterial({
    vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 q; void main(){ float d=length((q-vec2(0.,1.3))*vec2(1.,.8)); vec3 c=mix(vec3(1.,.74,.34),vec3(.34,.13,.045),smoothstep(.1,1.55,d)); c=mix(c,vec3(.72,.42,.2),smoothstep(.55,.2,q.y)*.6);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })))
  const board = sign('Lend a hand', 2.5)
  board.applyMatrix4(new THREE.Matrix4().multiplyMatrices(place, new THREE.Matrix4().makeTranslation(0, 3.36, D + 0.34)))
  scene.add(board)

  // where the side path leaves the way in: a post that points to each place
  const post = new THREE.Group()
  post.add(new THREE.Mesh(merge([limb([V(0, -0.2, 0), V(0.05, 1.3, 0), V(0, 2.75, 0)], 0.1, 0.075, DARK, 8, 8), part(new THREE.SphereGeometry(0.12, 10, 8), '#e2b45c', (m) => m.makeTranslation(0, 2.8, 0))]), paintMaterial()))
  const back = part(new THREE.BoxGeometry(1.45, 0.38, 0.06), DARK), wood = paintMaterial()
  const arm = (text: string, y: number, yaw: number, dir: 'left' | 'right') => {
    const g = new THREE.Group(), s = sign(text, 2, dir)
    s.position.z = 0.13; g.add(s, new THREE.Mesh(back, wood))
    g.position.y = y; g.rotation.y = yaw
    g.children[1].position.z = 0.06
    post.add(g)
  }
  arm('Lend a hand', 2.36, 0, 'right')
  arm('Paintings', 1.78, Math.PI / 2, 'right')
  post.position.set(3.5, 0, 43.1)
  scene.add(post)

  const leaves: Puff[] = []
  const grow = (x: number, y: number, z: number, s: number, tint = 1) => leaves.push({ c: V(x, y, z).applyMatrix4(place), r: 0.42 * s, n: 22, size: 0.22 * s, tint, squash: 0.85 })
  for (let i = 0; i < 9; i++) grow(W + 0.1 - i * 0.05, 0.4 + i * 0.33, D + 0.2, 1.1 - i * 0.05, i % 4 === 2 ? 0 : 1)
  for (let i = 0; i < 8; i++) grow(3.7 - i * 0.42, WALL + 0.2 + i * 0.33, D + 0.95, 0.9, i % 3 === 1 ? 0 : 1)
  for (let i = 0; i < 5; i++) { grow(-W - 0.35, 0.35 + (i % 2) * 0.2, -D + 1 + i * 1.3, 1.5, i % 2 ? 2 : 1); grow(W + 0.4, 0.35, -D + 0.6 + i * 1.1, 1.4, i % 2 ? 1 : 2) }
  return leaves
}
