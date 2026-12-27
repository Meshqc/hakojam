import * as THREE from 'three'
import { picture } from '../catalog'
import { getCover, ogImage } from '../github'
import type { Project } from '../types'
import { GLSL, U, paintMaterial } from './shading'
import { PAINT_H, PAINT_W, type Spot, merge, part } from './world'

const TW = 1024, TH = 640

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => (i.naturalWidth < 300 || i.naturalHeight < 150 ? no(new Error('too small')) : ok(i))
    i.onerror = no
    i.src = src
  })
}

// same screenshots as the feed, from the host that allows use in WebGL
const siteShot = (url: string) => `https://s0.wp.com/mshots/v1/${encodeURIComponent(url)}?w=1200&h=750`

/** A real picture of the product: its own cover, else a screenshot of its site, else GitHub's card. */
async function findPicture(p: Project, stale: () => boolean) {
  const ours = !p.cover && picture(p, 'card')
  if (ours) try { return await loadImage(ours) } catch { /* not there: look further */ }
  const src = p.cover ?? (await getCover(p.id).catch(() => null))
  if (src)
    try {
      const img = await loadImage(src)
      if (img.naturalWidth / img.naturalHeight < 2.6) return img // wider than that is a banner, not a product
    } catch { /* host won't share it with a canvas */ }
  if (p.homepage)
    for (let i = 0; i < 4 && !stale(); i++) {
      try {
        const shot = await loadImage(siteShot(p.homepage) + (i ? `&r=${i}` : ''))
        if (shot.naturalWidth > 400) return shot // 400px wide = "still taking the picture"
      } catch { break }
      await new Promise((r) => setTimeout(r, 3500))
    }
  return loadImage(ogImage(p.id))
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  const g = cv.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  draw(g)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Fill the canvas; very tall or very wide pictures sit whole on a soft blurred backdrop instead of being cropped. */
function drawPicture(g: CanvasRenderingContext2D, img: HTMLImageElement) {
  const a = img.naturalWidth / img.naturalHeight, A = TW / TH
  const fit = (k: number, top = 0.5) => {
    const w = img.naturalWidth * k, h = img.naturalHeight * k
    g.drawImage(img, (TW - w) / 2, (TH - h) * top, w, h)
  }
  const cover = Math.max(TW / img.naturalWidth, TH / img.naturalHeight), contain = Math.min(TW / img.naturalWidth, TH / img.naturalHeight)
  if (a > A * 0.72 && a < A * 1.22) return fit(cover, 0.12)
  const s = document.createElement('canvas')
  s.width = 5; s.height = 4
  const sg = s.getContext('2d')!
  sg.fillStyle = '#efe9f7'; sg.fillRect(0, 0, 5, 4)
  sg.imageSmoothingQuality = 'high'
  sg.drawImage(img, 0, 0, 5, 4)
  g.drawImage(s, 0, 0, TW, TH)
  g.fillStyle = 'rgba(255,250,242,.28)'; g.fillRect(0, 0, TW, TH)
  fit(contain * (a < 1 ? 0.92 : 0.96))
}

/** When a project has no usable picture, paint its name on a soft canvas. */
function drawTitle(g: CanvasRenderingContext2D, p: Project) {
  const f = g.createLinearGradient(0, 0, TW, TH)
  f.addColorStop(0, '#7e6bea'); f.addColorStop(0.55, '#c57ae0'); f.addColorStop(1, '#ff9c9c')
  g.fillStyle = f; g.fillRect(0, 0, TW, TH)
  g.fillStyle = '#fff'; g.textAlign = 'center'
  g.font = '600 96px Georgia, serif'
  while (g.measureText(p.name).width > TW - 120) g.font = g.font.replace(/\d+px/, (m) => parseInt(m) - 6 + 'px')
  g.fillText(p.name, TW / 2, TH / 2 + 24)
}

export type Painting = {
  group: THREE.Group
  picture: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  plate: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  spot: Spot
  project: Project | null
  near: number
}

function frameGeo() {
  const rect = (w: number, h: number, r: number, path: THREE.Shape | THREE.Path) => {
    const x = -w / 2, y = -h / 2
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r)
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r)
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y)
    return path
  }
  const ringOf = (grow: number, hole: number, depth: number, z: number, color: string, bevel: number) => {
    const s = rect(PAINT_W + grow * 2, PAINT_H + grow * 2, 0.14, new THREE.Shape()) as THREE.Shape
    s.holes.push(rect(PAINT_W + hole * 2, PAINT_H + hole * 2, 0.05, new THREE.Path()))
    return part(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }), color, (m) => m.makeTranslation(0, 0, z))
  }
  return merge([
    ringOf(0.27, 0.1, 0.13, -0.08, '#e9b959', 0.045),
    ringOf(0.12, 0.0, 0.04, -0.02, '#fff8ea', 0.012),
    part(new THREE.BoxGeometry(PAINT_W + 0.4, PAINT_H + 0.4, 0.05), '#f3e6cf', (m) => m.makeTranslation(0, 0, -0.1)),
    // the stretcher bars you see from behind
    ...[-1, 0, 1].map((k) => part(new THREE.BoxGeometry(0.2, PAINT_H + 0.3, 0.08), '#cfa07a', (m) => m.makeTranslation(k * (PAINT_W / 2 - 0.05), 0, -0.15))),
    ...[-1, 0, 1].map((k) => part(new THREE.BoxGeometry(PAINT_W + 0.3, 0.2, 0.08), '#d9ad86', (m) => m.makeTranslation(0, k * (PAINT_H / 2 - 0.05), -0.16))),
  ])
}

export function buildPaintings(scene: THREE.Scene, spots: Spot[]) {
  const frame = frameGeo(), frameMat = paintMaterial({ lift: 0.72 })
  const plane = new THREE.PlaneGeometry(PAINT_W, PAINT_H), plateGeo = new THREE.PlaneGeometry(2.2, 0.5)
  const backing = part(new THREE.BoxGeometry(2.2, 0.5, 0.05), '#fff6e6')
  const blank = canvasTexture(4, 4, (g) => { g.fillStyle = '#f3e9dc'; g.fillRect(0, 0, 4, 4) })
  const paintings: Painting[] = spots.map((spot) => {
    const group = new THREE.Group()
    group.position.copy(spot.pos)
    group.rotation.y = spot.yaw
    const picture = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({
        uniforms: { ...U, uPic: { value: blank }, uShow: { value: 0 }, uNear: { value: 0 }, uSeed: { value: spot.pos.x * 0.37 + spot.pos.z } },
        vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${GLSL} uniform sampler2D uPic; uniform float uShow,uNear,uSeed; varying vec2 vUv; varying vec3 vW;
          void main(){
            // the picture blooms in like wet paint, then stays crisp
            float n=fbm(vUv*vec2(6.,4.)+uSeed); float k=smoothstep(n-.12,n+.12,uShow*1.35-.15);
            vec2 uv=vUv+(vec2(noise(vUv*9.+uSeed),noise(vUv*9.-uSeed))-.5)*.05*(1.-uShow);
            vec3 pic=texture2D(uPic,uv).rgb;
            vec3 canvas=vec3(.92,.86,.76)*(.95+.08*noise(vUv*vec2(260.,170.)));
            vec3 col=mix(canvas,pic,k);
            // a touch of the garden's light on the varnish, clearing as you come close
            vec3 light=mix(uSunCol,uSkyMid,.35);
            col*=mix(mix(vec3(1.),light,.45),vec3(1.),uNear);
            float sweep=fract(uTime*.09+uSeed*.13)*2.6-.8; float s=vUv.x+vUv.y*.45;
            col+=.13*smoothstep(.12,.0,abs(s-sweep))*(1.-uNear);
            gl_FragColor=vec4(haze(col,vW),1.);
            #include <colorspace_fragment>
          }`,
      }),
    )
    picture.position.z = 0.0
    const plate = new THREE.Mesh(plateGeo, new THREE.MeshBasicMaterial({ toneMapped: false }))
    plate.position.set(0, -PAINT_H / 2 - 0.68, 0.04)
    const back = new THREE.Mesh(backing, frameMat)
    back.position.set(0, -PAINT_H / 2 - 0.68, 0)
    group.add(new THREE.Mesh(frame, frameMat), picture, plate, back)
    group.visible = false
    scene.add(group)
    return { group, picture, plate, spot, project: null, near: 0 }
  })

  let hanging = 0
  /** Re-hang the whole collection. */
  function hang(projects: Project[]) {
    const mine = ++hanging
    paintings.forEach((pt, i) => {
      const p = projects[i] ?? null
      pt.project = p
      pt.group.visible = !!p
      const u = pt.picture.material.uniforms
      u.uShow.value = 0
      if (!p) return
      const old = pt.plate.material.map
      pt.plate.material.map = canvasTexture(660, 150, (g) => {
        g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 660, 150)
        g.strokeStyle = '#e2b45c'; g.lineWidth = 4; g.strokeRect(9, 9, 642, 132)
        g.textAlign = 'center'; g.fillStyle = '#4a3a55'
        g.font = '600 50px "Iowan Old Style", Palatino, Georgia, serif'
        let n = p.name
        while (g.measureText(n).width > 570) n = n.slice(0, -2).trimEnd() + (n.endsWith('…') ? '' : '…').replace(/……/, '…')
        g.fillText(n, 330, 74)
        g.fillStyle = '#9a8797'; g.font = '500 29px ui-sans-serif, -apple-system, sans-serif'
        g.fillText(p.owner.slice(0, 32), 330, 116)
      })
      pt.plate.material.needsUpdate = true
      old?.dispose()
      // nearest to the entrance first, a few at a time
      setTimeout(async () => {
        if (mine !== hanging) return
        let tex: THREE.Texture
        try {
          const img = await findPicture(p, () => mine !== hanging)
          tex = canvasTexture(TW, TH, (g) => drawPicture(g, img))
        } catch {
          tex = canvasTexture(TW, TH, (g) => drawTitle(g, p))
        }
        if (mine !== hanging) return tex.dispose()
        const prev = u.uPic.value as THREE.Texture
        u.uPic.value = tex
        if (prev !== blank) prev.dispose()
        u.uShow.value = 0.001 // engine eases this to 1
      }, i * 110)
    })
  }
  return { paintings, hang, stop: () => { hanging++ } }
}
