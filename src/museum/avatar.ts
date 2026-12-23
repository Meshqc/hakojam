import * as THREE from 'three'
import { GLSL, U, paintMaterial } from './shading'
import { merge, part } from './world'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const CREAM = '#fff4e2', PLUM = '#4a3a78', SKIN = '#ffd9bf', HAIR = '#a8615f', PINK = '#ff6f9c', GOLD = '#efbf5f', BOOT = '#6b4a5c'

const outlineMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: U,
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); float d=length(cameraPosition-w.xyz); w.xyz+=normalize(mat3(modelMatrix)*normal)*clamp(d*.0023,.006,.03); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${GLSL} varying vec3 vW; void main(){ gl_FragColor=vec4(haze(mix(vec3(.10,.05,.16),uShade*.35,.35),vW),1.);
    #include <colorspace_fragment> }`,
})

/** The wanderer: cream hood, plum cloak, a scarf with a mind of its own and a very big paintbrush. */
export class Avatar {
  root = new THREE.Group()
  private body = new THREE.Group()
  private head = new THREE.Group()
  private cloak = new THREE.Group()
  private legs: THREE.Group[] = []
  private arms: THREE.Group[] = []
  private eyes: THREE.Mesh
  private scarf: THREE.Mesh
  private rope: { p: THREE.Vector3; q: THREE.Vector3 }[] = []
  private phase = 0
  private blink = 2
  private squash = 0

  constructor(scene: THREE.Scene) {
    const mat = paintMaterial({ lift: 0.3 })
    const add = (to: THREE.Object3D, g: THREE.BufferGeometry, line = true) => {
      const m = new THREE.Mesh(g, mat)
      to.add(m)
      if (line) to.add(new THREE.Mesh(g, outlineMat))
      return m
    }
    this.root.add(this.body)

    // cloak: a soft bell with a wavy hem, plum fading to rose
    const prof = [[0.1, 0.8], [0.17, 0.785], [0.235, 0.7], [0.29, 0.55], [0.345, 0.38], [0.385, 0.255], [0.375, 0.235], [0.3, 0.27], [0.12, 0.4]]
    const bell = new THREE.LatheGeometry(prof.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 48)
    const bp = bell.attributes.position
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i), a = Math.atan2(bp.getX(i), bp.getZ(i)), k = Math.max(0, (0.6 - y) / 0.35)
      const f = 1 + 0.055 * k * Math.sin(a * 7)
      bp.setX(i, bp.getX(i) * f); bp.setZ(i, bp.getZ(i) * f * 0.94)
    }
    bell.computeVertexNormals()
    const cg = part(bell, PLUM)
    const cp = cg.attributes.position, cc = cg.attributes.color
    const a1 = new THREE.Color('#6d5bd0'), a2 = new THREE.Color('#b06be0'), gold = new THREE.Color(GOLD), t = new THREE.Color()
    for (let i = 0; i < cp.count; i++) {
      const k = THREE.MathUtils.clamp((0.75 - cp.getY(i)) / 0.5, 0, 1)
      t.copy(a1).lerp(a2, k * k)
      if (cp.getY(i) < 0.262) t.copy(gold)
      cc.setXYZ(i, t.r, t.g, t.b)
    }
    add(this.cloak, cg)
    this.cloak.position.y = 0
    this.body.add(this.cloak)

    // legs and boots
    for (const s of [-1, 1]) {
      const leg = new THREE.Group()
      leg.position.set(s * 0.105, 0.36, 0)
      add(leg, merge([
        part(new THREE.CapsuleGeometry(0.055, 0.16, 6, 12), '#f3e6da', (m) => m.makeTranslation(0, -0.12, 0)),
        part(new THREE.CapsuleGeometry(0.075, 0.07, 6, 14), BOOT, (m) => m.makeTranslation(0, -0.235, 0)),
        part(new THREE.SphereGeometry(0.088, 16, 12).scale(0.92, 0.7, 1.35), BOOT, (m) => m.makeTranslation(0, -0.3, 0.035)),
      ]))
      this.legs.push(leg)
      this.body.add(leg)
    }
    // little mittens
    for (const s of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(s * 0.2, 0.68, 0.02)
      add(arm, merge([
        part(new THREE.CapsuleGeometry(0.06, 0.15, 6, 12), '#7a63d8', (m) => m.makeRotationZ(s * 0.35).setPosition(s * 0.06, -0.12, 0)),
        part(new THREE.SphereGeometry(0.064, 14, 12), CREAM, (m) => m.makeTranslation(s * 0.105, -0.235, 0.01)),
      ]))
      this.arms.push(arm)
      this.body.add(arm)
    }

    // head: round face, soft fringe, hood with two leaf-shaped ears
    this.head.position.y = 0.98
    const ear = (s: number) =>
      part(new THREE.SphereGeometry(0.1, 18, 14).scale(0.62, 1.55, 0.42), CREAM, (m) => m.makeRotationZ(-s * 0.42).setPosition(s * 0.175, 0.3, -0.06))
    const hood = new THREE.SphereGeometry(0.335, 40, 28)
    const hp = hood.attributes.position
    for (let i = 0; i < hp.count; i++) {
      // open the front and draw the back into a soft point
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i)
      const open = THREE.MathUtils.smoothstep(z, 0.12, 0.3)
      hp.setZ(i, z - open * 0.2 - (z < 0 ? 0.05 * (1 - Math.abs(y) / 0.34) : 0))
      hp.setX(i, x * 1.03)
    }
    hood.computeVertexNormals()
    add(this.head, merge([part(hood, CREAM), ear(-1), ear(1)]))
    add(this.head, part(new THREE.SphereGeometry(0.272, 36, 26).scale(1, 0.93, 0.92), SKIN, (m) => m.makeTranslation(0, -0.015, 0.075)))
    const lock = (x: number, y: number, z: number, rz: number, sx: number, sy: number) =>
      part(new THREE.SphereGeometry(0.1, 16, 12).scale(sx, sy, 0.55), HAIR, (m) => m.makeRotationZ(rz).setPosition(x, y, z))
    add(this.head, merge([
      lock(-0.17, 0.125, 0.2, 0.95, 0.62, 1.15), lock(-0.075, 0.175, 0.245, 0.55, 0.66, 1.05), lock(0.035, 0.18, 0.25, -0.35, 0.72, 1.1), lock(0.15, 0.135, 0.21, -0.85, 0.66, 1.2),
      lock(-0.235, 0.0, 0.13, 0.12, 0.42, 1.5), lock(0.235, 0.0, 0.13, -0.12, 0.42, 1.5),
    ]), false)
    const eye = (s: number) => [
      part(new THREE.SphereGeometry(0.034, 16, 14).scale(0.82, 1.35, 0.4), '#33254f', (m) => m.makeTranslation(s * 0.098, -0.02, 0.322)),
      part(new THREE.SphereGeometry(0.0115, 10, 8).scale(1, 1, 0.5), '#ffffff', (m) => m.makeTranslation(s * 0.098 + 0.01, 0.0, 0.337)),
    ]
    this.eyes = add(this.head, merge([...eye(-1), ...eye(1)]), false)
    add(this.head, merge([-1, 1].map((s) => part(new THREE.SphereGeometry(0.036, 14, 10).scale(1.25, 0.7, 0.3), '#ffab9f', (m) => m.makeTranslation(s * 0.165, -0.085, 0.29)))), false)
    this.body.add(this.head)

    // scarf wrap + brush on the back
    add(this.body, part(new THREE.TorusGeometry(0.165, 0.068, 14, 32).rotateX(Math.PI / 2).scale(1, 0.95, 1), PINK, (m) => m.makeTranslation(0, 0.775, 0.01)))
    const brush = new THREE.Group()
    brush.position.set(0, 0.62, -0.31)
    brush.rotation.set(0.1, 0, 0.72)
    const tip = new THREE.LatheGeometry([[0, 0], [0.055, 0.0], [0.08, 0.09], [0.06, 0.19], [0.0, 0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 20)
    add(brush, merge([
      part(new THREE.CylinderGeometry(0.026, 0.017, 0.82, 12), '#c98f63', (m) => m.makeTranslation(0, -0.06, 0)),
      part(new THREE.CylinderGeometry(0.057, 0.036, 0.13, 16), GOLD, (m) => m.makeTranslation(0, 0.39, 0)),
      part(tip, '#58c7d8', (m) => m.makeTranslation(0, 0.45, 0)),
    ]))
    this.body.add(brush)

    // scarf tail: a ribbon following a little rope simulation
    const N = 13
    for (let i = 0; i < N; i++) this.rope.push({ p: V(), q: V() })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6), 3))
    const col = new Float32Array(N * 6), k1 = new THREE.Color(PINK), k2 = new THREE.Color('#ffc07a')
    for (let i = 0; i < N; i++) {
      t.copy(k1).lerp(k2, i / (N - 1))
      if (i === N - 2) t.set('#fff2dc')
      col.set([t.r, t.g, t.b, t.r, t.g, t.b], i * 6)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const idx: number[] = []
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    g.setIndex(idx)
    this.scarf = new THREE.Mesh(g, paintMaterial({ side: THREE.DoubleSide }))
    this.scarf.frustumCulled = false
    scene.add(this.root, this.scarf)
  }

  private anchor = V()
  private back = V()
  private tmp = V()
  private across = V()
  private side = V()

  /** Drop the scarf where the avatar is (after a teleport). */
  reset() {
    this.root.updateMatrixWorld()
    this.anchor.set(0.08, 0.79, -0.17).applyMatrix4(this.body.matrixWorld)
    this.rope.forEach((n, i) => { n.p.copy(this.anchor); n.p.y -= i * 0.05; n.q.copy(n.p) })
  }

  land(v: number) { this.squash = Math.min(0.22, v * 0.03) }

  update(dt: number, time: number, speed: number, air: number, turn: number) {
    const run = THREE.MathUtils.clamp(speed / 7.4, 0, 1), go = THREE.MathUtils.clamp(speed / 1.5, 0, 1)
    this.phase += dt * (5.2 + 7.6 * run) * go
    const s = Math.sin(this.phase), c = Math.cos(this.phase)
    const grounded = 1 - air
    const swing = go * (0.55 + 0.5 * run) * grounded
    this.legs[0].rotation.x = s * swing - air * 0.5
    this.legs[1].rotation.x = -s * swing + air * 0.35
    this.legs[0].position.y = 0.36 + Math.max(0, -c) * 0.07 * go * grounded
    this.legs[1].position.y = 0.36 + Math.max(0, c) * 0.07 * go * grounded
    this.arms[0].rotation.x = -s * swing * 0.8
    this.arms[1].rotation.x = s * swing * 0.8
    this.arms[0].rotation.z = -air * 1.1 - run * 0.16
    this.arms[1].rotation.z = air * 1.1 + run * 0.16
    this.squash += (0 - this.squash) * Math.min(1, dt * 9)
    const breathe = Math.sin(time * 2.1) * 0.012 * (1 - go)
    this.body.position.y = Math.abs(c) * 0.055 * go * grounded
    this.body.scale.set(1 + this.squash * 0.6, 1 + breathe - this.squash + air * 0.05, 1 + this.squash * 0.6)
    this.body.rotation.x += (go * (0.05 + 0.17 * run) - this.body.rotation.x) * Math.min(1, dt * 8)
    this.body.rotation.z += (THREE.MathUtils.clamp(-turn * 0.07, -0.2, 0.2) * go - this.body.rotation.z) * Math.min(1, dt * 7)
    this.cloak.rotation.x = run * 0.1 + Math.sin(this.phase * 2) * 0.03 * go
    this.cloak.rotation.z = s * 0.05 * go + Math.sin(time * 1.4) * 0.012
    this.head.rotation.z = -s * 0.035 * go + Math.sin(time * 0.8) * 0.03 * (1 - go)
    this.head.rotation.x = -run * 0.12
    this.head.rotation.y = Math.sin(time * 0.43) * 0.26 * (1 - go)
    this.blink -= dt
    if (this.blink < 0) this.blink = 2 + Math.random() * 3.5
    this.eyes.scale.y = this.blink < 0.12 ? 0.12 : 1

    this.root.updateMatrixWorld()
    this.updateScarf(Math.min(dt, 0.033), time)
  }

  private updateScarf(dt: number, time: number) {
    const L = 0.095, R = this.rope
    this.anchor.set(0.08, 0.79, -0.17).applyMatrix4(this.body.matrixWorld)
    this.back.set(0, 0, -1).transformDirection(this.root.matrixWorld)
    if (R[0].p.distanceTo(this.anchor) > 2) this.reset()
    for (let i = 1; i < R.length; i++) {
      const n = R[i], t = this.tmp.copy(n.p).sub(n.q).multiplyScalar(0.93)
      n.q.copy(n.p)
      const flap = Math.sin(time * 5.2 - i * 0.75) * 0.9 + Math.sin(time * 2.1 + i) * 0.5
      n.p.add(t)
      n.p.x += (2.1 + this.back.x * 1.6 + flap * 0.8) * dt * dt * 2.2
      n.p.y += (-3.2 + flap * 1.6) * dt * dt * 2
      n.p.z += (1.2 + this.back.z * 1.6 - flap * 0.5) * dt * dt * 2.2
    }
    R[0].p.copy(this.anchor)
    for (let it = 0; it < 6; it++)
      for (let i = 1; i < R.length; i++) {
        const a = R[i - 1].p, b = R[i].p, d = this.tmp.copy(b).sub(a), len = d.length() || 1e-4
        d.multiplyScalar((len - L) / len)
        if (i === 1) b.sub(d)
        else { d.multiplyScalar(0.5); a.add(d); b.sub(d) }
        // keep it off the cloak
        const ox = b.x - this.root.position.x, oz = b.z - this.root.position.z, r = Math.hypot(ox, oz), min = 0.36
        if (r < min && b.y > this.root.position.y && b.y < this.root.position.y + 0.8) { b.x += (ox / (r || 1)) * (min - r); b.z += (oz / (r || 1)) * (min - r) }
      }
    R[0].p.copy(this.anchor)
    const g = this.scarf.geometry, p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < R.length; i++) {
      const a = R[i].p, w = 0.062 + 0.05 * (i / (R.length - 1))
      // the flat of the cloth lies across its own direction, with a slow twist
      const along = this.tmp.copy(R[Math.min(i + 1, R.length - 1)].p).sub(R[Math.max(i - 1, 0)].p).normalize()
      const across = this.across.set(-this.back.z, 0, this.back.x)
      across.addScaledVector(along, -across.dot(along)).normalize()
      this.side.crossVectors(along, across)
      const tw = Math.sin(time * 1.9 - i * 0.45) * 0.45
      across.multiplyScalar(Math.cos(tw) * w).addScaledVector(this.side, Math.sin(tw) * w)
      p.setXYZ(i * 2, a.x - across.x, a.y - across.y, a.z - across.z)
      p.setXYZ(i * 2 + 1, a.x + across.x, a.y + across.y, a.z + across.z)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
}
