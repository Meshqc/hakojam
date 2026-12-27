import * as THREE from 'three'
import { type Job, PIECES, type Piece, picture, tidy } from '../catalog'
import { Avatar } from './avatar'
import { sign } from './cottage'
import type { Room } from './room'
import { sakura, blossomSheet } from './sakura'
import { GLSL, U, paintMaterial, terrainH } from './shading'
import { type Puff, type Spot, foliage, lanterns, leafMaterial, limb, merge, part, rng, sky } from './world'

/**
 * The woodworker's shop, where Lend a hand lives: a barn beside the great cherry tree, full of wooden things to mend.
 * A bird is a good first fix, a cart a regular job, and an ivy-covered boat has waited a long while.
 */
const X = 15, BACK = 22, FRONT = 60, EAVES = 5.6
const PROFILE: [number, number][] = [[X, EAVES], [9, 9.4], [0, 12]] // the roof, from the eaves to the ridge
const WINDOW = { y: 6.1, r: 3.5 }, DOOR = { y: 3, r: 2.7 }
const SIDE = [30, 41, 52] // round windows along the walls
const LAMPS: [number, number, number][] = [[-4.4, 5.3, 31], [4.4, 5.3, 31], [-4.4, 5.3, 42.5], [4.4, 5.3, 42.5], [-4.4, 5.3, 54], [4.4, 5.3, 54]]

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const OAK = '#a8703f', DARK = '#6d4528', HONEY = '#d9a05b', PALE = '#efcf98', IRON = '#59606b'
const PAINTS = ['#3f8f9f', '#d0694a', '#e0a93e', '#6f9a55', '#8571b8', '#c9688a']

const roofAt = (x: number) => {
  const a = Math.abs(x)
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i]
    if (a >= x1) return y0 + ((x0 - a) / (x0 - x1)) * (y1 - y0)
  }
  return EAVES
}

/* ---------- light: lanterns, and day through the round window and the door ---------- */
const f = (n: number) => n.toFixed(2)
const LIGHT = /* glsl */ `${GLSL}
vec3 shop(vec3 base, vec3 N, vec3 p){
  vec3 V=normalize(cameraPosition-p);
  vec3 l=mix(vec3(.38,.31,.32),vec3(.60,.53,.49),N.y*.5+.5);
  l+=vec3(.36,.31,.24)*smoothstep(-.08,.22,dot(N,uSun));
  l+=vec3(.34,.44,.50)*(max(dot(N,normalize(vec3(0.,.35,-1.))),0.)*smoothstep(20.,0.,p.z-${f(BACK)})+max(dot(N,normalize(vec3(0.,.3,1.))),0.)*smoothstep(13.,0.,${f(FRONT)}-p.z));
  vec3 lamp[6];
  ${LAMPS.map((p, i) => `lamp[${i}]=vec3(${p.map(f).join(',')});`).join(' ')}
  for(int i=0;i<6;i++){ vec3 d=lamp[i]-p; float r=length(d); l+=vec3(1.,.68,.36)*.56*smoothstep(-.35,.9,dot(N,d/r))/(1.+.075*r*r); }
  float rim=pow(1.-max(dot(N,V),0.),3.5);
  return base*(l+vec3(.5,.42,.32)*rim*.4);
}`

/** For everything made of wood: painted, softly lit, with a little grain. */
const woodMaterial = (side: THREE.Side = THREE.FrontSide) =>
  new THREE.ShaderMaterial({
    vertexColors: true, uniforms: U, side,
    vertexShader: `varying vec3 vN,vW,vC,vL; void main(){ vL=position; vC=color; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${LIGHT} varying vec3 vN,vW,vC,vL; void main(){
      vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
      vec3 b=vC*(.93+.13*noise(vec2(vL.x*2.2+vL.z*1.3,vL.y*15.+vL.z*9.)));
      gl_FragColor=vec4(shop(b,N,vW),1.);
      #include <colorspace_fragment>
    }`,
  })

/** Floor, walls and roof: wide uneven boards. `aB` = metres across the boards, metres along them. */
const boardMaterial = () =>
  new THREE.ShaderMaterial({
    vertexColors: true, uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aB; varying vec2 vB; varying vec3 vN,vW,vC; void main(){ vB=aB; vC=color; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `${LIGHT} varying vec2 vB; varying vec3 vN,vW,vC; void main(){
      vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
      float bow=.05*sin(vB.y*.5+floor(vB.x/.62)*2.); float x=vB.x/.62+bow, id=floor(x), e=min(fract(x),1.-fract(x));
      float cut=vB.y/5.+hash(vec2(id,3.)); float end=min(fract(cut),1.-fract(cut))*5.;
      float tone=hash(vec2(id,floor(cut)));
      vec3 b=vC*(.86+.26*tone)*(.94+.12*noise(vec2(vB.x*9.,vB.y*.9+tone*30.)));
      float w=fwidth(x)*1.2;
      b*=1.-.42*smoothstep(.045+w,.0,e)-.3*smoothstep(.05,.0,end);
      // corners gather shade, and so does the ground under your feet
      float ao=smoothstep(0.,1.6,min(min(${f(X)}-abs(vW.x),vW.z-${f(BACK)}),${f(FRONT)}-vW.z));
      if(vW.y<.02) b*=mix(.62,1.,ao)*(1.-.5*smoothstep(.55,.18,length((vW.xz-uPlayer.xz)*vec2(1.,1.15)))*(1.-clamp(uPlayer.y*.5,0.,.7)));
      else b*=mix(.72,1.,smoothstep(0.,1.4,vW.y));
      gl_FragColor=vec4(shop(b,N,vW),1.);
      #include <colorspace_fragment>
    }`,
  })

/* ---------- the barn ---------- */
function withBoards(g: THREE.BufferGeometry, color: string, across: (x: number, y: number, z: number) => [number, number]) {
  const n = part(g, color), p = n.attributes.position, b = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) b.set(across(p.getX(i), p.getY(i), p.getZ(i)), i * 2)
  n.setAttribute('aB', new THREE.BufferAttribute(b, 2))
  return n
}

function shell() {
  const out: THREE.BufferGeometry[] = []
  out.push(withBoards(new THREE.PlaneGeometry(X * 2, FRONT - BACK).rotateX(-Math.PI / 2).translate(0, 0, (FRONT + BACK) / 2), '#c9ad84', (x, _y, z) => [x, z]))
  // the two ends: a gable with a round hole in it
  for (const front of [false, true]) {
    const s = new THREE.Shape()
    s.moveTo(-X, 0)
    if (front) { s.lineTo(-DOOR.r, 0); s.lineTo(-DOOR.r, DOOR.y); s.absarc(0, DOOR.y, DOOR.r, Math.PI, 0, true); s.lineTo(DOOR.r, 0) }
    s.lineTo(X, 0)
    for (const [x, y] of PROFILE) s.lineTo(x, y)
    for (const [x, y] of [...PROFILE].reverse().slice(1)) s.lineTo(-x, y)
    s.lineTo(-X, 0)
    if (!front) s.holes.push(new THREE.Path().absarc(0, WINDOW.y, WINDOW.r, 0, Math.PI * 2, true))
    out.push(withBoards(new THREE.ShapeGeometry(s, 40).rotateY(front ? Math.PI : 0).translate(0, 0, front ? FRONT : BACK), '#b98d62', (x, y) => [x, y]))
  }
  // side walls with three round windows each
  for (const s of [-1, 1]) {
    const w = new THREE.Shape([new THREE.Vector2(BACK, 0), new THREE.Vector2(FRONT, 0), new THREE.Vector2(FRONT, EAVES), new THREE.Vector2(BACK, EAVES)])
    for (const z of SIDE) w.holes.push(new THREE.Path().absarc(z, 3.7, 1.05, 0, Math.PI * 2, true))
    const g = new THREE.ShapeGeometry(w, 28).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, s * X, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -s, 0, 0)
    // triangles must face the way their normals do, or the light comes out backwards
    const ix = g.index!
    const a = V(), b = V(), c = V()
    a.fromBufferAttribute(g.attributes.position, ix.getX(0)); b.fromBufferAttribute(g.attributes.position, ix.getX(1)); c.fromBufferAttribute(g.attributes.position, ix.getX(2))
    if (b.sub(a).cross(c.sub(a)).x * -s < 0) for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t) }
    out.push(withBoards(g, '#b98d62', (_x, y, z) => [z, y]))
    // the roof above it
    let run = 0
    for (let i = 1; i < PROFILE.length; i++) {
      const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i], l = Math.hypot(x1 - x0, y1 - y0), from = run
      const q = new THREE.PlaneGeometry(FRONT - BACK, l, 1, 1)
      const dir = V(s * (x1 - x0), y1 - y0, 0).normalize(), along = V(0, 0, s)
      q.applyMatrix4(new THREE.Matrix4().makeBasis(along, dir, V().crossVectors(along, dir)).setPosition((s * (x0 + x1)) / 2, (y0 + y1) / 2, (FRONT + BACK) / 2))
      out.push(withBoards(q, '#8a6547', (_x, y, z) => [from + ((y - y0) / (y1 - y0)) * l, z]))
      run += l
    }
  }
  return merge(out)
}

function timber(r: () => number) {
  const w: THREE.BufferGeometry[] = []
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, color: string, turn = 0) =>
    w.push(part(new THREE.BoxGeometry(a, b, c), color, (m) => m.makeRotationY(turn).setPosition(x, y, z)))
  // crooked beams, bent like ribs
  for (let i = 0; i <= 6; i++) {
    const z = BACK + 0.35 + (i / 6) * (FRONT - BACK - 0.7)
    for (const s of [-1, 1]) {
      const j = () => (r() - 0.5) * 0.18
      w.push(limb([V(s * (X - 0.25), -0.1, z), V(s * (X - 0.3) + j(), 3, z + j()), V(s * (X - 0.9), 5.5, z + j()), V(s * 8.8, 8.95 + j(), z), V(s * 4, 10.4, z), V(0, 11.55, z)], 0.36, 0.27, DARK, 26, 8))
      w.push(limb([V(s * (X - 0.4), 3.6, z), V(s * 13, 5.3, z), V(s * 10.6, 7.4, z)], 0.17, 0.14, OAK, 8, 7))
    }
    if (i > 0 && i < 6) w.push(limb([V(-9.6, 8.2, z), V(-3, 8 + r() * 0.2, z), V(3, 8 + r() * 0.2, z), V(9.6, 8.2, z)], 0.24, 0.22, DARK, 14, 8))
  }
  w.push(limb([V(0, 11.7, BACK), V(0.1, 11.6, 41), V(0, 11.7, FRONT)], 0.3, 0.3, DARK, 10, 8))

  // round window: a thick ring and curved bars
  const ring = (R: number, t: number, color: string, place: (m: THREE.Matrix4) => THREE.Matrix4) => w.push(part(new THREE.TorusGeometry(R, t, 9, 44), color, place))
  ring(WINDOW.r, 0.26, DARK, (m) => m.makeTranslation(0, WINDOW.y, BACK + 0.08))
  ring(WINDOW.r - 0.27, 0.07, HONEY, (m) => m.makeTranslation(0, WINDOW.y, BACK + 0.2))
  for (const s of [-1, 1]) w.push(limb([V(s * 1.3, WINDOW.y - 3.3, BACK + 0.08), V(s * 0.95, WINDOW.y, BACK + 0.08), V(s * 1.3, WINDOW.y + 3.3, BACK + 0.08)], 0.09, 0.09, DARK, 10, 7))
  w.push(limb([V(-3.4, WINDOW.y - 0.5, BACK + 0.08), V(0, WINDOW.y - 0.3, BACK + 0.08), V(3.4, WINDOW.y - 0.5, BACK + 0.08)], 0.09, 0.09, DARK, 10, 7))
  for (const s of [-1, 1]) for (const z of SIDE) {
    const at = (m: THREE.Matrix4) => m.makeRotationY(Math.PI / 2).setPosition(s * (X - 0.05), 3.7, z)
    ring(1.05, 0.13, DARK, at)
    w.push(part(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 7), DARK, (m) => m.makeTranslation(s * (X - 0.05), 3.7, z)), part(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 7).rotateX(Math.PI / 2), DARK, (m) => m.makeTranslation(s * (X - 0.05), 3.7, z)))
  }
  // door frame
  w.push(part(new THREE.TorusGeometry(DOOR.r, 0.28, 9, 32, Math.PI), DARK, (m) => m.makeTranslation(0, DOOR.y, FRONT - 0.08)))
  for (const s of [-1, 1]) w.push(limb([V(s * DOOR.r, -0.1, FRONT - 0.08), V(s * (DOOR.r + 0.05), 1.5, FRONT - 0.08), V(s * DOOR.r, DOOR.y + 0.05, FRONT - 0.08)], 0.31, 0.27, DARK, 6, 9))

  // tools on the walls, pots on the shelves
  for (const s of [-1, 1]) for (const z of [35.5, 46.5]) {
    const x = s * (X - 0.1), n = -s
    box(x, 2.75, z, 0.1, 1.9, 3.2, HONEY)
    for (let k = 0; k < 4; k++) {
      const q = z - 1.1 + k * 0.72, y = 2.75
      w.push(part(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 8), PALE, (m) => m.makeTranslation(x + n * 0.14, y, q)))
      if (k === 0) w.push(part(new THREE.BoxGeometry(0.16, 0.2, 0.5), IRON, (m) => m.makeTranslation(x + n * 0.16, y + 0.55, q)))
      if (k === 1) w.push(part(new THREE.BoxGeometry(0.06, 0.5, 0.2), IRON, (m) => m.makeTranslation(x + n * 0.14, y + 0.7, q)))
      if (k === 2) w.push(part(new THREE.CylinderGeometry(0.02, 0.17, 0.5, 4), IRON, (m) => m.makeTranslation(x + n * 0.14, y + 0.68, q)))
      if (k === 3) w.push(part(new THREE.TorusGeometry(0.24, 0.05, 7, 18), IRON, (m) => m.makeRotationY(Math.PI / 2).setPosition(x + n * 0.14, y + 0.68, q)))
    }
    box(s * (X - 0.4), 1.35, z, 0.8, 0.09, 3.4, OAK)
    for (let k = 0; k < 7; k++) {
      const h = 0.24 + r() * 0.22, c = PAINTS[Math.floor(r() * PAINTS.length)], q = z - 1.4 + k * 0.46
      w.push(part(new THREE.CylinderGeometry(0.15, 0.12, h, 12), k % 3 ? c : PALE, (m) => m.makeTranslation(s * (X - 0.42), 1.4 + h / 2, q)))
    }
  }
  // log piles and barrels by the door
  for (const s of [-1, 1]) {
    for (let row = 0; row < 4; row++) for (let k = 0; k < 5 - row; k++) {
      const y = 0.32 + row * 0.55, x = s * (8 + k * 0.64 + row * 0.32), z = FRONT - 1.1 + (r() - 0.5) * 0.2
      w.push(part(new THREE.CylinderGeometry(0.31, 0.31, 1.7, 12).rotateX(Math.PI / 2), OAK, (m) => m.makeTranslation(x, y, z)))
      for (const [R, c, o] of [[0.25, PALE, 0.865], [0.15, HONEY, 0.875], [0.07, PALE, 0.885]] as [number, string, number][]) w.push(part(new THREE.CircleGeometry(R, 14), c, (m) => m.makeRotationY(Math.PI).setPosition(x, y, z - o)))
    }
    const prof = [[0, 0], [0.46, 0], [0.58, 0.55], [0.46, 1.1], [0.4, 1.1], [0.4, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y))
    w.push(part(new THREE.LatheGeometry(prof, 18), HONEY, (m) => m.makeTranslation(s * 4.7, 0, FRONT - 0.95)))
    for (const y of [0.22, 0.88]) w.push(part(new THREE.TorusGeometry(0.53, 0.035, 6, 22).rotateX(Math.PI / 2), IRON, (m) => m.makeTranslation(s * 4.7, y, FRONT - 0.95)))
  }
  // planks leaning in the far corners
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) w.push(part(new THREE.BoxGeometry(0.42, 4.4 - k * 0.5, 0.09), k % 2 ? PALE : HONEY, (m) => m.makeRotationX(-0.13).setPosition(s * (14 - k * 0.5), 2.1 - k * 0.25, BACK + 0.6)))
  // curls of shaved wood on the floor
  for (let i = 0; i < 90; i++) {
    const g = new THREE.TorusGeometry(0.07 + r() * 0.07, 0.016, 4, 12, 3.4 + r() * 2).scale(1, 1, 2.6)
    const x = (r() - 0.5) * 24, z = BACK + 2 + r() * (FRONT - BACK - 4)
    w.push(part(g, r() < 0.5 ? '#f3d9a6' : PALE, (m) => m.makeRotationFromEuler(new THREE.Euler(1.3 + r() * 0.5, r() * 6, r() * 6)).setPosition(x, 0.06, z)))
  }
  // lantern hooks and cages
  for (const [x, y, z] of LAMPS) {
    w.push(part(new THREE.CylinderGeometry(0.02, 0.02, 9.6 - y, 5), DARK, (m) => m.makeTranslation(x, (9.6 + y) / 2 + 0.4, z)))
    w.push(part(new THREE.ConeGeometry(0.42, 0.3, 8), DARK, (m) => m.makeTranslation(x, y + 0.52, z)), part(new THREE.CylinderGeometry(0.3, 0.24, 0.12, 8), DARK, (m) => m.makeTranslation(x, y - 0.42, z)))
    for (let k = 0; k < 4; k++) w.push(part(new THREE.CylinderGeometry(0.022, 0.022, 0.84, 5), DARK, (m) => m.makeTranslation(x + Math.cos(k * 1.571 + 0.78) * 0.29, y, z + Math.sin(k * 1.571 + 0.78) * 0.29)))
  }
  return merge(w)
}

/** Soft shade under things that stand on the floor. */
function shadows(list: { x: number; z: number; w: number; d: number }[]) {
  const pos: number[] = [], uv: number[] = []
  for (const { x, z, w, d } of list)
    for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { pos.push(x + (a * w) / 2, 0.012, z + (b * d) / 2); uv.push(a, b) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 q; void main(){ float r=length(q*q); gl_FragColor=vec4(.16,.07,.04,.5*smoothstep(1.,.15,r)); }`,
  }))
}

/** Daylight slanting in through the left windows, with the pools it makes on the floor. */
function shafts() {
  const d = U.uSun.value.clone().negate(), group = new THREE.Group()
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN,vW; varying float vT; void main(){ vT=uv.y; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vN,vW; varying float vT; void main(){ float e=abs(dot(normalize(vN),normalize(cameraPosition-vW))); gl_FragColor=vec4(vec3(1.,.86,.6),.085*pow(e,1.6)*(1.-.7*vT)); }`,
  })
  const pool = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 q; void main(){ float bar=smoothstep(.03,.07,abs(q.x))*smoothstep(.03,.07,abs(q.y)); gl_FragColor=vec4(vec3(1.,.8,.48),.3*smoothstep(1.,.82,length(q))*bar); }`,
  })
  for (const z of SIDE) {
    const t = 3.7 / -d.y, pos: number[] = [], uv: number[] = [], nor: number[] = [], N = 22
    const at = (a: number, k: number) => V(-X + 0.1 + d.x * t * k, 3.7 + Math.sin(a) + d.y * t * k, z + Math.cos(a) + d.z * t * k)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832
      for (const [q, k] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { pos.push(...at(q, k).toArray()); uv.push(0, k); nor.push(0, Math.sin(q), Math.cos(q)) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    group.add(new THREE.Mesh(g, mat))
    group.add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.1).rotateX(-Math.PI / 2).translate(-X + 0.1 + d.x * t, 0.02, z + d.z * t), pool))
  }
  return group
}

/** Sawdust hanging in the light. */
function dust(r: () => number) {
  const n = 170, p = new Float32Array(n * 3), s = new Float32Array(n)
  for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 26, r() * 6, BACK + 1 + r() * (FRONT - BACK - 2)], i * 3); s[i] = r() }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1))
  return new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime; attribute float aS; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y-uTime*(.05+.07*aS),6.); p.x+=sin(uTime*.3+aS*40.)*.5; p.z+=cos(uTime*.24+aS*70.)*.5;
      vec4 v=viewMatrix*vec4(p,1.); vA=(.35+.5*aS)*smoothstep(1.,3.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=clamp(26.*(.5+aS)/-v.z,1.5,7.); }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.9,.66,vA*smoothstep(.5,.1,d)); }`,
  }))
}

/** What you glimpse outside: the cherry tree on its hill. */
function outside(r: () => number) {
  const group = new THREE.Group()
  const g = new THREE.CircleGeometry(130, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2)
  const fine = new THREE.PlaneGeometry(60, 60, 48, 48).rotateX(-Math.PI / 2), p = fine.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, 1.7 * Math.exp(-(p.getX(i) ** 2 + p.getZ(i) ** 2) / 60) - 0.1)
  fine.computeVertexNormals()
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `${GLSL} varying vec3 vW; void main(){
      float shd=smoothstep(14.,8.,length(vW.xz-vec2(5.,-3.)))*(.55+.45*noise(vW.xz*.9));
      vec3 c=grassCol(vW.xz)*(.9+.2*noise(vW.xz*vec2(6.,2.5)));
      float e=abs(vW.x+sin((vW.z-60.)*.16)*1.2)-2.1+(noise(vW.xz*1.7)-.5)*.5; if(vW.z>59.) c=mix(slabs(vW.xz,c),c,smoothstep(-.12,.12,e));
      gl_FragColor=vec4(haze(c*mix(uSunCol,uShade,shd*.9)+c*uSkyMid*.12,vW),1.);
      #include <colorspace_fragment>
    }`,
  })
  group.add(new THREE.Mesh(g.translate(0, -0.14, 0), mat), new THREE.Mesh(fine, mat))
  const tree = sakura(rng(9))
  group.add(new THREE.Mesh(merge(tree.wood), paintMaterial({ bark: true })))
  group.add(foliage(tree.clouds, leafMaterial(blossomSheet()), V(0, terrainH(0, 0) + 8, 0)))
  // the lamps along the way in
  const lamp = lanterns(), along = (g: THREE.BufferGeometry) => g.translate(0, -0.1, 34)
  group.add(new THREE.Mesh(along(merge(lamp.post)), paintMaterial()), new THREE.Mesh(along(merge(lamp.glass)), paintMaterial({ glow: 1 })))
  const puffs: Puff[] = []
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283, d = 24 + r() * 26, x = Math.sin(a) * d, z = (i % 2 ? 0 : 82) + Math.cos(a) * d * (i % 2 ? 1 : 0.4)
    if (z > BACK - 4 && z < FRONT + 4 && Math.abs(x) < X + 4) continue
    if (Math.abs(x) < 4) continue
    const s = 1 + r() * 1.3
    puffs.push({ c: V(x, s * 0.7, z), r: 1.5 * s, n: 54, size: 0.5 * s, tint: r() < 0.6 ? 1 : 0, squash: 0.9 })
  }
  group.add(foliage(puffs, leafMaterial()))
  return group
}

/* ---------- things to mend ---------- */
const ball = (x: number, y: number, z: number, a: number, b: number, c: number, color: string, turn = 0) =>
  part(new THREE.SphereGeometry(1, 18, 13), color, (m) => m.compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), turn), V(a, b, c)))
const rod = (a: THREE.Vector3, b: THREE.Vector3, r0: number, color: string, r1 = r0) => limb([a, a.clone().lerp(b, 0.5), b], r0, r1, color, 3, 8)

function wheel() {
  const R = 0.62, w: THREE.BufferGeometry[] = [part(new THREE.TorusGeometry(R, 0.085, 9, 30).scale(1, 1, 1.25), DARK), part(new THREE.TorusGeometry(R - 0.09, 0.035, 6, 30), HONEY)]
  for (let i = 0; i < 8; i++) { const a = i * 0.7854; w.push(rod(V(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0), V(Math.cos(a) * R, Math.sin(a) * R, 0), 0.05, HONEY)) }
  w.push(part(new THREE.CylinderGeometry(0.15, 0.17, 0.26, 14).rotateX(Math.PI / 2), OAK), part(new THREE.SphereGeometry(0.085, 10, 8), '#e2b45c', (m) => m.makeTranslation(0, 0, 0.14)))
  return merge(w)
}

type Model = { still: THREE.BufferGeometry; /** the part that stirs when you come close */ loose: THREE.BufferGeometry; hinge: THREE.Vector3 }

/** A little wooden bird on a bench, one wing hanging. */
function bird(paint: string): Model {
  const w: THREE.BufferGeometry[] = []
  // its bench
  w.push(part(new THREE.BoxGeometry(2.3, 0.14, 0.95), OAK, (m) => m.makeTranslation(0, 0.88, 0)))
  for (const x of [-0.95, 0.95]) for (const z of [-0.32, 0.32]) w.push(rod(V(x, 0.84, z), V(x * 1.1, 0, z * 1.2), 0.085, DARK, 0.065))
  w.push(rod(V(-0.98, 0.35, 0), V(0.98, 0.35, 0), 0.05, DARK))
  // a mallet, a chisel and shavings beside it
  w.push(part(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12).rotateX(Math.PI / 2), PALE, (m) => m.makeTranslation(0.88, 1.05, 0.18)), rod(V(0.88, 1.05, 0.18), V(0.6, 1, 0.38), 0.03, DARK))
  for (let i = 0; i < 4; i++) w.push(part(new THREE.TorusGeometry(0.06, 0.013, 4, 10, 4.4).scale(1, 1, 2.4), PALE, (m) => m.makeRotationY(i * 1.4).setPosition(-0.9 + i * 0.13, 1.01, 0.28 - (i % 2) * 0.12)))
  const y = 1.45
  w.push(ball(0, y, 0, 0.47, 0.31, 0.3, HONEY, 0.16), ball(0.09, y - 0.07, 0, 0.36, 0.25, 0.275, PALE, 0.2))
  w.push(ball(0.44, y + 0.29, 0, 0.225, 0.215, 0.205, HONEY), ball(0.42, y + 0.41, 0, 0.17, 0.11, 0.15, paint))
  w.push(part(new THREE.ConeGeometry(0.075, 0.24, 10).rotateZ(-Math.PI / 2), '#d9774f', (m) => m.makeTranslation(0.74, y + 0.27, 0)))
  for (const s of [-1, 1]) {
    w.push(ball(0.55, y + 0.33, s * 0.165, 0.038, 0.045, 0.03, '#2b2220'), ball(0.562, y + 0.345, s * 0.188, 0.013, 0.013, 0.01, '#ffffff'))
    w.push(rod(V(0.06 + s * 0.05, y - 0.26, s * 0.12), V(0.08 + s * 0.05, 0.96, s * 0.13), 0.022, DARK), part(new THREE.BoxGeometry(0.2, 0.03, 0.1), DARK, (m) => m.makeTranslation(0.13 + s * 0.05, 0.965, s * 0.13)))
  }
  for (const k of [-1, 0, 1]) w.push(ball(-0.58, y + 0.05 + k * 0.06, k * 0.1, 0.28, 0.03, 0.075, k ? paint : HONEY, 0.22 - k * 0.1))
  // the key that winds it
  w.push(rod(V(-0.08, y + 0.26, 0), V(-0.12, y + 0.46, 0), 0.028, '#e2b45c'))
  for (const s of [-1, 1]) w.push(part(new THREE.TorusGeometry(0.075, 0.024, 7, 14), '#e2b45c', (m) => m.makeTranslation(-0.125 + s * 0.09, y + 0.52, 0)))
  // the good wing
  w.push(ball(-0.08, y + 0.05, -0.29, 0.33, 0.17, 0.045, paint, 0.2))
  // the loose one, drawn from its shoulder
  const l = [ball(-0.16, -0.05, 0, 0.32, 0.17, 0.045, paint, 0.15)]
  for (let i = 0; i < 3; i++) l.push(ball(-0.36 - i * 0.04, -0.14 + i * 0.1, 0.02, 0.17, 0.045, 0.035, i % 2 ? PALE : paint, 0.45 - i * 0.2))
  l.push(ball(0.02, 0.02, 0.04, 0.035, 0.035, 0.03, '#e2b45c'))
  return { still: merge(w), loose: merge(l), hinge: V(0.1, y + 0.1, 0.3) }
}

/** A cart with a wheel off, propped on a log. */
function cart(paint: string): Model {
  const w: THREE.BufferGeometry[] = [], y0 = 0.82, wh = wheel()
  w.push(part(new THREE.BoxGeometry(2.6, 0.1, 1.24), OAK, (m) => m.makeTranslation(0, y0, 0)))
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) w.push(part(new THREE.BoxGeometry(2.66 + k * 0.1, 0.19, 0.07), k === 2 ? paint : k ? HONEY : '#c98f50', (m) => m.makeRotationX(s * 0.16).setPosition(0, y0 + 0.17 + k * 0.215, s * (0.66 + k * 0.035))))
    for (const x of [-1.05, 0, 1.05]) w.push(rod(V(x, y0 - 0.05, s * 0.7), V(x * 1.05, y0 + 0.82, s * 0.83), 0.05, DARK))
    for (let k = 0; k < 3; k++) w.push(part(new THREE.BoxGeometry(0.07, 0.19, 1.3 + k * 0.07), k === 2 ? paint : HONEY, (m) => m.makeTranslation(s * (1.31 + k * 0.04), y0 + 0.17 + k * 0.215, 0)))
    w.push(rod(V(1.2, y0, s * 0.42), V(2.35, y0 + 0.24, s * 0.4), 0.055, DARK))
  }
  w.push(rod(V(2.3, y0 + 0.23, -0.46), V(2.3, y0 + 0.23, 0.46), 0.045, HONEY))
  for (const x of [-0.8, 0.8]) w.push(rod(V(x, 0.64, -0.98), V(x, 0.64, 0.98), 0.06, DARK))
  for (const [x, z] of [[0.8, 0.9], [0.8, -0.9], [-0.8, -0.9]]) w.push(wh.clone().translate(x, 0.66, z))
  // the log it leans on
  w.push(part(new THREE.CylinderGeometry(0.24, 0.27, 0.72, 13), OAK, (m) => m.makeTranslation(-0.86, 0.36, 0.62)), part(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 13), PALE, (m) => m.makeTranslation(-0.86, 0.73, 0.62)))
  // what it was carrying
  for (let i = 0; i < 9; i++) w.push(ball(-1 + (i % 5) * 0.48, y0 + 0.62 + (i > 4 ? 0.2 : 0), (i % 2 ? 0.26 : -0.24), 0.24, 0.21, 0.23, ['#d9774f', '#e2a93e', '#b4553c', '#cf8d3c'][i % 4]))
  return { still: merge(w), loose: wh.clone().translate(0, 0.66, 0), hinge: V(-1.95, 0, 0.95) }
}

const HULL = 2.55
const beam = (t: number) => 0.98 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.72)
const sheer = (t: number) => 1.78 + 0.42 * t * t
const keel = (t: number) => 0.72 + 0.86 * Math.pow(Math.abs(t), 3.2)
const hullAt = (t: number, u: number) => {
  const a = (u * Math.PI) / 2, g = sheer(t), k = keel(t)
  return V(t * HULL, g - (g - k) * Math.pow(Math.cos(a), 0.75), beam(t) * Math.sin(a) + 0)
}

/** An old boat on trestles. Its sail still lifts in the draught. */
function boat(paint: string): Model {
  const w: THREE.BufferGeometry[] = [], S = 26
  for (const inner of [false, true])
    for (let k = 0; k < 10; k++) {
      const u0 = -1 + k * 0.2, u1 = u0 + 0.2, pos: number[] = [], shrink = inner ? 0.93 : 1
      const at = (t: number, u: number) => { const p = hullAt(t, u); return inner ? V(p.x * 0.97, p.y + 0.05 * Math.cos((u * Math.PI) / 2), p.z * shrink) : p }
      for (let i = 0; i < S; i++) {
        const t0 = -1 + (i / S) * 2, t1 = -1 + ((i + 1) / S) * 2
        const a = at(t0, u0), b = at(t1, u0), c = at(t1, u1), d = at(t0, u1)
        for (const p of inner ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.computeVertexNormals()
      const e = Math.min(k, 9 - k)
      w.push(part(g, inner ? '#8f5e38' : e === 0 ? paint : e % 2 ? '#a4693c' : '#b87a48'))
    }
  const edge = (s: number) => [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((t) => { const p = hullAt(t, s); return V(p.x, p.y + 0.02, p.z) })
  for (const s of [-1, 1]) w.push(limb(edge(s), 0.075, 0.075, HONEY, 26, 7))
  for (const s of [-1, 1]) w.push(rod(V(s * HULL, sheer(1) + 0.25, 0), V(s * (HULL - 0.12), 1.35, 0), 0.085, DARK))
  for (const x of [-0.95, 0.75]) w.push(part(new THREE.BoxGeometry(0.34, 0.07, 1.62), HONEY, (m) => m.makeTranslation(x, 1.62, 0)))
  // two trestles
  for (const x of [-1.15, 1.15]) {
    w.push(rod(V(x, 0.8, -0.95), V(x, 0.8, 0.95), 0.085, DARK))
    for (const z of [-0.85, 0.85]) w.push(rod(V(x, 0.84, z), V(x - 0.34, 0, z * 1.1), 0.07, DARK), rod(V(x, 0.84, z), V(x + 0.34, 0, z * 1.1), 0.07, DARK))
  }
  // a patch somebody started, and the oar
  const q = hullAt(0.42, 0.62)
  w.push(part(new THREE.BoxGeometry(0.72, 0.3, 0.06), PALE, (m) => m.makeRotationFromEuler(new THREE.Euler(0.75, -0.18, 0.1)).setPosition(q.x, q.y, q.z + 0.04)))
  w.push(rod(V(1.9, 0.05, 1.25), V(2.15, 2.5, 0.35), 0.045, HONEY), ball(1.89, 0.3, 1.18, 0.12, 0.36, 0.035, paint, -0.1))
  // the mast, and a sail that hangs from its yard
  w.push(limb([V(0.45, 1, 0), V(0.42, 2.6, 0), V(0.5, 4.1, 0)], 0.1, 0.065, DARK, 8, 8), rod(V(0.4, 3.75, 0), V(1.95, 3.3, 0), 0.045, DARK))
  const sail = new THREE.PlaneGeometry(1, 1, 8, 8), p = sail.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) + 0.5, b = 0.5 - p.getY(i), len = 1.35 - a * 0.35
    p.setXYZ(i, a * 1.5, -a * 0.44 - b * len * (0.88 + 0.12 * Math.cos(a * 9)), 0.26 * Math.sin(b * 2.6) * Math.sin(a * 3.1))
  }
  sail.computeVertexNormals()
  return { still: merge(w), loose: part(sail, '#f6e8c8'), hinge: V(0.44, 3.7, 0) }
}

/** Ivy over the side of the boat, with a few flowers in it. It grows where the boat stands. */
function ivy(m: THREE.Matrix4, r: () => number): Puff[] {
  const out: Puff[] = []
  for (const from of [-0.82, -0.45, -0.1, 0.72]) {
    const long = 3 + Math.floor(r() * 4)
    for (let i = 0; i < long; i++) {
      const p = hullAt(from + i * 0.045 * (r() < 0.5 ? 1 : 1.6), 1 - i * 0.13)
      p.z += 0.07
      if (i === 0) p.y += 0.06
      out.push({ c: p.applyMatrix4(m), r: 0.21 - i * 0.014, n: 15, size: 0.135, tint: i % 4 === 2 ? 0 : 1, squash: 0.9 })
    }
  }
  return out
}

/** A crooked post with a paper tag on a string. */
const post = (h: number, x: number) => merge([
  limb([V(x, 0, -0.62), V(x - 0.05, h * 0.55, -0.6), V(x + 0.12, h + 0.42, -0.5), V(x + 0.72, h + 0.62, -0.25)], 0.075, 0.045, DARK, 14, 7),
  rod(V(x + 0.72, h + 0.62, -0.25), V(x + 0.72, h + 0.02, -0.25), 0.012, PALE),
])
const TAG_W = 2.05, TAG_H = 1.74, PW = 820, PH = 696
/** What the project looks like, what it's called, and what it needs, big enough to read from across the aisle. */
function drawTag(job: Job) {
  const cv = document.createElement('canvas')
  cv.width = PW; cv.height = PH
  const g = cv.getContext('2d')!, font = 'ui-sans-serif, -apple-system, "Segoe UI", sans-serif', M = 34
  const { label, color } = PIECES[job.piece]
  const outline = () => { g.beginPath(); g.moveTo(66, 6); g.lineTo(PW - 66, 6); g.lineTo(PW - 6, 66); g.lineTo(PW - 6, PH - 6); g.lineTo(6, PH - 6); g.lineTo(6, 66); g.closePath() }
  const cut = (s: string, w: number) => { if (g.measureText(s).width <= w) return s; while (s && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s.trimEnd() + '…' }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const draw = (img?: HTMLImageElement) => {
    g.clearRect(0, 0, PW, PH)
    outline(); g.fillStyle = '#fffaf0'; g.fill()
    // the product itself, on the top half
    const top = 356
    g.save(); outline(); g.clip()
    g.fillStyle = color; g.fillRect(0, 0, PW, top)
    if (img) { const k = Math.max(PW / img.naturalWidth, top / img.naturalHeight), w = img.naturalWidth * k; g.drawImage(img, (PW - w) / 2, 0, w, img.naturalHeight * k); g.fillStyle = '#fffaf0'; g.fillRect(0, top, PW, PH) }
    else { g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `700 190px ${font}`; g.textAlign = 'center'; g.fillText(job.p.name[0].toUpperCase(), PW / 2, 244); g.textAlign = 'left' }
    g.restore()
    outline(); g.lineWidth = 10; g.strokeStyle = '#c79a5e'; g.stroke()
    // what kind of job it is
    g.font = `700 36px ${font}`
    const w = g.measureText(label).width + 44
    g.beginPath(); g.roundRect(M - 6, top - 32, w, 62, 31); g.fillStyle = color; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fffaf0'; g.stroke()
    g.fillStyle = '#fff'; g.fillText(label, M + 16, top + 12)
    // its name, as large as fits
    let size = 76
    do g.font = `800 ${size}px ${font}`; while (g.measureText(job.p.name).width > PW - M * 2 && (size -= 4) > 46)
    g.fillStyle = '#16222d'; g.fillText(cut(job.p.name, PW - M * 2), M, 472)
    g.fillStyle = '#33414d'; g.font = `500 48px ${font}`
    const lines: string[] = ['']
    for (const word of tidy(job.issue.title).split(/\s+/)) {
      const next = (lines[lines.length - 1] + ' ' + word).trim()
      if (g.measureText(next).width <= PW - M * 2 || !lines[lines.length - 1]) lines[lines.length - 1] = next
      else lines.push(word)
    }
    g.fillText(cut(lines[0], PW - M * 2), M, 554)
    if (lines[1]) g.fillText(cut(lines.length > 2 ? lines[1] + ' ' + lines[2] : lines[1], PW - M * 2), M, 616)
    // the string goes through here
    g.beginPath(); g.arc(PW / 2, 32, 13, 0, 7); g.fillStyle = '#7a4f2d'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fffaf0'; g.stroke()
    t.needsUpdate = true
  }
  draw()
  const src = picture(job.p, 'card')
  if (src) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => { if (img.naturalWidth >= 200) draw(img) }
    img.src = src
  }
  return t
}

/* ---------- where everything stands ---------- */
const PLACES: Record<Piece, { x: number; z: number; yaw: number }[]> = { bird: [], cart: [], boat: [] }
for (const x of [5, 11]) for (const s of [1, -1]) for (const z of [52.6, 49.4, 46.2]) PLACES.bird.push({ x: s * x, z, yaw: (-s * Math.PI) / 2 })
for (const x of [5.3, 11.3]) for (const s of [1, -1]) for (const z of [40.2, 34.6]) PLACES.cart.push({ x: s * x, z, yaw: (-s * Math.PI) / 2 })
for (const x of [3.7, -3.7, 10.6, -10.6]) PLACES.boat.push({ x, z: 25.4, yaw: 0 })
const SHAPE: Record<Piece, { w: number; h: number; look: number; stand: number; half: number; r: number; box: [number, number, number]; tag: [number, number] }> = {
  bird: { w: 3, h: 3.9, look: 2.12, stand: 2.3, half: 1.15, r: 0.72, box: [2.3, 2.2, 1], tag: [3.86, -0.95] },
  cart: { w: 4.9, h: 4.2, look: 1.95, stand: 3.1, half: 1.3, r: 1.25, box: [3.6, 1.9, 1.9], tag: [3.98, -1.05] },
  boat: { w: 6.1, h: 4.6, look: 2.2, stand: 3.9, half: 2.3, r: 1.25, box: [5.2, 2.6, 2], tag: [4.2, -2.05] },
}

export type Workshop = Room & { stock: (jobs: Job[]) => void }

export function buildWorkshop(): Workshop {
  const scene = new THREE.Scene(), r = rng(5), avatar = new Avatar(scene)
  const wood = woodMaterial(), both = woodMaterial(THREE.DoubleSide)
  scene.add(sky(), outside(rng(12)), new THREE.Mesh(shell(), boardMaterial()), new THREE.Mesh(timber(r), wood), shafts(), dust(r))
  scene.add(new THREE.Mesh(merge(LAMPS.map(([x, y, z]) => part(new THREE.SphereGeometry(0.24, 16, 12).scale(1, 1.4, 1), '#ffd98a', (m) => m.makeTranslation(x, y, z)))), new THREE.MeshBasicMaterial({ vertexColors: true })))
  const over = sign('To the garden', 2.6, 'left')
  over.position.set(-4.75, 2.9, FRONT - 0.15); over.rotation.y = Math.PI
  scene.add(over)
  // leaves finding their way in round the window, the door and the beams
  const green: Puff[] = [], creep = (c: THREE.Vector3, s = 1) => green.push({ c, r: 0.3 * s, n: 16, size: 0.18 * s, tint: r() < 0.16 ? 0 : 1, squash: 0.8 })
  for (let i = 0; i < 20; i++) { const a = 0.35 + (i / 20) * 2.5 + (i % 2) * 0.06; creep(V(Math.cos(a) * (WINDOW.r + 0.15), WINDOW.y + Math.sin(a) * (WINDOW.r + 0.15), BACK + 0.4), 1.15) }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) creep(V(s * (WINDOW.r - 0.2 + r() * 0.3), WINDOW.y + 1.2 - i * 0.5, BACK + 0.42), 1 - i * 0.1)
  for (let i = 0; i < 16; i++) { const a = 0.2 + (i / 16) * 2.7; creep(V(Math.cos(a) * (DOOR.r + 0.2), DOOR.y + Math.sin(a) * (DOOR.r + 0.2), FRONT - 0.4)) }
  for (const z of [28.4, 40.9, 47.2]) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) creep(V(s * (9.4 - i * 0.6), 8.35 - (i % 3) * 0.28, z), 1.1)
  scene.add(foliage(green, leafMaterial()))

  type Thing = { job: Job; group: THREE.Group; loose: THREE.Mesh; tag: THREE.Group; ivy?: THREE.Mesh; near: number; open: number; seed: number }
  let things: Thing[] = [], shade: THREE.Mesh | null = null
  const models = new Map<string, Model>(), posts = new Map<Piece, THREE.BufferGeometry>(), leaves = leafMaterial()
  const model = (k: Piece, n: number) => {
    const key = k + (n % PAINTS.length)
    if (!models.has(key)) models.set(key, { bird, cart, boat }[k](PAINTS[n % PAINTS.length]))
    return models.get(key)!
  }
  const paper = new THREE.PlaneGeometry(TAG_W, TAG_H).translate(0, -TAG_H / 2 + 0.08, 0), blank = new THREE.MeshBasicMaterial({ color: '#e9d8b8' })
  const behind = new THREE.PlaneGeometry(TAG_W * 0.86, TAG_H * 0.97).rotateY(Math.PI).translate(0, -TAG_H / 2 + 0.08, -0.01), hidden = new THREE.MeshBasicMaterial()

  const room: Workshop = {
    scene, avatar, start: { x: 0, z: FRONT - 5.6 }, leaving: (p) => p.z > FRONT + 0.9, spots: [], proxies: [], solids: [], tilt: 0.2,
    has: (i) => i < things.length,
    size: (i) => SHAPE[things[i].job.piece],
    ground: () => 0,
    hold(p, push) {
      room.spots.forEach((s, i) => {
        const { half, r: R } = SHAPE[things[i].job.piece], rx = s.normal.z, rz = -s.normal.x
        const t = THREE.MathUtils.clamp((p.x - s.pos.x) * rx + (p.z - s.pos.z) * rz, -half, half)
        push(s.pos.x + rx * t, s.pos.z + rz * t, R)
      })
      for (const s of [-1, 1]) push(s * 4.7, FRONT - 0.95, 0.9)
      p.x = THREE.MathUtils.clamp(p.x, -X + 1.2, X - 1.2)
      // the doorway is open: carry on through it and you're back in the garden
      const open = DOOR.r - 0.6, out = Math.abs(p.x) < open
      p.z = THREE.MathUtils.clamp(p.z, BACK + 0.9, out ? FRONT + 2 : Math.abs(p.x) > 6 ? FRONT - 2.4 : p.z > FRONT - 0.4 ? FRONT + 2 : FRONT - 0.8)
      if (p.z > FRONT - 0.7) p.x = THREE.MathUtils.clamp(p.x, -open, open)
    },
    reach(from, dir, max) {
      for (let d = 0.2; d < max; d += 0.2) {
        const x = from.x + dir.x * d, y = from.y + dir.y * d, z = from.z + dir.z * d
        if (Math.abs(x) > X - 0.7 || z < BACK + 0.6 || z > FRONT - 0.5 || y > roofAt(x) - 0.6) return d - 0.2
      }
      return max
    },
    tick(dt, time, near, focus, cam) {
      const f = focus === null ? null : room.spots[focus]
      things.forEach((t, i) => {
        const on = focus === i || (focus === null && near === i) ? 1 : 0, s = room.spots[i]
        t.near += (on - t.near) * (1 - Math.exp(-dt * 5))
        const k = t.near, w = time + t.seed
        // labels never pile up: the back row keeps its tags folded until you walk round to it,
        // and when you step up to one thing only its own tag shows
        const at = s.pos, me = U.uPlayer.value, back = t.job.piece !== 'boat' && Math.abs(at.x) > 8
        const want = focus !== null ? focus === i : !back || (me.x * Math.sign(at.x) > 6.4 && Math.abs(me.z - at.z) < 9)
        t.open += (Number(want) - t.open) * (1 - Math.exp(-dt * 9))
        t.tag.visible = t.open > 0.03
        t.tag.scale.setScalar(t.open * (1 + 0.07 * k))
        t.tag.rotation.z = Math.sin(w * 1.1) * 0.025 + Math.sin(w * 3.1) * 0.03 * k
        if (t.job.piece === 'bird') t.loose.rotation.set(-0.35 - k * (0.5 + 0.5 * Math.sin(w * 11)) * 0.9, 0, 0.5 * (1 - k * 0.7))
        else if (t.job.piece === 'cart') t.loose.rotation.set(-0.3, 0.75, Math.sin(w * 4) * 0.13 * k, 'YXZ')
        else t.loose.rotation.set(Math.sin(w * 0.9) * 0.05 + k * (0.16 + 0.12 * Math.sin(w * 2.2)), Math.sin(w * 0.7) * 0.07, 0)
        // up close, whatever stands between you and the piece steps aside
        let show = true
        if (f && i !== focus) {
          const dx = s.pos.x - f.pos.x, dz = s.pos.z - f.pos.z, front = dx * f.normal.x + dz * f.normal.z
          const far = (cam.position.x - f.pos.x) * f.normal.x + (cam.position.z - f.pos.z) * f.normal.z
          show = !(front > 1 && front < far + 2.5 && Math.abs(dx * f.normal.z - dz * f.normal.x) < 4)
        }
        t.group.visible = show
        if (t.ivy) t.ivy.visible = show
      })
    },
    stock(jobs) {
      for (const t of things) {
        scene.remove(t.group)
        if (t.ivy) { scene.remove(t.ivy); t.ivy.geometry.dispose() }
        t.tag.children.forEach((c) => { const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial; if (m.map) { m.map.dispose(); m.dispose() } })
      }
      if (shade) { scene.remove(shade); shade.geometry.dispose() }
      const used: Record<Piece, number> = { bird: 0, cart: 0, boat: 0 }, under: { x: number; z: number; w: number; d: number }[] = []
      room.spots = []; room.proxies = []; things = []
      for (const job of jobs) {
        const n = used[job.piece]++, at = PLACES[job.piece][n], S = SHAPE[job.piece]
        if (!at) continue
        const group = new THREE.Group(), { still, loose, hinge } = model(job.piece, n)
        group.position.set(at.x, 0, at.z)
        group.rotation.y = at.yaw
        const wing = new THREE.Mesh(loose, both)
        wing.position.copy(hinge)
        if (!posts.has(job.piece)) posts.set(job.piece, post(S.tag[0], S.tag[1]))
        const tag = new THREE.Group()
        tag.add(new THREE.Mesh(paper, new THREE.MeshBasicMaterial({ map: drawTag(job), transparent: true, toneMapped: false })), new THREE.Mesh(behind, blank))
        tag.position.set(S.tag[1] + 0.72, S.tag[0], -0.23)
        group.add(new THREE.Mesh(still, wood), wing, new THREE.Mesh(posts.get(job.piece)!, wood), tag)
        scene.add(group)
        group.updateMatrixWorld()
        const t: Thing = { job, group, loose: wing, tag, near: 0, open: 0, seed: n * 1.7 + at.x }
        if (job.piece === 'boat') scene.add((t.ivy = foliage(ivy(group.matrixWorld, rng(n + 3)), leaves)))
        things.push(t)
        const normal = V(Math.sin(at.yaw), 0, Math.cos(at.yaw))
        room.spots.push({ pos: V(at.x, S.look, at.z), normal, yaw: at.yaw, outer: true, stand: S.stand })
        const p = new THREE.Mesh(new THREE.BoxGeometry(...S.box), hidden)
        p.position.set(at.x, S.box[1] / 2, at.z)
        p.rotation.y = at.yaw
        p.updateMatrixWorld()
        room.proxies.push(p)
        const side = Math.abs(normal.x) > 0.5, long = S.half * 2 + 1.5, deep = S.r * 2 + 0.7
        under.push({ x: at.x, z: at.z, w: side ? deep : long, d: side ? long : deep })
      }
      if (under.length) scene.add((shade = shadows(under)))
    },
  }
  return room
}
