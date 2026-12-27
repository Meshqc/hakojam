import type * as THREE from 'three'
import type { Avatar } from './avatar'
import type { Spot } from './world'

/** Somewhere the visitor can walk about: the garden, or the woodworker's shop. The engine does the walking; a room says what is where. */
export type Room = {
  scene: THREE.Scene
  avatar: Avatar
  /** where you come in, facing the far end */
  start: { x: number; z: number }
  /** where you come out when you walk here from the other place, and which way the camera looks from */
  arrive?: { x: number; z: number; yaw: number }
  /** are you walking through the door to the other place? */
  leaving: (p: THREE.Vector3) => boolean
  spots: Spot[]
  /** invisible boxes round each thing, for clicking and for keeping the camera out */
  proxies: THREE.Mesh[]
  /** other things the camera shouldn't pass through */
  solids: THREE.Object3D[]
  /** is there something to see at spot i? */
  has: (i: number) => boolean
  /** how much must fit in view when you step up to it */
  size: (i: number) => { w: number; h: number }
  /** how far the camera looks down when you step up, in radians */
  tilt: number
  ground: (x: number, z: number) => number
  /** keep the visitor out of solid things and inside the room */
  hold: (p: THREE.Vector3, push: (x: number, z: number, r: number) => void) => void
  /** how far the camera may back off from here */
  reach?: (from: THREE.Vector3, dir: THREE.Vector3, max: number) => number
  tick: (dt: number, time: number, near: number | null, focus: number | null, cam: THREE.Camera) => void
}
