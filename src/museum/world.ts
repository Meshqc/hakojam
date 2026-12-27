import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildCottage, place } from './cottage'
import { flowers } from './flowers'
import { blossomSheet, fallenPetals, sakura } from './sakura'
import { COTTAGE, GLSL, INNER, MAP_HALF, OUTER, SOFT_EDGE, SUN, U, islandR, mainD, paintMaterial, pathD, sideD, terrainH } from './shading'

export type Spot = { pos: THREE.Vector3; normal: THREE.Vector3; yaw: number; outer: boolean; /** how far back you stand to look at it */ stand: number }
export type Circle = { x: number; z: number; r: number }
export const PAINT_W = 4.6
export const PAINT_H = PAINT_W / 1.6
export const BAYS = 18
const BEAM_Y = 6.1

/* ---------- small helpers ---------- */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** Paint a geometry one colour and normalise attributes so parts can be merged. */
export function part(g: THREE.BufferGeometry, color: string, place?: (m: THREE.Matrix4) => THREE.Matrix4, flat = false) {
  let n = g.index ? g.toNonIndexed() : g
  if (flat) { n.deleteAttribute('normal'); n.computeVertexNormals() }
  n.deleteAttribute('uv')
  n.deleteAttribute('uv1')
  if (place) n = n.applyMatrix4(place(new THREE.Matrix4()))
  const col = new THREE.Color(color)
  const a = new Float32Array(n.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return n
}
export const merge = (l: THREE.BufferGeometry[]) => mergeGeometries(l, false)!

/** Where the paintings hang: a colonnade facing in, and a small circle around the tree facing out. */
export function buildSpots(): Spot[] {
  const spots: Spot[] = []
  const add = (a: number, r: number, outer: boolean) => {
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    const s = outer ? -1 : 1
    const normal = V(Math.sin(a) * s, 0, Math.cos(a) * s)
    spots.push({ pos: V(x, terrainH(x, z) + (outer ? 3.2 : 3.28), z), normal, yaw: Math.atan2(normal.x, normal.z), outer, stand: 2.4 })
  }
  // walk order: in through the gate, then around; an inner painting after every few outer ones
  let inner = 0
  for (let i = 1; i < BAYS; i++) {
    add((i / BAYS) * Math.PI * 2, OUTER, true)
    const next = (inner + 0.5) / 7
    if (inner < 7 && i / BAYS >= next) { add(next * Math.PI * 2, INNER, false); inner++ }
  }
  return spots
}

type Shadow = { x: number; z: number; r: number; h: number; thick?: number }
/* ---------- baked shade map: soft sunlight pattern on the ground ---------- */
function bakeShade(trees: Shadow[], spots: Spot[]) {
  const S = 768
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')!
  const k = S / (MAP_HALF * 2)
  const sx = -SUN.x / SUN.y, sz = -SUN.z / SUN.y
  const P = (x: number, z: number, h = 0): [number, number] => [(x + sx * h + MAP_HALF) * k, (z + sz * h + MAP_HALF) * k]
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S)
  g.strokeStyle = '#0c0'; g.lineCap = 'round'
  // columns and the beam above them
  g.lineWidth = 0.95 * k
  for (let i = 0; i < BAYS; i++) {
    const a = ((i + 0.5) / BAYS) * Math.PI * 2, x = Math.sin(a) * OUTER, z = Math.cos(a) * OUTER
    g.beginPath(); g.moveTo(...P(x, z)); g.lineTo(...P(x, z, BEAM_Y)); g.stroke()
  }
  g.lineWidth = 1.3 * k
  const [bx, bz] = P(0, 0, BEAM_Y + 0.4)
  g.beginPath(); g.arc(bx, bz, OUTER * k, 0, Math.PI * 2); g.stroke()
  // paintings
  g.lineWidth = 0.5 * k; g.fillStyle = '#0c0'
  for (const s of spots) {
    const tx = Math.cos(s.yaw) * (PAINT_W / 2 + 0.3), tz = -Math.sin(s.yaw) * (PAINT_W / 2 + 0.3)
    const lo = 1.2, hi = 4.4
    g.beginPath()
    g.moveTo(...P(s.pos.x - tx, s.pos.z - tz, lo)); g.lineTo(...P(s.pos.x + tx, s.pos.z + tz, lo))
    g.lineTo(...P(s.pos.x + tx, s.pos.z + tz, hi)); g.lineTo(...P(s.pos.x - tx, s.pos.z - tz, hi))
    g.closePath(); g.fill(); g.stroke()
  }
  // tree canopies as dappled blobs
  const r = rng(5)
  for (const t of trees) {
    const n = Math.round(t.r * t.r * (t.thick ?? 2.2)) + 8
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * t.r, q = (0.35 + r() * 0.75) * Math.min(1.5, t.r * 0.3)
      const [x, y] = P(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.h)
      const f = g.createRadialGradient(x, y, 0, x, y, q * k)
      f.addColorStop(0, 'rgba(0,205,0,.85)'); f.addColorStop(0.6, 'rgba(0,205,0,.6)'); f.addColorStop(1, 'rgba(0,205,0,0)')
      g.fillStyle = f; g.beginPath(); g.arc(x, y, q * k, 0, 6.3); g.fill()
    }
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.flipY = false
  tex.generateMipmaps = false
  tex.minFilter = THREE.LinearFilter
  return tex
}

/* ---------- sky, sea of clouds ---------- */
export function sky() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: U,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `${GLSL} varying vec3 vD;
        void main(){
          vec3 d=normalize(vD); vec3 col=skyBase(d);
          float s=dot(d,uSun);
          // sun (or moon): crisp disc with a soft halo
          float disc=smoothstep(.9982,.9986,s);
          col=mix(col,mix(vec3(1.,.98,.9),vec3(.93,.95,1.),uNight),disc*(1.-.2*uNight));
          col+=uSunCol*smoothstep(.975,.9985,s)*.22;
          // brushed high clouds
          if(d.y>.02){
            vec2 q=d.xz/(d.y+.22);
            float f=fbm(q*vec2(1.1,2.6)+vec2(uTime*.006,0.));
            float b=smoothstep(.52,.78,f)*smoothstep(.02,.25,d.y)*(1.-smoothstep(.55,.95,d.y));
            col=mix(col,uCloudLit,b*.55*(1.-uNight*.55));
            // stars
            vec2 g=d.xz/(1.+d.y)*70.; vec2 id=floor(g); float h=hash(id);
            vec2 o=fract(g)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.6;
            float tw=.6+.4*sin(uTime*(1.+h*2.)+h*40.);
            col+=vec3(.9,.93,1.)*step(.86,h)*smoothstep(.09*h,.0,length(o))*tw*smoothstep(.25,.9,uNight)*smoothstep(.02,.3,d.y);
          }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 4 // painted last, only where nothing covers it
  return m
}

function cloudSea() {
  const g = new THREE.Group()
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${GLSL} varying vec3 vW; void main(){
        vec2 p=vW.xz*.018; float f=fbm(p+vec2(uTime*.012,uTime*.004)); float f2=fbm(p*2.3-uTime*.01+f*1.4);
        vec3 col=mix(uCloudShade,uCloudLit,smoothstep(.25,.72,f*.6+f2*.4));
        gl_FragColor=vec4(haze(col,vW),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sea.position.y = -30
  sea.renderOrder = 3
  g.add(sea)

  const r = rng(11)
  const puffs: { p: THREE.Vector3; s: number }[] = []
  for (let c = 0; c < 46; c++) {
    const a = r() * 6.283, d = 95 + r() * 190, y = c < 34 ? -27 + r() * 5 : 26 + r() * 40, sc = 5 + r() * 9
    const far = c < 34 ? d : d + 90
    for (let i = 0; i < 8; i++) {
      const u = (i / 7 - 0.5) * 2
      puffs.push({
        p: V(Math.sin(a) * far + Math.cos(a) * u * sc * 2.1, y + (1 - u * u) * sc * 0.55 + r() * sc * 0.2, Math.cos(a) * far - Math.sin(a) * u * sc * 2.1),
        s: sc * (0.45 + (1 - u * u) * 0.65) * (0.8 + r() * 0.35),
      })
    }
  }
  const im = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 3),
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(position); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${GLSL} varying vec3 vW,vN; void main(){
        vec3 N=normalize(vN);
        float l=smoothstep(-.35,.55,dot(N,uSun)*.7+N.y*.4);
        vec3 col=mix(uCloudShade,uCloudLit,l);
        vec3 v=normalize(cameraPosition-vW);
        col+=uSunCol*pow(1.-max(dot(N,v),0.),3.)*.22;
        gl_FragColor=vec4(mix(col,haze(col,vW),.62),1.);
        #include <colorspace_fragment>
      }`,
    }),
    puffs.length,
  )
  const m = new THREE.Matrix4()
  puffs.forEach((q, i) => im.setMatrixAt(i, m.makeScale(q.s * 1.15, q.s * 0.86, q.s * 1.15).setPosition(q.p)))
  im.frustumCulled = false
  im.renderOrder = 2
  g.add(im)
  return { group: g, puffs: im }
}

/* ---------- island ---------- */
function ground() {
  const A = 180, R = 90
  const pos: number[] = [], idx: number[] = []
  for (let j = 0; j <= R; j++) {
    for (let i = 0; i <= A; i++) {
      const a = (i / A) * Math.PI * 2, t = j / R
      const r = t * islandR(a) , x = Math.sin(a) * r, z = Math.cos(a) * r
      pos.push(x, terrainH(x, z) - 0.9 * Math.pow(t, 40), z)
    }
  }
  for (let j = 0; j < R; j++)
    for (let i = 0; i < A; i++) {
      const a = j * (A + 1) + i, b = a + A + 1
      idx.push(a, b, b + 1, a, b + 1, a + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 vW,vN; void main(){ vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `${GLSL} varying vec3 vW,vN; void main(){
        vec2 p=vW.xz;
        float e=pathD(p)+(noise(p*1.7)-.5)*.55+(noise(p*5.)-.5)*.18;
        vec3 gc=grassCol(p)*.93;
        vec3 base=gc;
        if(e<.12){
          vec3 pc=slabs(p,gc);
          // petals blown onto the stones
          vec2 g=p*3.1; vec2 gi=floor(g); float h=hash(gi+31.); vec2 o=fract(g)-.5-(vec2(hash(gi+7.),hash(gi+13.))-.5)*.6;
          float a=h*40.; o=mat2(cos(a),-sin(a),sin(a),cos(a))*o;
          pc=mix(pc,mix(uLeaf[10],uLeaf[11],h*3.),step(h,.34*smoothstep(46.,18.,length(p)))*smoothstep(.17,.14,length(o*vec2(1.,1.7))));
          base=mix(pc,gc,smoothstep(-.12,.12,e));
        }
        base*=1.-.10*smoothstep(.35,.0,abs(e-.12));
        float shd=shadeAt(p);
        vec3 col=base*mix(uSunCol,uShade,shd)+base*uSkyMid*.12;
        col*=mix(.9,1.06,smoothstep(.75,1.,vN.y));
        gl_FragColor=vec4(haze(col,vW),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  m.renderOrder = 1 // after the grass that hides most of it
  return m
}

function cliff(radius: (a: number) => number, depth: number, seed: number, top: (a: number) => number) {
  const r = rng(seed)
  const A = 72, R = 9
  const pts: THREE.Vector3[][] = []
  for (let j = 0; j <= R; j++) {
    const row: THREE.Vector3[] = [], t = j / R
    for (let i = 0; i < A; i++) {
      const a = (i / A) * Math.PI * 2
      const taper = Math.pow(1 - t, 0.62) * (j ? 0.86 + r() * 0.2 : 1.004)
      const lump = 1 + 0.12 * Math.sin(a * 7 + j * 1.3) * t
      const rad = radius(a) * taper * lump
      row.push(V(Math.sin(a) * rad, top(a) - Math.pow(t, 1.25) * depth * (0.85 + 0.25 * Math.sin(a * 4 + seed)) - (j ? r() * depth * 0.035 : 0), Math.cos(a) * rad))
    }
    pts.push(row)
  }
  const pos: number[] = [], col: number[] = []
  const c1 = new THREE.Color('#d9c4a6'), c2 = new THREE.Color('#8f7f95'), c = new THREE.Color()
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, t: number) => {
    for (const p of [a, b, d]) { pos.push(p.x, p.y, p.z); c.copy(c1).lerp(c2, Math.min(1, t * 1.2)); col.push(c.r, c.g, c.b) }
  }
  for (let j = 0; j < R; j++)
    for (let i = 0; i < A; i++) {
      const n = (i + 1) % A, t = j / R
      tri(pts[j][i], pts[j + 1][i], pts[j][n], t)
      tri(pts[j][n], pts[j + 1][i], pts[j + 1][n], t)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/* ---------- grass: planted in squares, so only what you can see is drawn ---------- */
const PLOT = 9, FAR = 62
/** How much of the grass to keep at a distance (same as `keep` below). */
const keepAt = (d: number) => {
  const t = Math.min(1, Math.max(0, (d - 11) / 33))
  return 1 - 0.74 * t * t * (3 - 2 * t)
}
function grass(density: number) {
  const count = Math.round(density * 25 * PLOT * PLOT)
  const r = rng(3), off = new Float32Array(count * 4), rank = new Float32Array(count)
  for (let i = 0; i < off.length; i++) off[i] = r()
  for (let i = 0; i < count; i++) rank[i] = i / count
  const aOff = new THREE.InstancedBufferAttribute(off, 4), aRank = new THREE.InstancedBufferAttribute(rank, 1)
  // a blade: two segments and a tip, or just one triangle far away. x = side, y = height
  const blade = new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.78, 0.5, 0, 0.78, 0.5, 0, 0, 1, 0], 3)
  const LEVELS = 10
  const geo = (tris: number[]) => Array.from({ length: LEVELS }, (_, i) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', blade); g.setAttribute('aOff', aOff); g.setAttribute('aRank', aRank)
    g.setIndex(tris)
    g.instanceCount = Math.ceil((count * (i + 1)) / LEVELS)
    g.boundingSphere = new THREE.Sphere(V(PLOT / 2, 1.6, PLOT / 2), PLOT * 0.71 + 2)
    return g
  })
  const near = geo([0, 1, 2, 1, 3, 2, 2, 3, 4]), far = geo([0, 1, 4])
  const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: U,
      vertexShader: `${GLSL} uniform float uLush; attribute vec4 aOff; attribute float aRank; varying vec3 vBase,vSky; varying float vT,vG,vC,vS,vK;
        void main(){
          vec2 plot=modelMatrix[3].xz;
          vec2 p=plot+fract(aOff.xy+vec2(hash(plot),hash(plot+3.)))*${PLOT.toFixed(1)};
          float d=length(p-cameraPosition.xz);
          // thin out with distance, blade by blade, so nothing pops
          float keep=(1.-.74*smoothstep(11.,44.,d))*uLush;
          float e=pathD(p)+(noise(p*1.7)-.5)*.55;
          float edge=islandR(atan(p.x,p.y))-length(p);
          float tall=.32+.34*aOff.z+.5*smoothstep(.45,.8,noise(p*.16+3.));
          float h=tall*smoothstep(-.02,.55,e)*smoothstep(${FAR.toFixed(1)},50.,d)*smoothstep(.4,2.,edge)*smoothstep(0.,.07,keep-aRank);
          float w=(.034+.03*aOff.w)*clamp(length(cameraPosition-vec3(p.x,terrainH(p),p.y))*.055,.75,2.7)*mix(1.45,1.,keep)*step(.02,h);
          float t=position.y;
          float a=aOff.w*6.283; vec2 side=vec2(cos(a),sin(a));
          // gusts travel across the meadow as bright waves
          vec2 wd=normalize(vec2(.85,.5));
          float gust=smoothstep(.42,.85,noise(p*.085-wd*uTime*.75));
          float sway=.12+.55*gust+.07*sin(uTime*2.4+aOff.z*20.+p.x);
          vec2 bend=wd*sway+vec2(side.y,-side.x)*.22;
          vec2 away=p-uPlayer.xz; float near=smoothstep(1.25,.25,length(away))*(1.-clamp(uPlayer.y,0.,1.));
          bend+=normalize(away+.001)*near*1.1;
          float c=t*t*h;
          vec3 wp=vec3(p.x,0.,p.y);
          wp.xz+=side*position.x*w+bend*c;
          wp.y=terrainH(p)+t*h*(1.-.32*dot(bend,bend)*t)*(1.-near*.45);
          vT=t; vG=gust; vC=aOff.z;
          // light the whole blade from its root: cheaper, and it reads as brush strokes
          vBase=grassCol(p); vS=shadeAt(p);
          vec3 v=wp-cameraPosition; float dist=length(v); v/=dist; v.y=max(v.y,0.); vSky=skyBase(v); vK=smoothstep(28.,240.,dist)*.86;
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`,
      fragmentShader: `uniform vec3 uSunCol,uShade,uSkyMid,uGrassHi; varying vec3 vBase,vSky; varying float vT,vG,vC,vS,vK;
        void main(){
          vec3 base=vBase;
          base*=mix(.86,1.12,vT); base=mix(base,uGrassHi*1.12,vT*vT*(.18+.5*vG)); base*=.95+.1*vC;
          float shd=vS;
          vec3 col=base*mix(uSunCol,uShade,shd)+base*uSkyMid*.12;
          col+=uSunCol*uGrassHi*vT*vT*vG*.10*(1.-shd);
          gl_FragColor=vec4(mix(col,vSky,vK),1.);
          #include <colorspace_fragment>
        }`,
  })
  const group = new THREE.Group(), plots: { m: THREE.Mesh; x: number; z: number }[] = []
  for (let x = -63; x < 63; x += PLOT)
    for (let z = -63; z < 63; z += PLOT) {
      let grows = false
      for (let i = 0; i <= 6 && !grows; i++) for (let j = 0; j <= 6 && !grows; j++) {
        const px = x + (i / 6) * PLOT, pz = z + (j / 6) * PLOT
        grows = pathD(px, pz) > -0.3 && Math.hypot(px, pz) < islandR(Math.atan2(px, pz))
      }
      if (!grows) continue
      const m = new THREE.Mesh(near[0], mat)
      m.position.set(x, 0, z); m.updateMatrix(); m.matrixAutoUpdate = false
      group.add(m); plots.push({ m, x: x + PLOT / 2, z: z + PLOT / 2 })
    }
  /** Before each frame: hide far plots, and draw only as many blades as each distance needs. */
  const update = (cam: THREE.Vector3) => {
    for (const q of plots) {
      const d = Math.max(0, Math.hypot(q.x - cam.x, q.z - cam.z) - PLOT * 0.71)
      q.m.visible = d < FAR
      const level = Math.min(LEVELS, Math.ceil(keepAt(d) * U.uLush.value * LEVELS)) - 1
      q.m.geometry = (d > 26 ? far : near)[Math.max(0, level)]
    }
  }
  return { group, update }
}

/* ---------- foliage: soft leaf cards shaded like round volumes ---------- */
export type Puff = { c: THREE.Vector3; r: number; n: number; size: number; tint: number; squash?: number }
export function foliage(puffs: Puff[], mat: THREE.Material, crown?: THREE.Vector3) {
  const r = rng(21)
  const total = puffs.reduce((s, p) => s + p.n, 0)
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), dat = new Float32Array(total * 4)
  let i = 0
  const v = V(), out = V()
  for (const p of puffs)
    for (let k = 0; k < p.n; k++, i++) {
      v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize()
      if (v.y < -0.35) v.y *= 0.4
      const d = p.r * (0.72 + 0.32 * r())
      pos.set([p.c.x + v.x * d, p.c.y + v.y * d * (p.squash ?? 0.8), p.c.z + v.z * d], i * 3)
      // blossom is lit as part of the whole crown, not cloud by cloud
      if (crown) v.multiplyScalar(0.75).add(out.set(pos[i * 3] - crown.x, (pos[i * 3 + 1] - crown.y) * 1.7, pos[i * 3 + 2] - crown.z).multiplyScalar(0.09)).normalize()
      nor.set([v.x, v.y, v.z], i * 3)
      dat.set([p.size * (0.7 + r() * 0.6), r(), p.tint, r()], i * 4)
    }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3))
  g.setAttribute('aNor', new THREE.InstancedBufferAttribute(nor, 3))
  g.setAttribute('aDat', new THREE.InstancedBufferAttribute(dat, 4))
  g.instanceCount = total
  const box = new THREE.Box3()
  for (const p of puffs) box.expandByPoint(out.copy(p.c).addScalar(p.r + p.size)).expandByPoint(out.copy(p.c).addScalar(-p.r - p.size))
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
  return new THREE.Mesh(g, mat)
}

/** Leaves are drawn by formula; `blossom` paints each card with a cluster of cherry flowers instead. */
export const leafMaterial = (blossom?: THREE.Texture) =>
  new THREE.ShaderMaterial({
      uniforms: { ...U, uCard: { value: blossom ?? null } }, side: THREE.DoubleSide, ...(blossom ? SOFT_EDGE : {}),
      vertexShader: `uniform float uTime; attribute vec3 aPos,aNor; attribute vec4 aDat; varying vec2 vP; varying vec3 vW,vN; varying vec4 vD; varying vec3 vVx,vVy;
        void main(){
          float a=aDat.y*6.283+.12*sin(uTime*1.3+aPos.x*.6+aDat.w*6.);
          vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy; vP=position.xy;
          vec3 c=aPos; float s=sin(uTime*.9+aPos.x*.25+aPos.z*.2);
          c+=vec3(.85,.12,.5)*s*.10*smoothstep(0.,8.,aPos.y+2.);
          vVx=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vVy=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          ${blossom ? 'q*=1.15*smoothstep(.6,3.2,length(c-cameraPosition));' : ''}
          vec3 w=c+(vVx*q.x+vVy*q.y)*aDat.x;
          vW=w; vN=normalize(aNor+(vVx*q.x+vVy*q.y)*.35); vD=aDat;
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        }`,
      fragmentShader: blossom ? `${GLSL} uniform sampler2D uCard; varying vec2 vP; varying vec3 vW,vN; varying vec4 vD;
        void main(){
          vec4 s=texture2D(uCard,vP*.5+.5);
          float a=(s.a-.4)/max(fwidth(s.a),.001)+.5; if(a<=.02) discard;
          vec2 k=s.rg/max(s.a,.001);
          float l=dot(normalize(vN),uSun)*.5+vN.y*.42+(vD.w-.5)*.2+(k.x-.62)*.75;
          vec3 col=mix(uLeaf[9],uLeaf[10],smoothstep(-.55,.05,l)); col=mix(col,uLeaf[11],smoothstep(.1,.6,l));
          col=mix(col,uLeaf[9]*vec3(.95,.72,.8),k.y*.6);
          col*=mix(mix(vec3(1.),uShade,.42),uSunCol,smoothstep(-.4,.25,l));
          vec3 v=normalize(vW-cameraPosition); col+=uLeaf[10]*uSunCol*pow(max(dot(v,uSun),0.),4.)*.4;
          gl_FragColor=vec4(haze(col,vW),min(a,1.));
          #include <colorspace_fragment>
        }` : `${GLSL} varying vec2 vP; varying vec3 vW,vN; varying vec4 vD; varying vec3 vVx,vVy;
        void main(){
          float r=length(vP), a=atan(vP.y,vP.x);
          float edge=.72+.2*cos(a*5.+vD.w*6.)+.08*cos(a*11.+vD.y*9.);
          if(r>edge) discard;
          vec3 N=normalize(vN);
          float l=dot(N,uSun)*.62+N.y*.42+(vD.w-.5)*.26;
          int t=int(vD.z+.5)*3;
          vec3 lo=uLeaf[t],mi=uLeaf[t+1],hi=uLeaf[t+2];
          vec3 col=mix(lo,mi,smoothstep(-.32,-.12,l)); col=mix(col,hi,smoothstep(.34,.56,l));
          col*=mix(mix(vec3(1.),uShade,.55),uSunCol,smoothstep(-.4,.2,l));
          // light glowing through the leaves when you look towards the sun
          vec3 v=normalize(vW-cameraPosition); col+=mi*uSunCol*pow(max(dot(v,uSun),0.),4.)*.45;
          gl_FragColor=vec4(haze(col,vW),1.);
          #include <colorspace_fragment>
        }`,
  })

/** Tapered, slightly gnarled branch along a curve. */
export function limb(points: THREE.Vector3[], r0: number, r1: number, color = '#8a6a66', seg = 14, rad = 9) {
  const curve = new THREE.CatmullRomCurve3(points)
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false)
  const p = g.attributes.position, ctr = V(), v = V()
  for (let j = 0; j <= seg; j++) {
    curve.getPointAt(j / seg, ctr)
    const base = r0 + (r1 - r0) * Math.pow(j / seg, 0.7)
    for (let i = 0; i <= rad; i++) {
      const k = j * (rad + 1) + i
      const w = base * (1 + 0.12 * Math.sin(i * 2.1 + j * 0.9) * (1 - j / seg))
      v.fromBufferAttribute(p, k).sub(ctr).multiplyScalar(w).add(ctr)
      p.setXYZ(k, v.x, v.y, v.z)
    }
  }
  g.computeVertexNormals()
  return part(g, color)
}

/* ---------- architecture ---------- */
const STONE = '#f4ecdf', STONE2 = '#e6d9c6', GOLD = '#e2b45c'

function columnGeo() {
  const shaft = new THREE.CylinderGeometry(0.4, 0.47, 4.9, 40, 1)
  const p = shaft.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 - 0.045 * (0.5 + 0.5 * Math.cos(a * 10))
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k)
  }
  shaft.computeVertexNormals()
  return merge([
    part(new THREE.CylinderGeometry(0.78, 0.86, 0.26, 28), STONE2, (m) => m.makeTranslation(0, 0.1, 0)),
    part(new THREE.TorusGeometry(0.5, 0.13, 10, 28).rotateX(Math.PI / 2), STONE, (m) => m.makeTranslation(0, 0.34, 0)),
    part(shaft, STONE, (m) => m.makeTranslation(0, 2.85, 0)),
    part(new THREE.TorusGeometry(0.42, 0.07, 8, 28).rotateX(Math.PI / 2), GOLD, (m) => m.makeTranslation(0, 5.2, 0)),
    part(new THREE.CylinderGeometry(0.72, 0.42, 0.36, 28), STONE, (m) => m.makeTranslation(0, 5.46, 0)),
    part(new THREE.BoxGeometry(1.36, 0.2, 1.36), STONE2, (m) => m.makeTranslation(0, 5.74, 0)),
  ])
}

function beamGeo() {
  // gate bay is centred on +z (angle 0); leave it open
  const half = Math.PI / BAYS
  // each face is its own lathe so edges stay crisp while the curve shades smoothly
  const ringPart = (r0: number, r1: number, y0: number, y1: number, color: string) => {
    const c = [[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]].map(([x, y]) => new THREE.Vector2(x, y))
    return merge([0, 1, 2, 3].map((k) => part(new THREE.LatheGeometry([c[k], c[k + 1]], 216, half - 0.02, Math.PI * 2 - half * 2 + 0.04), color)))
  }
  return merge([
    ringPart(OUTER - 0.55, OUTER + 0.55, 5.84, 6.3, STONE),
    ringPart(OUTER - 0.6, OUTER + 0.6, 6.3, 6.38, GOLD),
    ringPart(OUTER - 0.75, OUTER + 0.75, 6.38, 6.62, STONE2),
  ])
}

function gateGeo() {
  const x = Math.sin(Math.PI / BAYS) * OUTER, z = Math.cos(Math.PI / BAYS) * OUTER
  const arch = new THREE.TorusGeometry(x, 0.42, 14, 56, Math.PI)
  const inner = new THREE.TorusGeometry(x - 0.42, 0.07, 8, 56, Math.PI)
  return merge([
    part(arch, STONE, (m) => m.makeTranslation(0, 6.1, z)),
    part(inner, GOLD, (m) => m.makeTranslation(0, 6.1, z)),
    part(new THREE.OctahedronGeometry(0.62), GOLD, (m) => m.makeTranslation(0, 6.1 + x + 1.35, z), true),
  ])
}

/** Stone lantern posts along the way in; their glass glows at night. */
export function lanterns() {
  const at: [number, number][] = []
  for (let z = 27.5; z <= 45; z += 5.8) at.push([-2.9, z + 5], [2.9, z + 5])
  const post: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = []
  for (const [x, z] of at) {
    const y = terrainH(x, z)
    post.push(
      part(new THREE.CylinderGeometry(0.2, 0.27, 0.16, 18), STONE2, (m) => m.makeTranslation(x, y + 0.06, z)),
      part(new THREE.CylinderGeometry(0.07, 0.1, 0.95, 14), STONE, (m) => m.makeTranslation(x, y + 0.58, z)),
      part(new THREE.ConeGeometry(0.27, 0.2, 18), STONE2, (m) => m.makeTranslation(x, y + 1.5, z)),
    )
    glass.push(part(new THREE.SphereGeometry(0.16, 18, 14), '#ffd98f', (m) => m.makeTranslation(x, y + 1.23, z)))
  }
  return { post, glass, at }
}

/* ---------- petals by day, fireflies by night ---------- */
function motes(count: number) {
  const r = rng(8), a = new Float32Array(count * 4)
  for (let i = 0; i < a.length; i++) a[i] = r()
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4))
  g.instanceCount = count
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uTime,uNight; uniform vec2 uFocus; attribute vec4 aR; varying vec2 vP; varying float vF;
        void main(){
          vP=position.xy; vec3 B=vec3(44.,12.,44.); float t=uTime;
          vec3 o=aR.xyz*B+mix(vec3(t*1.1,-t*(.45+.3*aR.w),t*.6),vec3(sin(t*.3+aR.w*9.),sin(t*.5+aR.x*9.)*.6,cos(t*.27+aR.y*9.))*1.6,step(.5,uNight));
          vec3 f=vec3(uFocus.x,0.,uFocus.y);
          vec3 w=mod(o-f+B*.5,B)-B*.5+f; w.y=mod(o.y,B.y)+.2;
          w+=vec3(sin(t*1.3+aR.x*30.),0.,cos(t*1.1+aR.y*30.))*.4;
          float a=t*(1.+aR.w*2.)+aR.x*6.; float c=cos(a),s=sin(a);
          vec3 p=vec3(position.x*c,position.y*.75,position.x*s); p.yz=mat2(cos(a*.7),-sin(a*.7),sin(a*.7),cos(a*.7))*p.yz;
          vec4 v=viewMatrix*vec4(w,1.);
          float n=step(.5,uNight);
          if(n>.5) v.xy+=position.xy*.13; else v=viewMatrix*vec4(w+p*.085,1.);
          vF=(.55+.45*sin(t*2.+aR.w*40.));
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `uniform float uNight; uniform vec3 uLeaf[12]; varying vec2 vP; varying float vF;
        void main(){ float r=length(vP); if(r>1.) discard;
          vec3 col; float a;
          if(uNight>.5){ a=pow(1.-r,2.2)*vF; col=mix(vec3(1.,.82,.35),vec3(1.,1.,.85),smoothstep(.35,.0,r)); }
          else { if(length(vP*vec2(1.,1.5))>.95) discard; a=.95; col=mix(uLeaf[10],uLeaf[11],smoothstep(-.6,.6,vP.y)); }
          gl_FragColor=vec4(col,a);
          #include <colorspace_fragment>
        }`,
    }),
  )
  m.frustumCulled = false
  return m
}

/* ---------- put it all together ---------- */
export function buildWorld(scene: THREE.Scene, spots: Spot[], quality: number) {
  const r = rng(42)
  const circles: Circle[] = []
  const solids: THREE.Mesh[] = [] // things the camera shouldn't pass through
  const puffs: Puff[] = []
  const wood: THREE.BufferGeometry[] = []
  const shadeTrees: Shadow[] = []

  scene.add(sky())
  const clouds = cloudSea()
  scene.add(clouds.group, ground())

  /* the great cherry tree */
  const tree = sakura(rng(9)), y0 = terrainH(0, 0)
  scene.add(new THREE.Mesh(merge(tree.wood), paintMaterial({ cast: true, bark: true })))
  scene.add(foliage(tree.clouds, leafMaterial(blossomSheet()), V(0, y0 + 8, 0)))
  scene.add(fallenPetals(Math.round(2400 * Math.max(0.5, quality)), rng(31)))
  circles.push({ x: 0, z: 0, r: tree.trunk })
  shadeTrees.push({ x: 0, z: 0, r: tree.crown, h: tree.height, thick: 1.1 })

  /* a grove around the rim */
  for (let i = 0, guard = 0; i < 34 && guard < 900; guard++) {
    const a = r() * 6.283, d = 37.5 + r() * 18, x = Math.sin(a) * d, z = Math.cos(a) * d
    if (mainD(x, z) < 3.4 || (z > 30 && Math.abs(x) < 9) || d > islandR(a) - 4 || circles.some((c) => Math.hypot(c.x - x, c.z - z) < 5.6)) continue
    const s = 0.8 + r() * 0.65, y = terrainH(x, z), tint = r() < 0.62 ? 1 : r() < 0.6 ? 0 : 2
    const lean = V((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9)
    // the cottage stands where a few of these would have been
    const clear = sideD(x, z) > 2.6
    if (clear) wood.push(limb([V(x, y - 0.4, z), V(x + lean.x * 0.4, y + 1.5 * s, z + lean.z * 0.4), V(x + lean.x, y + 3.3 * s, z + lean.z)], 0.3 * s, 0.13 * s, '#8a6f68', 8, 8))
    for (let k = 0; k < 4; k++) {
      const q = k * 1.9 + r()
      const puff: Puff = { c: V(x + lean.x + (k ? Math.sin(q) * 1.15 * s : 0), y + (k ? 3.5 + r() * 0.7 : 4.7) * s, z + lean.z + (k ? Math.cos(q) * 1.15 * s : 0)), r: (k ? 1.25 : 1.45) * s, n: 62, size: 0.46 * s, tint, squash: 0.85 }
      if (clear) puffs.push(puff)
    }
    circles.push({ x, z, r: clear ? 0.55 : -1 })
    if (clear) shadeTrees.push({ x, z, r: 2.1 * s, h: 3.8 * s })
    i++
  }
  /* bushes tucked behind the colonnade */
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = i < 30 ? 33.2 + r() * 3.4 : 5 + r() * 5, x = Math.sin(a) * d, z = Math.cos(a) * d
    if (Math.abs(x) < 6 && z > 0) continue
    const s = 0.55 + r() * 0.6
    const bush: Puff = { c: V(x, terrainH(x, z) + 0.28 * s, z), r: 0.95 * s, n: 40, size: 0.34, tint: r() < 0.7 ? 1 : 2, squash: 0.75 }
    if (sideD(x, z) > 1) puffs.push(bush)
  }

  /* colonnade with wisteria trailing off the beam */
  const colAt: THREE.Matrix4[] = []
  for (let i = 0; i < BAYS; i++) {
    const a = ((i + 0.5) / BAYS) * Math.PI * 2, x = Math.sin(a) * OUTER, z = Math.cos(a) * OUTER
    colAt.push(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))
    circles.push({ x, z, r: 0.8 })
    if (i % 3 !== 1) {
      const along = (i % 2 ? 1 : -1) * 0.05
      for (let k = 0; k < 5; k++) {
        const b = a + along * (k - 0.6) * 0.62
        puffs.push({ c: V(Math.sin(b) * (OUTER - 0.15), 6.7 - k * 0.03, Math.cos(b) * (OUTER - 0.15)), r: 0.75 - k * 0.07, n: 34, size: 0.3, tint: k % 2 ? 1 : 2, squash: 0.6 })
        const drop = 0.5 + r() * 1.5
        for (let q = 0; q < 4; q++) puffs.push({ c: V(Math.sin(b) * (OUTER - 0.72), 6.1 - (q / 3) * drop, Math.cos(b) * (OUTER - 0.72)), r: 0.24 - q * 0.045, n: 8, size: 0.17 - q * 0.02, tint: 2, squash: 1.1 })
      }
    }
  }
  const stone = paintMaterial({ cast: true })
  const cols = new THREE.InstancedMesh(columnGeo(), stone, BAYS)
  colAt.forEach((m, i) => cols.setMatrixAt(i, m))
  cols.frustumCulled = false
  const lamp = lanterns()
  lamp.at.forEach(([x, z]) => circles.push({ x, z, r: 0.3 }))

  /* low plinths under the garden paintings */
  const plinths = spots.filter((s) => !s.outer).map((s) =>
    merge([
      part(new THREE.CylinderGeometry(1.55, 1.7, 0.3, 40), STONE2, (m) => m.makeTranslation(s.pos.x, terrainH(s.pos.x, s.pos.z) + 0.1, s.pos.z)),
      part(new THREE.CylinderGeometry(1.3, 1.36, 0.2, 40), STONE, (m) => m.makeTranslation(s.pos.x, terrainH(s.pos.x, s.pos.z) + 0.33, s.pos.z)),
    ]),
  )
  scene.add(cols, new THREE.Mesh(merge([beamGeo(), gateGeo(), ...lamp.post, ...plinths]), stone))
  scene.add(new THREE.Mesh(merge(lamp.glass), paintMaterial({ glow: 1 })))
  const trunk = new THREE.Mesh(merge(wood), paintMaterial({ cast: true }))
  scene.add(trunk)
  const trunkProxy = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 5, 10).translate(0, y0 + 2.5, 0))
  solids.push(trunkProxy)

  /* the woodworker's cottage */
  puffs.push(...buildCottage(scene))
  const walls = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.4, 8.2).translate(0, 2.7, 0).applyMatrix4(place))
  solids.push(walls)
  shadeTrees.push({ x: COTTAGE.x, z: COTTAGE.z, r: 4.6, h: 3.4, thick: 6 })

  /* rock beneath, and other islands out in the clouds */
  const rock = [cliff(islandR, 34, 2, (a) => terrainH(Math.sin(a) * islandR(a), Math.cos(a) * islandR(a)) - 0.85)]
  const isles: [number, number, number, number][] = [[-105, 6, -120, 15], [92, 17, -150, 11], [165, -4, -40, 20], [-170, 14, 10, 17], [130, 10, 110, 14], [-110, 2, 130, 16], [18, 34, -210, 13]]
  isles.forEach(([x, y, z, R], n) => {
    const rad = (a: number) => R * (1 + 0.12 * Math.sin(a * 3 + n))
    rock.push(cliff(rad, R * 1.5, 30 + n, () => 0).translate(x, y, z))
    rock.push(part(new THREE.SphereGeometry(R * 0.99, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.16, 1), '#9fcf7c', (m) => m.makeTranslation(x, y - 0.4, z)))
    for (let k = 0; k < 7; k++) {
      const a = r() * 6.283, d = R * (0.15 + r() * 0.55)
      puffs.push({ c: V(x + Math.sin(a) * d, y + R * 0.3, z + Math.cos(a) * d), r: R * (0.17 + r() * 0.1), n: 46, size: R * 0.075, tint: k % 3 === 0 ? 0 : 1 })
    }
    // a lonely arch on some of them
    if (n % 2 === 0) {
      const s = R * 0.028
      for (const side of [-1, 1]) rock.push(part(new THREE.CylinderGeometry(1.1 * s, 1.3 * s, 14 * s, 12), STONE, (m) => m.makeTranslation(x + side * 5 * s, y + R * 0.15 + 6 * s, z + R * 0.3)))
      rock.push(part(new THREE.TorusGeometry(5 * s, 1.1 * s, 8, 24, Math.PI), STONE, (m) => m.makeTranslation(x, y + R * 0.15 + 13 * s, z + R * 0.3)))
    }
  })
  scene.add(new THREE.Mesh(merge(rock), paintMaterial()))

  // eight wedges of the garden and each far island on its own, so the ones behind you are skipped
  const wedges = new Map<number, Puff[]>(), leaves = leafMaterial()
  for (const p of puffs) {
    const far = isles.findIndex(([x, , z, R]) => Math.hypot(p.c.x - x, p.c.z - z) < R)
    const k = far >= 0 ? 8 + far : Math.floor((Math.atan2(p.c.x, p.c.z) / (Math.PI * 2) + 0.5) * 7.999)
    wedges.set(k, [...(wedges.get(k) ?? []), p])
  }
  for (const w of wedges.values()) scene.add(foliage(w, leaves))
  scene.add(flowers(Math.round(2600 * Math.max(0.55, quality)), circles, rng(77)))
  const gr = grass(quality)
  scene.add(gr.group)
  scene.add(motes(170))
  U.uMap.value = bakeShade(shadeTrees, spots)

  return { circles, solids, grass: gr, clouds: clouds.group }
}
