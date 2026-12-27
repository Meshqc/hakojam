import * as THREE from 'three'
import { GLSL, U } from './shading'

/** How far the frame reaches beyond the picture on every side, in metres. */
export const FRAME = 0.58

/* What a surface is made of; the shader reads it to decide how to paint. */
const PLAIN = 0, ROPE = 1, LACQUER = 2, FLECK = 3, CARVED = 4

/** The moulding, seen end-on from the picture outwards: [distance out, height, material of the strip that ends here]. */
const PROFILE: [number, number, number][] = [
  [0, -0.02, PLAIN], [0.0, 0.03, CARVED], [0.02, 0.045, CARVED], [0.035, 0.035, CARVED],
  [0.155, 0.075, FLECK],
  [0.165, 0.1, ROPE], [0.19, 0.125, ROPE], [0.215, 0.1, ROPE], [0.225, 0.072, ROPE],
  [0.27, 0.06, LACQUER], [0.38, 0.06, LACQUER], [0.425, 0.075, LACQUER],
  [0.435, 0.11, ROPE], [0.465, 0.145, ROPE], [0.495, 0.13, ROPE],
  [0.505, 0.115, CARVED], [0.545, 0.105, CARVED], [FRAME, 0.05, CARVED], [FRAME, -0.12, PLAIN],
]

type Out = { pos: number[]; nor: number[]; mat: number[] }

/** Run the moulding round the picture with mitred corners. `mat` = distance along the rail, material. */
function moulding(w: number, h: number, out: Out) {
  const sides = [
    { d: [1, 0], n: [0, 1], half: w / 2, off: h / 2 }, { d: [0, -1], n: [1, 0], half: h / 2, off: w / 2 },
    { d: [-1, 0], n: [0, -1], half: w / 2, off: h / 2 }, { d: [0, 1], n: [-1, 0], half: h / 2, off: w / 2 },
  ]
  for (const { d, n, half, off } of sides)
    for (let k = 1; k < PROFILE.length; k++) {
      const [o0, z0] = PROFILE[k - 1], [o1, z1, m] = PROFILE[k]
      const at = (o: number, z: number, end: number) => {
        const a = end * (half + o)
        return { p: [d[0] * a + n[0] * (off + o), d[1] * a + n[1] * (off + o), z], a }
      }
      const q = [at(o0, z0, -1), at(o0, z0, 1), at(o1, z1, 1), at(o1, z1, -1)]
      const l = Math.hypot(o1 - o0, z1 - z0) || 1, up = (o1 - o0) / l, side = -(z1 - z0) / l
      for (const i of [0, 1, 2, 0, 2, 3]) {
        out.pos.push(...q[i].p)
        out.nor.push(n[0] * side, n[1] * side, up)
        out.mat.push(q[i].a, m)
      }
    }
}

function add(out: Out, g: THREE.BufferGeometry, m: THREE.Matrix4, kind = CARVED) {
  const n = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m)
  // a mirrored corner turns its triangles inside out; swap two points of each to turn them back
  const flip = m.determinant() < 0
  const p = n.attributes.position, q = n.attributes.normal
  for (let i = 0; i < p.count; i += 3)
    for (const j of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
      out.pos.push(p.getX(j), p.getY(j), p.getZ(j))
      out.nor.push(q.getX(j), q.getY(j), q.getZ(j))
      out.mat.push(0, kind)
    }
}

/** Carving for one corner, drawn for the top right: a flower, scrolls curling along both rails, and a spray of leaves on each. */
function carving(fine: boolean): [THREE.BufferGeometry, THREE.Matrix4][] {
  const bits: [THREE.BufferGeometry, THREE.Matrix4][] = []
  const bead = fine ? new THREE.SphereGeometry(1, 8, 5) : new THREE.SphereGeometry(1, 5, 3)
  const petal = (x: number, y: number, len: number, wide: number, turn: number, z = 0.12, high = 0.045) =>
    bits.push([bead, new THREE.Matrix4().compose(
      new THREE.Vector3(x + Math.cos(turn) * len * 0.8, y + Math.sin(turn) * len * 0.8, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn),
      new THREE.Vector3(len * 1.12, wide * 1.3, high * 1.2),
    )])
  const c = 0.31 // the middle of the rail
  for (let i = 0; i < 7; i++) petal(c, c, 0.095, 0.05, i * 0.8976 + 0.4, 0.17)
  petal(c, c, 0.001, 0.05, 0, 0.215, 0.05)
  bits[bits.length - 1][1].makeScale(0.05, 0.05, 0.05).setPosition(c, c, 0.215)
  for (const flip of [false, true]) {
    // everything is laid out along the top rail, then mirrored down the side
    const m = flip ? new THREE.Matrix4().set(0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1) : new THREE.Matrix4()
    const from = bits.length
    const scroll = (x: number, y: number, r: number, turn: number, wind: number, thick: number) => {
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, a = turn + wind * t * 5.2, k = r * (1 - 0.78 * t)
        pts.push(new THREE.Vector3(x + Math.cos(a) * k, y + Math.sin(a) * k, 0.13 + 0.05 * Math.sin(t * 3)))
      }
      bits.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), fine ? 14 : 8, thick * 1.3, fine ? 5 : 3), new THREE.Matrix4()])
    }
    scroll(0.02, 0.4, 0.13, 0.2, 1, 0.03)
    scroll(-0.2, 0.27, 0.115, 0.9, -1, 0.027)
    scroll(0.12, 0.17, 0.09, 2.4, 1, 0.022)
    // acanthus leaves breaking over the edges
    petal(0.16, 0.44, 0.12, 0.05, 2.7, 0.15); petal(-0.04, 0.24, 0.12, 0.045, 3.5, 0.14); petal(-0.08, 0.42, 0.13, 0.042, 2.95, 0.14)
    petal(-0.28, 0.36, 0.1, 0.035, 3.3, 0.12); petal(0.14, 0.5, 0.09, 0.04, 1.9, 0.14); petal(0.02, 0.13, 0.08, 0.032, 4.1, 0.12)
    // the spray of leaves
    for (let i = 0; i < 6; i++) {
      const x = -0.5 - i * 0.085, s = 1 - i * 0.11
      petal(x, c, 0.075 * s, 0.032 * s, Math.PI - 0.75, 0.1, 0.035)
      petal(x, c, 0.075 * s, 0.032 * s, Math.PI + 0.75, 0.1, 0.035)
      petal(x, c, 0.06, 0.022, Math.PI, 0.115, 0.035)
    }
    petal(-1.0, c, 0.07, 0.024, Math.PI, 0.1, 0.03)
    for (let i = from; i < bits.length; i++) bits[i][1].premultiply(m)
  }
  return bits
}

/** A carved, gilded frame with panels of crackled green lacquer. `fine` is for up close; the plainer one is for across the garden. */
export function frameGeo(w: number, h: number, fine = true) {
  const out: Out = { pos: [], nor: [], mat: [] }
  moulding(w, h, out)
  const bits = carving(fine), m = new THREE.Matrix4()
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const [g, at] of bits)
        add(out, g, m.makeScale(sx, sy, 1).setPosition((sx * w) / 2, (sy * h) / 2, 0).multiply(at))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nor, 3))
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(out.mat, 2))
  return g
}

/** Gold leaf and cracked lacquer. Light falls from the upper left of the frame itself, so the carving reads from every side of the garden. */
export function frameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute vec2 aMat; varying vec2 vM; varying vec3 vL,vN,vW;
      void main(){ vM=aMat; vL=position; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${GLSL} varying vec2 vM; varying vec3 vL,vN,vW;
      // distance to the nearest crack between cells
      float cracks(vec2 p){ vec2 id=floor(p); float a=9.,b=9.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); float d=length(p-c-.5-(vec2(hash(c),hash(c+5.))-.5)*.8); if(d<a){b=a;a=d;}else if(d<b)b=d; }
        return b-a; }
      vec3 gold(float l){ vec3 c=mix(vec3(.17,.075,.02),vec3(.56,.29,.06),smoothstep(.12,.42,l)); c=mix(c,vec3(.86,.55,.15),smoothstep(.4,.68,l)); return mix(c,vec3(1.,.86,.47),smoothstep(.72,.98,l)); }
      void main(){
        vec3 N=normalize(vN); float l=dot(N,normalize(vec3(-.5,.68,.62)))*.62+.34;
        float far=smoothstep(7.,22.,length(vW-cameraPosition)); // fine detail melts away before it can shimmer
        float k=vM.y; vec3 col;
        if(k<.5) col=vec3(.33,.17,.06)*(.8+.4*l);
        else if(k<1.5){ float t=sin(vM.x*62.+(abs(N.x)+abs(N.y))*2.); col=gold(l+.02+.26*t*(1.-far)); }
        else if(k<2.5){
          float c=cracks(vL.xy*vec2(17.,21.)); float line=smoothstep(.13,.03,c)*(1.-far*.75);
          vec3 green=mix(vec3(.006,.045,.03),vec3(.016,.1,.064),noise(vL.xy*5.)*.7+l*.3);
          col=mix(green,vec3(.5,.42,.16),line*.62)+vec3(.07,.12,.09)*smoothstep(.66,.95,l)*.3;
        }
        else if(k<3.5){ float f=noise(vL.xy*vec2(52.,74.)); col=mix(gold(l+.05),vec3(.36,.18,.05),smoothstep(.7,.86,f)*.75*(1.-far*.7)); }
        else col=gold(l+.06*(noise(vL.xy*40.)-.5));
        // the garden's own light: warm in the sun, cooler turned away from it
        col*=mix(vec3(1.),mix(uSunCol,uSkyMid,.3),.4)*1.08;
        gl_FragColor=vec4(haze(col,vW),1.);
        #include <colorspace_fragment>
      }`,
  })
}
