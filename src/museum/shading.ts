import * as THREE from 'three'
import type { Mood } from './moods'

/* World layout, shared by JS (collisions, placement) and GLSL (terrain, grass). */
export const RING = 23.5 // the walk between the two circles of paintings
export const OUTER = 30 // colonnade radius
export const INNER = 14.5 // garden paintings around the tree
export const GATE_Z = 48
export const MAP_HALF = 80
/** The woodworker's cottage beside the way in. `yaw` is where its door faces: back towards the way in. */
export const COTTAGE = { x: 17.5, y: 0.9, z: 37.5, yaw: Math.atan2(-0.95, 0.312) }
const DOOR = { x: COTTAGE.x + Math.sin(COTTAGE.yaw) * 4.6, z: COTTAGE.z + Math.cos(COTTAGE.yaw) * 4.6 }, FORK = { x: 0, z: 41.4 }
export const SUN = new THREE.Vector3(-0.7, 0.62, 0.36).normalize()

const c = (hex = '#fff') => ({ value: new THREE.Color(hex) })

/** Uniform objects are shared by reference, so changing one repaints the whole world. */
/**
 * Smooth edges for cut-out petals. The soft alpha only decides how much of a pixel is covered:
 * it must never reach the canvas, or the page behind would shine through as a pale outline.
 */
export const SOFT_EDGE = {
  alphaToCoverage: true, blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const

export const U = {
  uTime: { value: 0 },
  uSun: { value: SUN },
  uPlayer: { value: new THREE.Vector3() }, // xz = position, y = height above ground
  uFocus: { value: new THREE.Vector2() },
  uMap: { value: null as THREE.Texture | null },
  uNight: { value: 0 },
  uSunCol: c(), uShade: c(), uSkyTop: c(), uSkyMid: c(), uSkyLow: c(),
  uGrassLo: c(), uGrassHi: c(), uPath: c(), uCloudLit: c(), uCloudShade: c(),
  uLush: { value: 1 }, // how much grass to grow, 0 to 1
  uLeaf: { value: Array.from({ length: 12 }, () => new THREE.Color()) },
}

const tmp = new THREE.Color()
/** Ease every colour towards a mood. k = 1 snaps. */
export function applyMood(m: Mood, k: number) {
  const to = (u: { value: THREE.Color }, hex: string) => u.value.lerp(tmp.set(hex), k)
  to(U.uSunCol, m.sun); to(U.uShade, m.shade)
  to(U.uSkyTop, m.skyTop); to(U.uSkyMid, m.skyMid); to(U.uSkyLow, m.skyLow)
  to(U.uGrassLo, m.grassLo); to(U.uGrassHi, m.grassHi); to(U.uPath, m.path)
  to(U.uCloudLit, m.cloudLit); to(U.uCloudShade, m.cloudShade)
  ;[...m.leafA, ...m.leafB, ...m.leafC, ...m.sakura].forEach((hex, i) => U.uLeaf.value[i].lerp(tmp.set(hex), k))
  U.uNight.value += (m.night - U.uNight.value) * k
}

/* ---------- terrain, in JS (must match GLSL below) ---------- */
const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const islandR = (a: number) => 60 + 2.6 * Math.sin(3 * a + 1) + 1.8 * Math.sin(5 * a + 4)
export function terrainH(x: number, z: number) {
  const r = Math.hypot(x, z)
  const lane = 1 - (1 - ss(3, 11, Math.abs(x))) * ss(0, 6, z)
  const k = ss(32.5, 46, r) * lane
  const hills = Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * 0.8 + Math.sin(x * 0.21 + z * 0.17) * 0.35
  const h = 1.7 * Math.exp((-r * r) / 60) + k * (1.5 + hills)
  // level ground for the cottage
  return h + (COTTAGE.y - h) * (1 - ss(6.2, 10.5, Math.hypot(x - COTTAGE.x, z - COTTAGE.z)))
}
/** The side path to the cottage, and the yard it stands in. */
export function sideD(x: number, z: number) {
  const dx = DOOR.x - FORK.x, dz = DOOR.z - FORK.z, t = Math.min(1, Math.max(0, ((x - FORK.x) * dx + (z - FORK.z) * dz) / (dx * dx + dz * dz)))
  return Math.min(Math.hypot(x - FORK.x - dx * t, z - FORK.z - dz * t) - 1.35, Math.hypot(x - COTTAGE.x, z - COTTAGE.z) - 4.7)
}
export const pathD = (x: number, z: number) => Math.min(mainD(x, z), sideD(x, z))
/** The great ring and the way in. Trees and flowers were planted along these before the cottage came. */
export function mainD(x: number, z: number) {
  const r = Math.hypot(x, z)
  const ring = Math.abs(r - RING) - 2.1
  const spoke = Math.max(Math.abs(x) - 1.7, RING - z, z - GATE_Z)
  const pad = Math.hypot(x, z - GATE_Z) - 4
  return Math.min(ring, spoke, pad)
}

export const GLSL = /* glsl */ `
uniform float uTime, uNight;
uniform vec3 uSun, uPlayer, uSunCol, uShade, uSkyTop, uSkyMid, uSkyLow, uGrassLo, uGrassHi, uPath, uCloudLit, uCloudShade;
uniform sampler2D uMap;
uniform vec3 uLeaf[12];
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }
float islandR(float a){ return 60.+2.6*sin(3.*a+1.)+1.8*sin(5.*a+4.); }
float terrainH(vec2 p){
  float r=length(p);
  float lane=1.-(1.-smoothstep(3.,11.,abs(p.x)))*smoothstep(0.,6.,p.y);
  float k=smoothstep(32.5,46.,r)*lane;
  float hills=sin(p.x*.13+1.)*cos(p.y*.11)*.8+sin(p.x*.21+p.y*.17)*.35;
  float h=1.7*exp(-r*r/60.)+k*(1.5+hills);
  return mix(${COTTAGE.y.toFixed(2)},h,smoothstep(6.2,10.5,length(p-vec2(${COTTAGE.x.toFixed(2)},${COTTAGE.z.toFixed(2)}))));
}
float pathD(vec2 p){
  float r=length(p);
  float ring=abs(r-${RING.toFixed(1)})-2.1;
  float spoke=max(max(abs(p.x)-1.7,${RING.toFixed(1)}-p.y),p.y-${GATE_Z.toFixed(1)});
  float pad=length(p-vec2(0.,${GATE_Z.toFixed(1)}))-4.;
  vec2 f=vec2(${FORK.x.toFixed(2)},${FORK.z.toFixed(2)}), q=vec2(${DOOR.x.toFixed(3)},${DOOR.z.toFixed(3)})-f;
  float side=min(length(p-f-q*clamp(dot(p-f,q)/dot(q,q),0.,1.))-1.35,length(p-vec2(${COTTAGE.x.toFixed(2)},${COTTAGE.z.toFixed(2)}))-4.7);
  return min(side,min(ring,min(spoke,pad)));
}
// worn stone path: big soft slabs with grassy seams
vec3 slabs(vec2 p, vec3 gc){
  vec2 q=p*.62; vec2 id=floor(q); float best=9.,second=9.; float hid=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); vec2 o=c+.5+(vec2(hash(c),hash(c+5.))-.5)*.62;
    float d=length(q-o); if(d<best){second=best;best=d;hid=hash(c+2.);}else if(d<second)second=d; }
  vec3 pc=uPath*(.93+.12*hid);
  return mix(mix(uPath*.8,gc,.35),pc,smoothstep(.03,.13,second-best));
}
float shadeAt(vec2 p){
  float s=texture2D(uMap,(p+${MAP_HALF.toFixed(1)})/${(MAP_HALF * 2).toFixed(1)}).g;
  float b=smoothstep(.55,.18,length((p-uPlayer.xz)*vec2(1.,1.15)))*(1.-clamp(uPlayer.y*.5,0.,.7));
  return max(smoothstep(.12,.75,s)*.92,b*.85);
}
vec3 grassCol(vec2 p){
  float n=noise(p*.07)*.65+noise(p*.31+7.)*.35;
  return mix(uGrassLo,uGrassHi,smoothstep(.22,.78,n));
}
vec3 skyBase(vec3 d){
  vec3 col=mix(uSkyLow,uSkyMid,smoothstep(-.04,.24,d.y));
  col=mix(col,uSkyTop,smoothstep(.12,.8,d.y));
  float s=max(dot(d,uSun),0.);
  return col+uSunCol*(pow(s,5.)*.10+pow(s,40.)*.16)*(1.-uNight*.6);
}
vec3 haze(vec3 col, vec3 wp){
  vec3 v=wp-cameraPosition; float dist=length(v);
  vec3 d=v/dist; d.y=max(d.y,.0);
  return mix(col,skyBase(d),smoothstep(28.,240.,dist)*.86);
}
vec3 paint(vec3 base, vec3 N, vec3 V, float shd){
  float d=dot(N,uSun);
  float lit=smoothstep(-.06,.14,d)*(1.-shd);
  // shadows keep some form: cool sky from above, warm bounce from the grass below
  vec3 dark=uShade*(1.02+.16*dot(N,normalize(vec3(.75,.35,-.5))))+uSunCol*uGrassHi*.13*(.5-.5*N.y);
  vec3 col=base*mix(dark,uSunCol,lit);
  col*=1.+.07*smoothstep(.5,.62,d)*(1.-shd);
  col+=base*uSkyMid*.12*(N.y*.5+.5);
  float rim=pow(1.-max(dot(N,V),0.),3.5);
  return col+uSunCol*base*rim*.4*(.35+.65*lit);
}`

/** Flat-colour painterly material. Colours come from vertex colours; works instanced too. */
export function paintMaterial(o: { glow?: number; map?: boolean; side?: THREE.Side; cast?: boolean; lift?: number; bark?: boolean } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    side: o.side ?? THREE.FrontSide,
    uniforms: { ...U, uGlow: { value: o.glow ?? 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN, vW, vC;
      void main(){
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=modelMatrix*instanceMatrix;
        #endif
        vec4 w=m*vec4(position,1.);
        vW=w.xyz; vC=color; vN=normalize(mat3(m)*normal);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL}
      uniform float uGlow; varying vec3 vN, vW, vC;
      void main(){
        vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
        vec3 V=normalize(cameraPosition-vW);
        vec3 base=vC*(.97+.06*noise(vW.xz*2.+vW.y*3.));
        ${o.bark ? '// cherry bark: glossy bands with pale level flecks\n        base*=.86+.26*noise(vec2((vW.x-vW.z)*1.1,vW.y*5.)); base*=1.+.55*smoothstep(.74,.88,noise(vec2((vW.x+vW.z)*4.,vW.y*13.)))*smoothstep(7.5,4.5,vW.y);' : ''}
        float shd=${o.cast ? 'shadeAt(vW.xz)*smoothstep(1.6,.1,vW.y-terrainH(vW.xz))' : '0.'};
        vec3 col=paint(base,N,V,shd);
        col=mix(col,base*mix(vec3(1.),uSunCol,.6)*(.86+.16*max(N.y,0.)+.1*dot(N,uSun)),${(o.lift ?? 0).toFixed(2)});
        col=mix(col,vC*1.25,uGlow*(.45+.55*uNight));
        gl_FragColor=vec4(haze(col,vW),1.);
        #include <colorspace_fragment>
      }`,
  })
}
