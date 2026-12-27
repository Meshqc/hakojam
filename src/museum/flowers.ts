import * as THREE from 'three'
import { GLSL, SOFT_EDGE, U, mainD, sideD } from './shading'

/* Twelve kinds of meadow flower, painted once onto one sheet, then planted by the hundred in a single draw. */

const W = 256, H = 384, COLS = 4, ROWS = 3
type G = CanvasRenderingContext2D
type Kind = { size: number; draw: (g: G) => void }

const TAU = Math.PI * 2
const blob = (g: G, x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
  g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill()
}
const stem = (g: G, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w = 7) => {
  g.strokeStyle = '#5f9a4e'; g.lineWidth = w; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke()
}
/** A pointed leaf from (x, y), leaning by `rot`, two-toned like a brush stroke. */
const leaf = (g: G, x: number, y: number, len: number, wide: number, rot: number) => {
  g.save(); g.translate(x, y); g.rotate(rot)
  for (const [k, c] of [[1, '#6fae56'], [0.45, '#93c96c']] as const) {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0)
    g.quadraticCurveTo(-wide * k, -len * 0.5, 0, -len); g.quadraticCurveTo(wide, -len * 0.5, 0, 0); g.fill()
  }
  g.restore()
}
/** Petals around a centre; `notch` cuts the heart-shaped tip of a cosmos or cherry petal. */
const bloom = (g: G, x: number, y: number, r: number, n: number, wide: number, light: string, dark: string, notch = 0, turn = 0) => {
  for (let i = 0; i < n; i++) {
    g.save(); g.translate(x, y); g.rotate(turn + (i / n) * TAU)
    const f = g.createLinearGradient(0, 0, 0, -r)
    f.addColorStop(0.1, dark); f.addColorStop(0.6, light)
    g.fillStyle = f; g.beginPath(); g.moveTo(0, 0)
    g.bezierCurveTo(-wide * 1.5, -r * 0.45, -wide * 1.1, -r, -wide * 0.3, -r)
    g.lineTo(0, -r * (1 - notch)); g.lineTo(wide * 0.3, -r)
    g.bezierCurveTo(wide * 1.1, -r, wide * 1.5, -r * 0.45, 0, 0); g.fill()
    g.restore()
  }
}
const bell = (g: G, x: number, y: number, s: number, rot: number, light: string, dark: string) => {
  g.save(); g.translate(x, y); g.rotate(rot)
  g.fillStyle = dark; g.beginPath()
  g.moveTo(-s * 0.3, 0); g.bezierCurveTo(-s * 0.75, s * 0.5, -s * 0.5, s, -s * 0.85, s * 1.35)
  g.quadraticCurveTo(-s * 0.4, s * 1.2, 0, s * 1.5); g.quadraticCurveTo(s * 0.4, s * 1.2, s * 0.85, s * 1.35)
  g.bezierCurveTo(s * 0.5, s, s * 0.75, s * 0.5, s * 0.3, 0); g.fill()
  blob(g, -s * 0.12, s * 0.6, s * 0.26, s * 0.5, 0.1, light)
  g.restore()
}

const KINDS: Kind[] = [
  { size: 0.84, draw: (g) => { // daisies
    stem(g, 128, 380, 140, 260, 116, 110); stem(g, 128, 380, 170, 300, 196, 210, 6); leaf(g, 128, 376, 110, 20, -0.7); leaf(g, 128, 376, 96, 18, 0.9)
    bloom(g, 112, 100, 74, 13, 11, '#ffffff', '#e6dcef'); blob(g, 112, 100, 23, 21, 0, '#f6b73c'); blob(g, 107, 94, 12, 10, 0, '#ffd66b')
    bloom(g, 198, 204, 46, 11, 8, '#ffffff', '#e6dcef', 0, 0.2); blob(g, 198, 204, 15, 14, 0, '#f6b73c')
  } },
  { size: 1, draw: (g) => { // tulip
    stem(g, 128, 380, 122, 260, 130, 150, 9); leaf(g, 126, 380, 220, 34, -0.26); leaf(g, 132, 380, 180, 32, 0.34)
    g.fillStyle = '#e8587f'; g.beginPath(); g.moveTo(130, 166); g.bezierCurveTo(56, 160, 66, 70, 84, 34); g.quadraticCurveTo(112, 60, 130, 26); g.quadraticCurveTo(150, 60, 178, 34); g.bezierCurveTo(196, 74, 204, 160, 130, 166); g.fill()
    g.fillStyle = '#ff8ea6'; g.beginPath(); g.moveTo(130, 164); g.bezierCurveTo(88, 140, 92, 74, 130, 26); g.bezierCurveTo(168, 74, 172, 140, 130, 164); g.fill()
    blob(g, 116, 100, 10, 34, 0.12, '#ffb9c4')
  } },
  { size: 0.94, draw: (g) => { // poppy
    stem(g, 128, 380, 150, 250, 126, 120); stem(g, 128, 380, 80, 300, 62, 232, 5); leaf(g, 130, 376, 120, 16, 0.8); leaf(g, 126, 376, 104, 16, -0.95)
    blob(g, 62, 222, 13, 20, 0.2, '#7fb35f')
    for (const [x, y, r, c] of [[92, 104, 0.5, '#e4533f'], [160, 104, -0.5, '#e4533f'], [126, 72, 0, '#f4705a'], [126, 128, 0, '#ff8b70']] as const) blob(g, x, y, 56, 46, r, c)
    blob(g, 126, 102, 20, 17, 0, '#4a3350'); for (let i = 0; i < 12; i++) blob(g, 126 + Math.cos(i * 0.524) * 28, 102 + Math.sin(i * 0.524) * 24, 4, 4, 0, '#6b4a62')
  } },
  { size: 1, draw: (g) => { // bluebell
    leaf(g, 126, 380, 200, 18, -0.36); leaf(g, 130, 380, 170, 18, 0.42)
    stem(g, 128, 380, 120, 120, 200, 62, 7)
    for (const [x, y, s, r] of [[124, 178, 24, 0.35], [146, 128, 25, 0.15], [170, 92, 24, -0.05], [200, 64, 21, -0.25], [132, 226, 20, -0.7]] as const) bell(g, x, y, s, r, '#a9b4ff', '#6c78e6')
  } },
  { size: 1.04, draw: (g) => { // lavender
    for (const [x, top, lean] of [[128, 40, 0], [82, 92, -20], [176, 78, 20]] as const) {
      stem(g, 128, 380, x - lean * 0.3, 260, x + lean, top + 30, 5)
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) blob(g, x + lean * (1 - i * 0.055) + s * (6 + i * 0.9), top + i * 15, 10, 8.5, s * 0.6, (i + (s > 0 ? 1 : 0)) % 2 ? '#a184e0' : '#c4aef4')
      blob(g, x + lean, top - 8, 7, 10, 0, '#d8c8fb')
    }
    leaf(g, 128, 380, 110, 10, -0.5); leaf(g, 128, 380, 110, 10, 0.5)
  } },
  { size: 0.74, draw: (g) => { // forget-me-nots
    for (const [x, y] of [[70, 150], [128, 100], [188, 146], [102, 206], [160, 212], [126, 160]] as const) stem(g, 128, 380, 128, 280, x, y, 5)
    leaf(g, 128, 378, 120, 24, -0.8); leaf(g, 128, 378, 120, 24, 0.8)
    ;([[70, 150], [128, 98], [188, 146], [102, 210], [162, 214], [126, 158]] as const).forEach(([x, y], i) => { bloom(g, x, y, 34, 5, 15, i % 2 ? '#8fc6ff' : '#a9d6ff', '#5f9fe8', 0, i); blob(g, x, y, 8, 8, 0, '#ffe27a') })
  } },
  { size: 1.02, draw: (g) => { // cosmos
    stem(g, 128, 380, 108, 250, 132, 110, 6); stem(g, 122, 300, 170, 260, 202, 218, 5)
    for (const r of [-0.9, -0.5, 0.6, 1]) leaf(g, 124, 330, 92, 6, r)
    bloom(g, 132, 100, 82, 8, 23, '#ffb3d1', '#e572a8', 0.12); blob(g, 132, 100, 17, 16, 0, '#ffcf54')
    bloom(g, 202, 214, 42, 8, 12, '#ffc9de', '#e572a8', 0.12, 0.3); blob(g, 202, 214, 9, 9, 0, '#ffcf54')
  } },
  { size: 0.72, draw: (g) => { // violas, with their little faces
    stem(g, 128, 380, 96, 290, 92, 170, 6); stem(g, 128, 380, 178, 320, 182, 236, 6); leaf(g, 128, 378, 110, 30, -0.9); leaf(g, 128, 378, 110, 30, 0.9)
    for (const [x, y, s] of [[92, 130, 1], [184, 212, 0.78]] as const) {
      blob(g, x - 27 * s, y - 32 * s, 37 * s, 40 * s, -0.3, '#6a4bc0'); blob(g, x + 27 * s, y - 32 * s, 37 * s, 40 * s, 0.3, '#7a5bd0')
      blob(g, x - 38 * s, y + 10 * s, 34 * s, 28 * s, 0.4, '#b79cf2'); blob(g, x + 38 * s, y + 10 * s, 34 * s, 28 * s, -0.4, '#b79cf2')
      blob(g, x, y + 32 * s, 39 * s, 34 * s, 0, '#ffd75e')
      g.strokeStyle = '#4b2f80'; g.lineWidth = 4 * s; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(x + k * 12 * s, y + 10 * s); g.lineTo(x + k * 40 * s, y + 38 * s); g.stroke() }
      blob(g, x, y + 4 * s, 8 * s, 7 * s, 0, '#fff3c0')
    }
  } },
  { size: 0.78, draw: (g) => { // buttercups
    for (const [x, y, s] of [[84, 176, 0.8], [140, 96, 1], [192, 192, 0.72]] as const) {
      stem(g, 128, 380, 128, 270, x, y, 5)
      bloom(g, x, y, 54 * s, 5, 25 * s, '#ffe062', '#f2a92c', 0, x); blob(g, x, y, 13 * s, 12 * s, 0, '#d98f1f'); blob(g, x - 2, y - 3, 7 * s, 6 * s, 0, '#ffd04a')
    }
    leaf(g, 128, 378, 100, 26, -1); leaf(g, 128, 378, 100, 26, 1)
  } },
  { size: 0.86, draw: (g) => { // dandelion clock
    stem(g, 128, 380, 142, 260, 124, 120, 6); leaf(g, 128, 380, 130, 20, -1.05); leaf(g, 128, 380, 130, 20, 1.05); leaf(g, 128, 380, 104, 16, 0.4)
    blob(g, 124, 106, 60, 60, 0, '#eef0fb')
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 66 * Math.sqrt((i + 1) / 46); blob(g, 124 + Math.cos(a) * r, 106 + Math.sin(a) * r, 9, 9, 0, i % 3 ? '#ffffff' : '#dcdff4') }
    blob(g, 124, 106, 9, 9, 0, '#c9b28a')
  } },
  { size: 0.82, draw: (g) => { // lily of the valley
    leaf(g, 122, 380, 250, 46, -0.3); leaf(g, 134, 380, 210, 44, 0.42)
    stem(g, 128, 380, 118, 130, 196, 84, 6)
    for (const [x, y, s] of [[122, 206, 21], [134, 160, 21], [152, 124, 20], [174, 98, 18], [198, 84, 15]] as const) bell(g, x, y, s, 0.1, '#ffffff', '#e3e6f4')
  } },
  { size: 0.66, draw: (g) => { // clover
    stem(g, 128, 380, 112, 280, 122, 160, 7); stem(g, 128, 380, 190, 330, 194, 268, 5)
    for (const [cx, cy] of [[66, 300], [194, 262]] as const) for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57; blob(g, cx + Math.cos(a) * 25, cy + Math.sin(a) * 25, 28, 24, a, '#6fae56'); blob(g, cx + Math.cos(a) * 25, cy + Math.sin(a) * 25, 13, 6, a, '#a8d68a') }
    stem(g, 128, 380, 90, 350, 66, 300, 5)
    for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) { const w = Math.sqrt(1 - ((j - 2.5) / 3.6) ** 2); blob(g, 122 + i * 17 * w, 168 - j * 21, 9, 18, i * 0.22, (i + j) % 2 ? '#f7a8cd' : '#ffd0e4') }
  } },
]

function sheet() {
  const cv = document.createElement('canvas')
  cv.width = W * COLS; cv.height = H * ROWS
  const g = cv.getContext('2d')!
  KINDS.forEach((k, i) => {
    g.save(); g.translate((i % COLS) * W, Math.floor(i / COLS) * H)
    g.beginPath(); g.rect(0, 0, W, H); g.clip()
    // a little margin, so neighbours never bleed into each other when small
    g.translate(W * 0.06, H * 0.06); g.scale(0.88, 0.94)
    k.draw(g); g.restore()
  })
  const t = new THREE.CanvasTexture(cv)
  t.flipY = false
  t.premultiplyAlpha = true
  t.anisotropy = 4
  return t
}

type Circle = { x: number; z: number; r: number }

export function flowers(count: number, blocked: Circle[], r: () => number) {
  const d: number[] = [], s: number[] = []
  const free = (x: number, z: number) => mainD(x, z) > 0.45 && Math.hypot(x, z) < 56 && !blocked.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 0.2)
  for (let guard = 0; d.length < count * 4 && guard < count * 4; guard++) {
    // drifts of one kind with a few guests; half of them hug the path, where you walk
    const a = r() * TAU, R = Math.sqrt(r()) * 55, cx = Math.sin(a) * R, cz = Math.cos(a) * R
    if (guard % 2 && mainD(cx, cz) > 3.2) continue
    const kind = Math.floor(r() * KINDS.length), guest = Math.floor(r() * KINDS.length), n = 6 + Math.floor(r() * 9), wide = 1.1 + r() * 1.7
    for (let i = 0; i < n; i++) {
      const b = r() * TAU, q = Math.sqrt(r()) * wide, x = cx + Math.cos(b) * q, z = cz + Math.sin(b) * q
      if (!free(x, z)) continue
      const k = r() < 0.2 ? guest : kind
      const one = [x, z, r(), k], look = [KINDS[k].size * (0.78 + r() * 0.4), r() < 0.5 ? -1 : 1]
      if (sideD(x, z) < 0.45) continue // the path to the cottage
      d.push(...one)
      s.push(...look)
    }
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(d), 4))
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(s), 2))
  g.instanceCount = d.length / 4
  const map = sheet()
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...U, uSheet: { value: map } }, side: THREE.DoubleSide, ...SOFT_EDGE,
      vertexShader: `${GLSL} attribute vec4 aF; attribute vec2 aS; varying vec2 vUv; varying vec3 vW,vL;
        void main(){
          vec2 p=aF.xy; float t=position.y;
          vec2 cell=vec2(mod(aF.w,${COLS}.),floor(aF.w/${COLS}.));
          vUv=(cell+vec2(position.x+.5,1.-t))/vec2(${COLS}.,${ROWS}.);
          // stand up out of the tall grass, and nod with the same gusts
          float high=aS.x+.34*smoothstep(.45,.8,noise(p*.16+3.));
          // never let one flower fill the screen
          high*=smoothstep(.7,2.4,length(vec3(p.x,terrainH(p)+.6,p.y)-cameraPosition));
          vec2 wd=vec2(.85,.5); float gust=smoothstep(.42,.85,noise(p*.085-wd*uTime*.75));
          vec3 w=vec3(p.x,terrainH(p)-.04,p.y);
          vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
          vec3 up=normalize(vec3(0.,1.15,0.)+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));
          w+=right*position.x*aS.y*min(aS.x,high)*.68+up*t*high;
          vec2 away=p-uPlayer.xz; float near=smoothstep(1.,.2,length(away))*(1.-clamp(uPlayer.y,0.,1.));
          w.xz+=(wd*(.05+.26*gust+.05*sin(uTime*2.+aF.z*30.))+normalize(away+.001)*near*.6)*t*t;
          vW=w; vL=mix(uSunCol,uShade,shadeAt(p))*(.94+.12*fract(aF.z*7.));
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${GLSL} uniform sampler2D uSheet; varying vec2 vUv; varying vec3 vW,vL;
        void main(){
          vec4 s=texture2D(uSheet,vUv);
          float a=(s.a-.45)/max(fwidth(s.a),.001)+.5; if(a<=.02) discard;
          vec3 c=pow(s.rgb/max(s.a,.001),vec3(2.2));
          gl_FragColor=vec4(haze(c*vL+c*uSkyMid*.12,vW),min(a,1.));
          #include <colorspace_fragment> }`,
    }),
  )
  m.frustumCulled = false
  return m
}
