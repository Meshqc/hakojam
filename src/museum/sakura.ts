import * as THREE from 'three'
import { GLSL, U, pathD, terrainH } from './shading'
import { type Puff, limb } from './world'

/**
 * The great cherry tree. Like an old Somei Yoshino it forks low, throws long limbs out almost level,
 * and carries its blossom in flat clouds along them, so the crown is far wider than it is tall
 * and dark branches show through the gaps.
 */
export function sakura(r: () => number) {
  const y0 = terrainH(0, 0), wood: THREE.BufferGeometry[] = [], clouds: Puff[] = []
  const V = (a: number, d: number, y: number) => new THREE.Vector3(Math.sin(a) * d, y0 + y, Math.cos(a) * d)
  const BARK = '#7b5a62', YOUNG = '#8a6470'
  const cloud = (c: THREE.Vector3, size: number) =>
    clouds.push({ c, r: size, n: Math.round(size * size * 27), size: 0.5, tint: 3, squash: 0.52 })

  // a short, leaning trunk on spreading roots
  wood.push(limb([new THREE.Vector3(0, y0 - 0.7, 0), new THREE.Vector3(0.3, y0 + 1.3, 0.1), new THREE.Vector3(-0.2, y0 + 3.1, -0.15), new THREE.Vector3(0.15, y0 + 5, 0.1)], 1.85, 0.95, BARK, 18, 16))
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + r() * 0.35, d = 3.2 + r() * 1.3
    const end = V(a + 0.25, d, 0); end.y = terrainH(end.x, end.z) - 0.35
    wood.push(limb([V(a, 0.5, 1.5), V(a, 1.75, 0.45), end], 0.75, 0.12, BARK, 9, 8))
  }

  /** A bough, its side branches, and the blossom they carry. */
  const bough = (a: number, from: number, reach: number, top: number, thick: number, sides: number) => {
    const bend = (r() - 0.5) * 0.5
    const path = [V(a, 0.25, from), V(a + bend * 0.3, reach * 0.3, from + (top - from) * 0.6), V(a + bend, reach * 0.66, top), V(a + bend * 0.7, reach, top - 0.5 + r() * 0.5)]
    wood.push(limb(path, thick, 0.09, BARK, 16, 9))
    const curve = new THREE.CatmullRomCurve3(path), at = new THREE.Vector3(), dir = new THREE.Vector3()
    for (const t of [0.68, 0.86, 1]) cloud(curve.getPointAt(t).add(new THREE.Vector3(0, 0.55, 0)), 1.75 + r() * 0.5)
    for (let i = 0; i < sides; i++) {
      const t = 0.36 + (i / sides) * 0.52, turn = (i % 2 ? 1 : -1) * (0.65 + r() * 0.5), len = (3.1 + r() * 1.7) * (1.15 - t * 0.4)
      curve.getPointAt(t, at); curve.getTangentAt(t, dir)
      const b = Math.atan2(dir.x, dir.z) + turn
      const step = (d: number, y: number) => new THREE.Vector3(at.x + Math.sin(b) * d, at.y + y, at.z + Math.cos(b) * d)
      const tip = step(len, 0.7 + r() * 0.9)
      wood.push(limb([at.clone(), step(len * 0.5, 0.75 + r() * 0.4), tip], thick * 0.36, 0.04, YOUNG, 8, 6))
      cloud(tip.clone().add(new THREE.Vector3(0, 0.35, 0)), 1.5 + r() * 0.6)
      cloud(step(len * 0.55, 1.15 + r() * 0.5), 1.15 + r() * 0.5)
      // sprays that hang from the ends, heavy with flowers
      if (t > 0.5) for (let k = 0; k < 3; k++) clouds.push({ c: new THREE.Vector3(tip.x + (r() - 0.5) * 1.6, tip.y - 0.55 - k * 0.42, tip.z + (r() - 0.5) * 1.6), r: 0.5 - k * 0.1, n: 9 - k * 2, size: 0.33, tint: 3, squash: 1 })
    }
  }
  for (let i = 0; i < 7; i++) bough(i * 0.8976 + 0.3 + (r() - 0.5) * 0.25, 2.7 + (i % 3) * 0.6, 10 + r() * 2.2, 7.6 + (i % 2) * 1.3 + r() * 0.8, 0.68, 4)
  for (let i = 0; i < 4; i++) bough(i * 1.571 + 0.7 + r() * 0.4, 4.3, 5.2 + r() * 1.4, 11 + r() * 1.3, 0.52, 4)
  cloud(V(0, 0.3, 13.1), 2.5)
  return { wood, clouds, trunk: 2.5, crown: 12.6, height: 10 }
}

/** A cluster of five-petalled, notched cherry blossoms. Red = how light the petal is, green = the flower's deep pink heart. */
export function blossomSheet() {
  const S = 256, cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')!
  const flower = (x: number, y: number, s: number, turn: number, tone: number) => {
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(x, y); g.rotate(turn + i * 1.2566)
      const f = g.createLinearGradient(0, 0, 0, -s)
      f.addColorStop(0, `rgb(${tone - 60},150,0)`); f.addColorStop(0.45, `rgb(${tone},20,0)`); f.addColorStop(1, `rgb(${tone + 25},0,0)`)
      g.fillStyle = f; g.beginPath(); g.moveTo(0, 0)
      g.bezierCurveTo(-s * 0.62, -s * 0.4, -s * 0.5, -s, -s * 0.16, -s); g.lineTo(0, -s * 0.8); g.lineTo(s * 0.16, -s)
      g.bezierCurveTo(s * 0.5, -s, s * 0.62, -s * 0.4, 0, 0); g.fill(); g.restore()
    }
    g.fillStyle = `rgb(${tone - 70},255,0)`; g.beginPath(); g.arc(x, y, s * 0.13, 0, 7); g.fill()
  }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, d = 84 * Math.sqrt((17 - i - 0.6) / 17)
    flower(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 35 + ((i * 7) % 5) * 2, i * 1.3, 120 + ((i * 53) % 90))
  }
  const t = new THREE.CanvasTexture(cv)
  t.premultiplyAlpha = true
  return t
}

/** Fallen petals resting on the grass, thickest under the crown. */
export function fallenPetals(count: number, r: () => number) {
  const d: number[] = []
  while (d.length < count * 4) {
    const a = r() * 6.283, R = 2.2 + Math.pow(r(), 0.75) * 17, x = Math.sin(a) * R, z = Math.cos(a) * R
    if (pathD(x, z) > 0.3) d.push(x, z, r(), r())
    else d.push(x * 0.7, z * 0.7, r(), r())
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(d), 4))
  g.instanceCount = count
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 20)
  return new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U, side: THREE.DoubleSide,
      vertexShader: `${GLSL} attribute vec4 aP; varying vec2 vP; varying vec3 vW,vC;
        void main(){
          vP=position.xy; float a=aP.z*6.283,c=cos(a),s=sin(a);
          vec2 q=mat2(c,-s,s,c)*position.xy*(.055+.035*aP.w);
          vec2 p=aP.xy;
          vec3 w=vec3(p.x+q.x,terrainH(p)+.3+.26*aP.w+q.y*(aP.w-.5)*1.1+q.x*.4,p.y+q.y);
          vW=w; vC=mix(uLeaf[10],uLeaf[11],fract(aP.w*7.))*mix(uSunCol,uShade,shadeAt(p)*.8);
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${GLSL} varying vec2 vP; varying vec3 vW,vC;
        void main(){
          // a petal: a teardrop with a notch at its tip
          float k=length(vP*vec2(1.35-.35*vP.y,1.)); if(k>.95||(vP.y>.62&&abs(vP.x)<(vP.y-.62)*.7)) discard;
          gl_FragColor=vec4(haze(vC*(.88+.14*vP.y),vW),1.);
          #include <colorspace_fragment> }`,
    }),
  )
}
