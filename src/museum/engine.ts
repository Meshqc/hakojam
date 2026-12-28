import * as THREE from 'three'
import type { Job } from '../catalog'
import type { Project } from '../types'
import { Avatar } from './avatar'
import { atDoor, holdOff } from './cottage'
import { FRAME } from './frame'
import { MOODS, type MoodName } from './moods'
import { buildPaintings } from './paintings'
import type { Room } from './room'
import { COTTAGE, GATE_Z, SUN, U, applyMood, islandR, terrainH } from './shading'
import { PAINT_H, PAINT_W, type Spot, buildSpots, buildWorld } from './world'
import { type Workshop, buildWorkshop } from './workshop'

export type Insets = { left: number; right: number; top: number; bottom: number }
type Hooks = {
  /** the painting you're standing by, or null */
  onNear: (i: number | null) => void
  /** clicked / pressed E on a painting */
  onPick: (i: number) => void
  /** walked through the door to the other place */
  onDoor: () => void
  /** first time the visitor moves */
  onMoved: () => void
  /** where the painting's picture sits on screen while inspecting (null while the camera travels) */
  onRect: (r: { x: number; y: number; w: number; h: number } | null) => void
}

const WALK = 4.3, RUN = 7.6, HEAD = 1.15
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export class MuseumEngine {
  private renderer: THREE.WebGLRenderer
  private cam = new THREE.PerspectiveCamera(50, 1, 0.1, 1200)
  private world: ReturnType<typeof buildWorld>
  private art: ReturnType<typeof buildPaintings>
  private garden: Room
  private shop: Workshop | null = null // built the first time somebody walks in
  private room: Room

  private pos = new THREE.Vector3(0, 0, GATE_Z + 1)
  private vel = new THREE.Vector3()
  private heading = Math.PI
  private yaw = 0
  private pitch = 0.2
  private dist = 6.2
  private distNow = 6.2
  private lookIdle = 9
  private grounded = true

  private keys = new Set<string>()
  private stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0 }
  private drag = { id: -1, x: 0, y: 0, moved: 0 }
  private near: number | null = null
  private door = false // on the threshold
  private through = false // just came through a door, and hasn't let go of "back" yet
  private moved = false

  private focus: number | null = null
  private insets: Insets = { left: 0, right: 0, top: 0, bottom: 0 }
  private trip = { t: 1, dur: 1, p: new THREE.Vector3(), q: new THREE.Quaternion(), arc: 0 }
  private rectSent = false

  private mood: MoodName = 'golden'
  private moodT = 0
  private raf = 0
  private last = 0
  private time = 0
  private dpr: number
  private perf = { n: 0, sum: 0, wait: 5, before: 0, undo: null as (() => void) | null, done: false }
  private off = new AbortController()
  private ray = new THREE.Raycaster()
  paused = false

  constructor(private host: HTMLElement, private stickEl: HTMLElement, private hooks: Hooks, mood: MoodName) {
    const t0 = performance.now()
    const coarse = matchMedia('(pointer: coarse)').matches
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.dpr = Math.min(devicePixelRatio, 1.5) // edges are smoothed too, so more pixels only cost time
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.domElement.className = 'mz-canvas'
    this.renderer.domElement.tabIndex = 0
    this.renderer.domElement.setAttribute('aria-label', 'Museum garden. Use W A S D or arrow keys to walk, E to view a painting.')
    host.prepend(this.renderer.domElement)

    applyMood(MOODS[mood], 1)
    U.uLush.value = 1
    this.mood = mood
    const scene = new THREE.Scene(), spots = buildSpots()
    this.world = buildWorld(scene, spots, coarse ? 0.42 : 1)
    this.art = buildPaintings(scene, spots)
    this.garden = this.room = this.layGarden(scene, spots)

    this.pos.y = terrainH(this.pos.x, this.pos.z)
    this.place()
    this.avatar.reset()
    this.resize()
    this.bind()

    // arrive from above the clouds
    if (!calm()) {
      this.cam.position.set(34, 30, 92)
      this.cam.lookAt(0, 5, 0)
      this.startTrip(4.4, 0)
    }
    this.raf = requestAnimationFrame(this.loop)
    if (import.meta.env.DEV) console.info(`museum built in ${Math.round(performance.now() - t0)}ms`)
  }

  private get spots() { return this.room.spots }
  private get avatar() { return this.room.avatar }
  private get scene() { return this.room.scene }

  /** The garden round the cherry tree, where the paintings hang. */
  private layGarden(scene: THREE.Scene, spots: Spot[]): Room {
    const box = new THREE.BoxGeometry(PAINT_W + 2 * FRAME, PAINT_H + 2 * FRAME, 0.3), { paintings } = this.art
    const proxies = spots.map((s) => {
      const m = new THREE.Mesh(box)
      m.position.copy(s.pos); m.rotation.y = s.yaw; m.updateMatrixWorld()
      return m
    })
    this.world.solids.forEach((s) => s.updateMatrixWorld())
    return {
      scene, spots, proxies, solids: this.world.solids, avatar: new Avatar(scene), start: { x: 0, z: GATE_Z + 1 }, tilt: 0,
      arrive: { x: COTTAGE.x + Math.sin(COTTAGE.yaw) * 8.2, z: COTTAGE.z + Math.cos(COTTAGE.yaw) * 8.2, yaw: COTTAGE.yaw + Math.PI },
      leaving: atDoor,
      has: (i) => !!paintings[i].project,
      size: () => ({ w: PAINT_W, h: PAINT_H }),
      ground: terrainH,
      hold: (pos, push) => {
        for (const o of this.world.circles) push(o.x, o.z, o.r + 0.32)
        spots.forEach((q, i) => {
          if (!paintings[i].project) return
          if (!q.outer) push(q.pos.x, q.pos.z, 2.0)
          const rx = q.normal.z, rz = -q.normal.x, half = PAINT_W / 2 + FRAME
          const t = THREE.MathUtils.clamp((pos.x - q.pos.x) * rx + (pos.z - q.pos.z) * rz, -half, half)
          push(q.pos.x + rx * t, q.pos.z + rz * t, 0.5)
        })
        holdOff(pos)
        const r = Math.hypot(pos.x, pos.z), max = islandR(Math.atan2(pos.x, pos.z)) - 2.6
        if (r > max) { pos.x *= max / r; pos.z *= max / r }
      },
      tick: (dt, time, near, focus, cam) => {
        paintings.forEach((p, i) => {
          if (!p.project) return
          const u = p.picture.material.uniforms, on = focus === i || (focus === null && near === i) ? 1 : 0, free = focus === i ? 0 : 1
          p.near += (on - p.near) * (1 - Math.exp(-dt * 5))
          u.uNear.value = p.near
          if (u.uShow.value > 0 && u.uShow.value < 1) u.uShow.value = Math.min(1, u.uShow.value + dt * 0.62)
          p.group.position.y = p.spot.pos.y + Math.sin(time * 0.8 + i * 1.7) * 0.055 * free
          p.group.position.x = p.spot.pos.x + p.spot.normal.x * p.near * 0.1 * free
          p.group.position.z = p.spot.pos.z + p.spot.normal.z * p.near * 0.1 * free
        })
        this.world.clouds.rotation.y = time * 0.0022
        this.world.grass.update(cam.position)
      },
    }
  }

  /* ---------- public ---------- */
  setMood(m: MoodName) { this.mood = m; this.moodT = 2.5 }
  hang(p: Project[]) { this.art.hang(p) }
  /** Put these requests out in the workshop. */
  stock(jobs: Job[]) {
    this.shop ??= buildWorkshop()
    this.shop.stock(jobs)
  }
  /** Walk into the garden or the workshop, by its front door. */
  enter(where: 'garden' | 'shop') {
    const next = where === 'shop' ? (this.shop ??= buildWorkshop()) : this.garden
    const walked = this.door, at = (walked && next.arrive) || { ...next.start, yaw: 0 }
    this.door = false
    if (next === this.room) return
    this.room = next
    this.focus = this.near = null
    this.hooks.onNear(null)
    this.hooks.onRect(null)
    this.through = true
    this.vel.set(0, 0, 0)
    this.grounded = true
    this.pos.set(at.x, next.ground(at.x, at.z), at.z)
    this.heading = at.yaw + Math.PI
    this.yaw = at.yaw
    this.pitch = 0.2
    this.dist = where === 'shop' ? 4.6 : 6.2
    this.distNow = 1.6
    this.trip.t = 1
    this.place()
    this.avatar.reset()
    this.perf = { n: 0, sum: 0, wait: 2, before: 0, undo: null, done: false }
    this.renderer.domElement.setAttribute('aria-label', where === 'shop'
      ? 'Woodworker’s shop. Use W A S D or arrow keys to walk, E to see what needs mending.'
      : 'Museum garden. Use W A S D or arrow keys to walk, E to view a painting.')
  }
  setInsets(i: Insets) {
    this.insets = i
    this.rectSent = false
  }
  /** Step up to painting i (or step back with null). */
  inspect(i: number | null) {
    if (i === this.focus) return
    const from = this.focus
    this.hooks.onRect(null)
    this.rectSent = false
    if (i === null) {
      const s = this.spots[from!]
      this.pos.set(s.pos.x + s.normal.x * (s.stand + 0.7), 0, s.pos.z + s.normal.z * (s.stand + 0.7))
      this.pos.y = this.room.ground(this.pos.x, this.pos.z)
      this.heading = s.yaw + Math.PI
      this.yaw = s.yaw
      this.pitch = 0.16
      this.vel.set(0, 0, 0)
      this.focus = null
      this.startTrip(0.9, 0)
      this.renderer.domElement.focus({ preventScroll: true })
    } else {
      this.focus = i
      const d = this.cam.position.distanceTo(this.spots[i].pos)
      this.startTrip(THREE.MathUtils.clamp(0.75 + d * 0.035, 0.9, 2.1), d > 14 ? Math.min(5, d * 0.12) : 0)
    }
    this.keys.clear()
  }
  get canvas() { return this.renderer.domElement }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.off.abort()
    this.art.stop()
    for (const r of [this.garden, this.shop]) r?.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mt of mats) {
        const map = (mt as THREE.MeshBasicMaterial).map
        map?.dispose()
        const own = (mt as THREE.ShaderMaterial).uniforms
        for (const k of ['uPic', 'uSheet', 'uCard']) (own?.[k]?.value as THREE.Texture | undefined)?.dispose()
        mt.dispose()
      }
    })
    U.uMap.value?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  /* ---------- input ---------- */
  private bind() {
    const el = this.renderer.domElement, signal = this.off.signal
    const busy = (e: KeyboardEvent) => this.paused || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName ?? '')
    addEventListener('keydown', (e) => {
      if (busy(e) || this.focus !== null) return
      // let buttons keep their own Enter / Space
      if ((e.code === 'Space' || e.code === 'Enter') && (e.target as HTMLElement).tagName === 'BUTTON') return
      if (/^(Arrow|Key[WASD]$|Space)/.test(e.code)) e.preventDefault()
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat && this.near !== null) return this.hooks.onPick(this.near)
      if (e.code === 'Space' && this.grounded && !e.repeat) { this.vel.y = 5.4; this.grounded = false }
      this.keys.add(e.code)
    }, { signal })
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.through = false
    }, { signal })
    addEventListener('blur', () => this.keys.clear(), { signal })

    el.addEventListener('pointerdown', (e) => {
      if (this.focus !== null) return
      el.focus({ preventScroll: true })
      el.setPointerCapture(e.pointerId)
      const r = el.getBoundingClientRect()
      if (e.pointerType === 'touch' && e.clientX - r.left < r.width * 0.45 && e.clientY - r.top > r.height * 0.35 && this.stick.id < 0) {
        this.stick = { x: 0, y: 0, id: e.pointerId, ox: e.clientX, oy: e.clientY }
        this.stickEl.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;opacity:1`
      } else if (this.drag.id < 0) this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
    }, { signal })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick.id) {
        const dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 46)
        this.stick.x = (dx / l) * k; this.stick.y = (dy / l) * k
        this.stickEl.style.setProperty('--kx', `${this.stick.x * 34}px`)
        this.stickEl.style.setProperty('--ky', `${this.stick.y * 34}px`)
      } else if (e.pointerId === this.drag.id) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y
        this.drag.x = e.clientX; this.drag.y = e.clientY
        this.drag.moved += Math.abs(dx) + Math.abs(dy)
        if (this.drag.moved > 5 && this.focus === null) {
          this.yaw -= dx * 0.0052
          this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0038, -0.22, 1.05)
          this.lookIdle = 0
        }
      } else if (e.pointerType === 'mouse' && this.focus === null) el.style.cursor = this.hit(e) !== null ? 'pointer' : 'grab'
    }, { signal })
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.stick.id) {
        // a quick tap on the walking side still picks paintings
        const tap = Math.hypot(this.stick.x, this.stick.y) < 0.12
        this.stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0 }
        this.stickEl.style.cssText = 'opacity:0'
        if (tap && e.type === 'pointerup') this.pick(e)
      } else if (e.pointerId === this.drag.id) {
        this.drag.id = -1
        if (this.drag.moved <= 5 && e.type === 'pointerup') this.pick(e)
      }
    }
    el.addEventListener('pointerup', up, { signal })
    el.addEventListener('pointercancel', up, { signal })
    el.addEventListener('wheel', (e) => {
      e.preventDefault()
      if (this.focus === null) this.dist = THREE.MathUtils.clamp(this.dist * Math.exp(e.deltaY * 0.0012), 3, 14)
    }, { signal, passive: false })
    const ro = new ResizeObserver(() => this.resize())
    ro.observe(this.host)
    signal.addEventListener('abort', () => ro.disconnect())
  }
  private pick(e: PointerEvent) {
    if (this.focus !== null) return
    const i = this.hit(e)
    if (i !== null) this.hooks.onPick(i)
  }
  private ndc = new THREE.Vector2()
  private hit(e: PointerEvent): number | null {
    const r = this.renderer.domElement.getBoundingClientRect()
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.ray.setFromCamera(this.ndc, this.cam)
    this.ray.far = 46
    const h = this.ray.intersectObjects(this.room.proxies)[0]
    if (!h) return null
    const i = this.room.proxies.indexOf(h.object as THREE.Mesh)
    const facing = this.spots[i].normal.dot(this.ray.ray.direction) < 0
    return facing && this.room.has(i) ? i : null
  }
  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.cam.aspect = w / h
    this.cam.fov = w < h ? 62 : 50
    this.cam.updateProjectionMatrix()
    this.rectSent = false
    if (this.time) this.renderer.render(this.scene, this.cam) // resizing wipes the canvas; don't show a blank frame
  }

  /* ---------- simulation ---------- */
  private place() {
    this.avatar.root.position.copy(this.pos)
    this.avatar.root.rotation.y = this.heading
  }
  private startTrip(dur: number, arc: number) {
    this.trip.p.copy(this.cam.position)
    this.trip.q.copy(this.cam.quaternion)
    this.trip.dur = calm() ? 0.001 : dur
    this.trip.arc = arc
    this.trip.t = 0
  }

  private walk(dt: number) {
    const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0)
    let ix = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x
    let iz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick.y
    // you arrive with your back to the door, so "back", still held from walking out, would take you straight through it again
    if (iz <= 0.08) this.through = false
    else if (this.through) iz = 0
    const mag = Math.min(1, Math.hypot(ix, iz))
    if (mag > 0.08) {
      const l = Math.hypot(ix, iz); ix /= l; iz /= l
      if (!this.moved) { this.moved = true; this.hooks.onMoved() }
      if (this.trip.t < 1 && this.trip.dur > 2.5) this.trip.t = Math.max(this.trip.t, 0.72) // skip the fly-in
    }
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.93
    const sp = mag > 0.08 ? mag * (run ? RUN : WALK) : 0
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw)
    const tx = (ix * c + iz * s) * sp, tz = (-ix * s + iz * c) * sp
    const a = 1 - Math.exp(-dt * (this.grounded ? 10 : 3))
    this.vel.x += (tx - this.vel.x) * a
    this.vel.z += (tz - this.vel.z) * a
    this.vel.y -= 15 * dt
    this.pos.addScaledVector(this.vel, dt)

    // stone, trunks, benches, and the edge of the island or the walls of the shop
    this.room.hold(this.pos, (x, z, r) => {
      const dx = this.pos.x - x, dz = this.pos.z - z, d = Math.hypot(dx, dz)
      if (d < r && d > 1e-4) { this.pos.x = x + (dx / d) * r; this.pos.z = z + (dz / d) * r }
    })

    const h = this.room.ground(this.pos.x, this.pos.z)
    if (this.pos.y <= h || (this.grounded && this.pos.y < h + 0.25)) {
      if (!this.grounded) this.avatar.land(-this.vel.y)
      this.pos.y = h; this.vel.y = 0; this.grounded = true
    }

    const speed = Math.hypot(this.vel.x, this.vel.z)
    let turn = 0
    if (speed > 0.35) {
      turn = wrap(Math.atan2(this.vel.x, this.vel.z) - this.heading)
      this.heading += turn * (1 - Math.exp(-dt * 11))
      // the camera drifts round behind you unless you're steering it
      this.lookIdle += dt
      if (this.lookIdle > 0.9 && this.drag.id < 0) {
        const want = wrap(this.heading + Math.PI - this.yaw)
        this.yaw += Math.sin(want) * dt * 0.75 * Math.min(1, speed / WALK)
        this.pitch += (0.2 - this.pitch) * dt * 0.35
      }
    }
    this.place()
    this.avatar.update(dt, this.time, speed, this.grounded ? 0 : 1, turn)

    const door = this.room.leaving(this.pos)
    if (door && !this.door) this.hooks.onDoor()
    this.door = door

    // which painting are we admiring?
    let best: number | null = null, bd = 3.8
    this.spots.forEach((q, i) => {
      if (!this.room.has(i)) return
      const dx = this.pos.x - q.pos.x - q.normal.x * q.stand, dz = this.pos.z - q.pos.z - q.normal.z * q.stand
      const front = (this.pos.x - q.pos.x) * q.normal.x + (this.pos.z - q.pos.z) * q.normal.z
      // prefer the one you're facing
      const l = Math.hypot(this.pos.x - q.pos.x, this.pos.z - q.pos.z) || 1
      const facing = ((q.pos.x - this.pos.x) * Math.sin(this.heading) + (q.pos.z - this.pos.z) * Math.cos(this.heading)) / l
      const d = Math.hypot(dx, dz) - facing * 1.8
      if (front > 0 && d < bd) { bd = d; best = i }
    })
    if (best !== this.near) { this.near = best; this.hooks.onNear(best) }
  }

  /** While you look at a painting, the wanderer strolls over and looks too. */
  private admire(dt: number) {
    const s = this.spots[this.focus!], rx = s.normal.z, rz = -s.normal.x, off = 0.9, gap = s.stand - 0.7
    const tx = s.pos.x - rx * off + s.normal.x * gap, tz = s.pos.z - rz * off + s.normal.z * gap
    let dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz)
    if (d > 7) { const k = 5 / d; this.pos.x = tx - dx * k; this.pos.z = tz - dz * k; dx *= k; dz *= k; d = 5; this.place(); this.avatar.reset() }
    const sp = d > 0.08 ? Math.min(5.5, d * 4) : 0
    if (sp) { this.pos.x += (dx / d) * sp * dt; this.pos.z += (dz / d) * sp * dt }
    const want = d > 0.4 ? Math.atan2(dx, dz) : Math.atan2(rx * 0.7 - s.normal.x, rz * 0.7 - s.normal.z)
    this.heading += wrap(want - this.heading) * (1 - Math.exp(-dt * 7))
    this.pos.y = this.room.ground(this.pos.x, this.pos.z)
    this.vel.set(0, 0, 0)
    this.grounded = true
    this.place()
    this.avatar.update(dt, this.time, d > 0.15 ? sp : 0, 0, 0)
  }

  private want = { p: new THREE.Vector3(), q: new THREE.Quaternion() }
  private m4 = new THREE.Matrix4()
  private v1 = new THREE.Vector3()
  private v2 = new THREE.Vector3()

  private followPose(dt: number) {
    const head = this.v1.set(this.pos.x, this.pos.y + HEAD, this.pos.z)
    const cp = Math.cos(this.pitch)
    const dir = this.v2.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp)
    this.ray.set(head, dir)
    this.ray.far = this.dist
    const h = this.ray.intersectObjects([...this.room.proxies.filter((_, i) => this.room.has(i)), ...this.room.solids])[0]
    let max = h ? Math.max(1.6, h.distance - 0.35) : this.dist
    if (this.room.reach) max = Math.min(max, this.room.reach(head, dir, max))
    this.distNow += (max - this.distNow) * (1 - Math.exp(-dt * (max < this.distNow ? 16 : 3.5)))
    const p = this.want.p.copy(head).addScaledVector(dir, this.distNow)
    p.y = Math.max(p.y, this.room.ground(p.x, p.z) + 0.3)
    head.y += 0.45
    this.want.q.setFromRotationMatrix(this.m4.lookAt(p, head, THREE.Object3D.DEFAULT_UP))
  }
  /** Square-on view that puts the picture exactly inside the free area of the screen. */
  private inspectPose() {
    const s = this.spots[this.focus!], W = this.host.clientWidth, H = this.host.clientHeight, i = this.insets
    const fw = Math.max(80, W - i.left - i.right), fh = Math.max(60, H - i.top - i.bottom)
    const { w, h } = this.room.size(this.focus!), a = this.room.tilt
    const px = Math.min(fw, fh * (w / h)) // its width in pixels
    const m = w / px // metres per pixel at the picture
    const d = (m * H) / (2 * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)))
    const cx = i.left + fw / 2 - W / 2, cy = i.top + fh / 2 - H / 2
    const rx = s.normal.z, rz = -s.normal.x, back = Math.cos(a) * d + Math.sin(a) * cy * -m, up = Math.sin(a) * d + Math.cos(a) * cy * m
    this.want.p.set(s.pos.x + s.normal.x * back - rx * cx * m, s.pos.y + up, s.pos.z + s.normal.z * back - rz * cx * m)
    this.v1.copy(this.want.p).addScaledVector(s.normal, -Math.cos(a))
    this.v1.y -= Math.sin(a)
    this.want.q.setFromRotationMatrix(this.m4.lookAt(this.want.p, this.v1, THREE.Object3D.DEFAULT_UP))
    return { x: W / 2 + cx - px / 2, y: H / 2 + cy - (px * h) / w / 2, w: px, h: (px * h) / w }
  }

  step(dt: number) {
    this.time += dt
    U.uTime.value = this.time
    if (this.moodT > 0) { this.moodT -= dt; applyMood(MOODS[this.mood], this.moodT <= 0 ? 1 : 1 - Math.exp(-dt * 2.6)) }

    if (this.focus === null) this.walk(dt)
    else this.admire(dt)

    this.room.tick(dt, this.time, this.near, this.focus, this.cam)

    const rect = this.focus === null ? (this.followPose(dt), null) : this.inspectPose()
    const t = this.trip
    if (t.t < 1) {
      t.t = Math.min(1, t.t + dt / t.dur)
      const k = ease(t.t)
      this.cam.position.lerpVectors(t.p, this.want.p, k)
      this.cam.position.y += Math.sin(Math.PI * k) * t.arc
      this.cam.quaternion.slerpQuaternions(t.q, this.want.q, k)
    } else {
      this.cam.position.copy(this.want.p)
      this.cam.quaternion.copy(this.want.q)
      if (rect && !this.rectSent) { this.rectSent = true; this.hooks.onRect(rect) }
    }

    const h = this.pos.y - this.room.ground(this.pos.x, this.pos.z)
    U.uPlayer.value.set(this.pos.x, h, this.pos.z)
    const f = this.v1.set(0, 0, -1).applyQuaternion(this.cam.quaternion)
    const fl = Math.hypot(f.x, f.z) || 1
    ;(U.uFocus.value as THREE.Vector2).set(this.cam.position.x + (f.x / fl) * 25, this.cam.position.z + (f.z / fl) * 25)
    this.renderer.render(this.scene, this.cam)
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop)
    // standing at a painting, only the breeze moves: half the frames are plenty
    const still = this.focus !== null && this.trip.t >= 1 && this.moodT <= 0
    if (still && now - this.last < 28) return
    const raw = this.last ? (now - this.last) / 1000 : 0.016
    this.last = now
    if (document.hidden || this.paused) return
    this.step(Math.min(raw, 0.05))
    // keep it smooth: shed pixels, then grass, on slower machines
    const p = this.perf
    if (p.done || still) return
    if (p.wait > 0) { p.wait -= raw; return }
    p.sum += raw
    if (++p.n < 45) return
    const avg = p.sum / p.n
    p.n = p.sum = 0
    // if the last cut didn't help, the limit is elsewhere (a capped display, a busy tab): give it back
    if (p.undo && avg > p.before * 0.93) { p.undo(); p.done = true; return }
    p.undo = null
    if (avg < 0.024) return
    const dpr = this.dpr, lush = U.uLush.value
    const setDpr = (v: number) => { this.dpr = v; this.renderer.setPixelRatio(v); this.resize() }
    if (dpr > 1) { setDpr(Math.max(1, dpr - 0.375)); p.undo = () => setDpr(dpr) }
    else if (lush > 0.3 && this.room === this.garden) { U.uLush.value = lush * 0.65; p.undo = () => { U.uLush.value = lush } }
    else p.done = true
    p.before = avg
    p.wait = 0.6
  }

  /** test hook (dev only): jump somewhere and look a certain way */
  debug(x: number, z: number, yaw: number, pitch = 0.2, dist = 6.2) {
    this.pos.set(x, this.room.ground(x, z), z)
    this.yaw = yaw; this.pitch = pitch; this.dist = this.distNow = dist; this.heading = yaw + Math.PI
    this.trip.t = 1
    this.place(); this.avatar.reset()
    return { sun: SUN.toArray(), dpr: this.dpr, lush: U.uLush.value, info: { ...this.renderer.info.render } }
  }
}
