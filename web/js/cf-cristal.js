/* LPPS v4 · taller de cristal: lo que comparten las escenas 3D de /como-funciona/ y /nosotros/.
   Material facetado propio (sin transmisión: barato), lobo extruido del logo, bloques con cantos a 45°, letreros y brillos.
   Todo el color se trabaja en sRGB directo: sin gestión de color ni mapeo de tonos, para clavar los azules de la marca. */
import * as THREE from 'three';
import { CARAS } from './lobo-paths.js';
export { THREE };
THREE.ColorManagement.enabled = false;

export const raiz = document.documentElement.dataset.raiz || './';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mezcla = (a, b, k) => a + (b - a) * k;
export const tramo = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const sale = (k) => 1 - Math.pow(1 - clamp(k), 4);                       // ease-out fuerte
export const rebote = (k) => { k = clamp(k); return 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); }; // back.out
export const azar = (n) => { let s = n >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const C = { noche: 0x040B1A, noche2: 0x0B1A36, lobo: 0x20508E, vivo: 0x2F74CF, cian: 0x5BC4E2, blanco: 0xEDF2FA, gris: 0x55688A, sombra: 0x14294D };

export function webgl() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (_) { return false; } }
export function crearRenderer(canvas, dprMax = 1.75) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, dprMax)); r.setClearColor(0x000000, 0);
  return r;
}
const cargador = new THREE.TextureLoader();
export const textura = (ruta) => new Promise((ok, mal) => cargador.load(`${raiz}img/${ruta}`, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, mal));

// ---------- el estudio: tiras de luz que se reflejan en las facetas ----------
export const GLSL_LUZ = /* glsl */`
float az1(float n){return fract(sin(n*127.1)*43758.5453);}
vec2 az2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec3 estudio(vec3 r){
  vec3 c=mix(vec3(.012,.035,.10),vec3(.07,.20,.44),smoothstep(-.7,.9,r.y));
  float t1=smoothstep(.16,.02,abs(r.x*.8+r.y*.6-.62));
  float t2=smoothstep(.10,.01,abs(r.x*.85-r.y*.3+.70));
  float t3=smoothstep(.09,.01,abs(r.y+.62));
  c+=vec3(.93,.97,1.)*t1*.95+vec3(.36,.77,.89)*t2*.8+vec3(.18,.45,.81)*t3*.8;
  return c;}
`;
const VS = /* glsl */`
varying vec3 vL; varying vec3 vNL; varying vec3 vN; varying vec3 vV;
void main(){ vL=position; vNL=normal; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`;
const FS = /* glsl */`
uniform vec3 uA; uniform vec3 uB; uniform float uCelda; uniform float uTalla; uniform float uEnc; uniform float uOpac; uniform float uEmis; uniform float uFilo; uniform mat3 normalMatrix;
varying vec3 vL; varying vec3 vNL; varying vec3 vN; varying vec3 vV;
${GLSL_LUZ}
void main(){
  vec3 an=abs(vNL); vec2 q= an.z>.55 ? vL.xy : (an.x>an.y ? vL.zy : vL.xz);
  vec2 g=q/uCelda, ip=floor(g), fp=fract(g); float d1=9., d2=9.; vec2 id=vec2(0.); vec2 m1,m2;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 b=vec2(float(i),float(j)); vec2 r=b+az2(ip+b)*.9-fp; float d=dot(r,r);
    if(d<d1){d2=d1;m2=m1;d1=d;m1=r;id=ip+b;} else if(d<d2){d2=d;m2=r;} }
  float borde=dot(.5*(m1+m2),normalize(m2-m1+1e-5));
  vec2 az=az2(id+3.7)-.5; vec3 nl=normalize(vNL+uTalla*(an.z>.55?vec3(az,0.):(an.x>an.y?vec3(0.,az.y,az.x):vec3(az.x,0.,az.y))));
  vec3 n=normalize(normalMatrix*nl); vec3 v=normalize(vV); if(dot(n,v)<0.) n=-n;
  float tono=az1(id.x*3.1+id.y*7.7+floor(an.x*2.+an.y*4.));
  float lamb=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.);
  vec3 base=mix(uA,uB,clamp(tono*.55+lamb*.6-.1,0.,1.));
  vec3 refl=estudio(reflect(-v,n)); float fr=pow(1.-clamp(dot(n,v),0.,1.),2.6);
  vec3 col=base*(.42+.75*lamb)+refl*(.24+.85*fr);
  col+=mix(uB,vec3(.93,.97,1.),.5)*smoothstep(.035,.0,borde)*uFilo*(.25+.75*lamb);
  col+=uB*uEmis; 
  vec3 ap=vec3(dot(col,vec3(.3,.5,.2)))*vec3(.42,.52,.72)*.62;
  col=mix(ap,col,uEnc);
  gl_FragColor=vec4(col,uOpac);
}`;
export function cristal(a = C.lobo, b = C.vivo, o = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: (o.opac ?? 1) < 1, depthWrite: (o.opac ?? 1) >= 1 || !!o.escribe, side: o.lados || THREE.FrontSide,
    uniforms: { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uCelda: { value: o.celda ?? 0.35 }, uTalla: { value: o.talla ?? 0.35 }, uEnc: { value: o.enc ?? 1 }, uOpac: { value: o.opac ?? 1 }, uEmis: { value: o.emis ?? 0 }, uFilo: { value: o.filo ?? 0.5 } },
  });
}

// ---------- geometría ----------
const extruir = (forma, fondo, bisel, extra = {}) => {
  const g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(0.001, fondo - bisel * 2), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 1, curveSegments: 10, ...extra });
  g.translate(0, 0, -Math.max(0.001, fondo - bisel * 2) / 2); return g;
};
// rectángulo con las cuatro esquinas cortadas a 45°
export function formaBloque(w, h, c) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath(); return s;
}
export const geoBloque = (w, h, d, corte = 0.06, bisel = 0.03) => extruir(formaBloque(w, h, corte), d, bisel);
export const geoForma = (pts, d, bisel = 0.03, huecos = []) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  huecos.forEach((h) => s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))))); return extruir(s, d, bisel);
};
export const poli = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (i / n) * Math.PI * 2) * r, Math.sin(a0 + (i / n) * Math.PI * 2) * r]);
export const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

// lobo del logo en volumen: alto 2, tres caras a distinta profundidad (el morro mira a la derecha)
const dentro = (p, pol) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) if ((pol[i][1] > p[1]) !== (pol[j][1] > p[1]) && p[0] < ((pol[j][0] - pol[i][0]) * (p[1] - pol[i][1])) / (pol[j][1] - pol[i][1]) + pol[i][0]) c = !c; return c; };
export function lobo({ enc = 1, fondo = 0.42 } = {}) {
  const g = new THREE.Group(), k = 2 / 241; g.mats = [];
  const estilo = { '#20508e': [0x173f7c, 0x3a86e4, fondo, 0], '#edf2fa': [0xb4c8e6, 0xffffff, fondo + 0.12, 0], '#5bc4e2': [0x2f8fc0, 0x8fe2f7, fondo + 0.06, 0.12] };
  CARAS.forEach((c) => {
    const subs = [...c.d.matchAll(/M([^MZ]*)Z?/g)].map((m) => { const n = (m[1].match(/-?\d+\.?\d*/g) || []).map(Number), p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([(n[i] - 199.5) * k, -(n[i + 1] - 199.5) * k]); return p; }).filter((p) => p.length > 2);
    const [a, b, prof, emis] = estilo[c.c]; const m = cristal(a, b, { celda: 0.30, talla: 0.62, enc, emis, filo: 0.75 }); g.mats.push(m);
    const formas = []; const nivel = subs.map((s, i) => subs.filter((o, j) => j !== i && dentro(s[0], o)).length);
    subs.forEach((s, i) => { if (nivel[i] % 2) return; const f = new THREE.Shape(s.map(([x, y]) => new THREE.Vector2(x, y))); subs.forEach((h, j) => { if (nivel[j] % 2 && dentro(h[0], s)) f.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); }); formas.push(f); });
    g.add(new THREE.Mesh(extruir(formas, prof, 0.018), m));
  });
  g.enciende = (v) => g.mats.forEach((m) => { m.uniforms.uEnc.value = v; });
  return g;
}

// ---------- brillo (halo aditivo) ----------
let texHalo = null;
export function halo(color = C.vivo, tam = 3, fuerza = 0.8) {
  if (!texHalo) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.18, 0.62], [0.42, 0.24], [0.7, 0.06], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); texHalo = new THREE.CanvasTexture(c); texHalo.colorSpace = THREE.NoColorSpace; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color, transparent: true, opacity: fuerza, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(tam); return s;
}

// ---------- letreros y pantallas dibujadas en lienzo ----------
export function pantalla(w, h, dibuja, px = 256) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const x = c.getContext('2d'); x.scale(px, px); dibuja(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  m.redibuja = (f = dibuja) => { x.save(); x.clearRect(0, 0, w, h); f(x, w, h); x.restore(); t.needsUpdate = true; };
  return m;
}
export const css = (n, a = 1) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
// escribe a tamaño real y encoge después: con letra de menos de 1 px los anchos se redondean y las letras se pisan
export const escribe = (x, txt, X, Y, tam, { peso = 700, ancho = 'normal', alinea = 'left', base = 'alphabetic', esp = 0, max = 0 } = {}) => {
  x.save(); x.translate(X, Y); x.scale(0.01, 0.01); x.font = `${peso} ${tam * 100}px "Mona Sans", sans-serif`; try { x.fontStretch = ancho; x.letterSpacing = `${esp * tam * 100}px`; } catch (_) {}
  x.textAlign = alinea; x.textBaseline = base; max ? x.fillText(txt, 0, 0, max * 100) : x.fillText(txt, 0, 0); x.restore();
};
export function camino(x, X, Y, w, h, c) { x.beginPath(); x.moveTo(X + c, Y); x.lineTo(X + w - c, Y); x.lineTo(X + w, Y + c); x.lineTo(X + w, Y + h - c); x.lineTo(X + w - c, Y + h); x.lineTo(X + c, Y + h); x.lineTo(X, Y + h - c); x.lineTo(X, Y + c); x.closePath(); }

// haz de luz con grosor que se dibuja (uDib) y por el que viajan pulsos
export function haz(curva, radio, color, { seg = 160, lados = 14 } = {}) {
  const u = { uDib: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) }, uK: { value: 1 } };
  const VS2 = 'varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){vU=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}';
  const FSn = 'uniform float uDib,uT,uK;uniform vec3 uCol;varying vec2 vU;varying vec3 vN;varying vec3 vV;void main(){if(vU.x>uDib)discard;float f=clamp(dot(normalize(vN),vV),0.,1.);float cab=smoothstep(.05,0.,uDib-vU.x)*step(uDib,.999);float p=pow(.5+.5*sin(vU.x*70.-uT*5.),10.);vec3 c=mix(uCol,vec3(1.),pow(f,3.)*.75+cab*.5+p*.3);gl_FragColor=vec4(c,(.55+.45*f)*uK);}';
  const FSg = 'uniform float uDib,uT,uK;uniform vec3 uCol;varying vec2 vU;varying vec3 vN;varying vec3 vV;void main(){if(vU.x>uDib)discard;float f=clamp(dot(normalize(vN),vV),0.,1.);float d=uDib-vU.x;float cab=smoothstep(.09,.02,d)*step(uDib,.999);float fin=uDib<.999?smoothstep(0.,.03,d):1.;float p=pow(.5+.5*sin(vU.x*70.-uT*5.),6.);vec3 c=uCol*pow(max(f-.12,0.)/.88,2.8)*(.36+cab*.5+p*.16)*uK*fin;float a=max(max(c.r,max(c.g,c.b)),.001);gl_FragColor=vec4(c/a,min(a,1.));}';
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, seg, radio, lados), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS2, fragmentShader: FSn, transparent: true })));
  const b = new THREE.Mesh(new THREE.TubeGeometry(curva, seg, radio * 5.5, lados), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS2, fragmentShader: FSg, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); b.renderOrder = 5; g.add(b);
  g.u = u; g.curva = curva; return g;
}

// ---------- la web en esquirlas: Delaunay más denso alrededor del golpe, cada triángulo con su grosor ----------
function delaunay(P) {
  const n = P.length, Q = [...P, [-60, -40], [60, -40], [0, 80]]; let T = [[n, n + 1, n + 2]];
  const circ = (t) => { const [a, b, c] = t.map((i) => Q[i]); const D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])) || 1e-12, A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, K = c[0] ** 2 + c[1] ** 2; const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + K * (a[1] - b[1])) / D, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + K * (b[0] - a[0])) / D; return [x, y, (a[0] - x) ** 2 + (a[1] - y) ** 2]; };
  T = T.map((t) => ({ t, c: circ(t) }));
  for (let i = 0; i < n; i++) {
    const [px, py] = Q[i], malos = [], bien = []; T.forEach((o) => ((px - o.c[0]) ** 2 + (py - o.c[1]) ** 2 < o.c[2] ? malos : bien).push(o));
    const ar = new Map(); malos.forEach(({ t }) => [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(([a, b]) => { const k = a < b ? `${a},${b}` : `${b},${a}`; ar.set(k, ar.has(k) ? null : [a, b]); }));
    ar.forEach((e) => { if (e) { const t = [e[0], e[1], i]; bien.push({ t, c: circ(t) }); } }); T = bien;
  }
  return T.map((o) => o.t).filter((t) => t.every((i) => i < n));
}
export const GOLPE = [0.35, 0.12];
export function geoEsquirlas({ W = 3.2, H = 2, grosor = 0.07, anillos = 8, semilla = 7, cortes = [] } = {}) {
  const r = azar(semilla), P = [], hx = W / 2, hy = H / 2;
  const bord = 9; for (let i = 0; i <= bord; i++) { const x = -hx + (W * i) / bord; P.push([x, -hy], [x, hy]); }
  for (let i = 1; i < 6; i++) { const y = -hy + (H * i) / 6; P.push([-hx, y], [hx, y]); }
  P.push(GOLPE);
  for (let a = 1; a <= anillos; a++) { const rad = 0.13 * Math.pow(a, 1.42), m = 9 + a * 3; for (let i = 0; i < m; i++) { const an = ((i + (a % 2) * 0.5 + (r() - 0.5) * 0.55) / m) * Math.PI * 2, R = rad * (0.88 + r() * 0.24), x = GOLPE[0] + Math.cos(an) * R, y = GOLPE[1] + Math.sin(an) * R; if (Math.abs(x) < hx - 0.07 && Math.abs(y) < hy - 0.07 && !cortes.some((c) => Math.abs(y - c) < 0.085)) P.push([x, y]); } }
  cortes.forEach((c) => { for (let i = 1; i < 18; i++) P.push([-hx + (W * i) / 18, c]); if (!P.some(([x, y]) => x === -hx && Math.abs(y - c) < 0.03)) P.push([-hx, c], [hx, c]); }); // líneas por las que la lámina se parte limpia
  const T = delaunay(P.map(([x, y]) => [x + (Math.abs(x) < hx ? (r() - 0.5) * 1e-4 : 0), y]));
  const pos = [], nor = [], cen = [], alea = [], bar = [], cara = [], tam = []; const z = grosor / 2;
  const orden = T.map((t, i) => [i, t.reduce((a, k) => a + P[k][0], 0)]).sort((a, b) => a[1] - b[1]); const rango = []; orden.forEach(([i], k) => { rango[i] = k / T.length; });
  T.forEach((t, it) => {
    let p = t.map((i) => P[i]); const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
    if (Math.abs(area) < 1e-5) return; if (area < 0) p = [p[0], p[2], p[1]];
    const cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3, s = Math.max(Math.sqrt(Math.abs(area) / 2), 0.62 * Math.max(...p.map(([x, y]) => Math.hypot(x - cx, y - cy)))), a = [clamp(rango[it] + (r() - 0.5) * 0.05), r(), r(), r()];
    const L = p.map(([x, y]) => [x - cx, y - cy]);
    const v = (q, zz, n, b, c) => { pos.push(q[0], q[1], zz); nor.push(...n); cen.push(cx, cy); alea.push(...a); bar.push(...b); cara.push(c); tam.push(s); };
    const B = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    [0, 1, 2].forEach((i) => v(L[i], z, [0, 0, 1], B[i], 1)); [0, 2, 1].forEach((i) => v(L[i], -z, [0, 0, -1], B[i], -1));
    for (let i = 0; i < 3; i++) { const q = L[i], w = L[(i + 1) % 3], ex = w[0] - q[0], ey = w[1] - q[1], l = Math.hypot(ex, ey), n = [ey / l, -ex / l, 0]; [[q, -z], [w, -z], [w, z], [q, -z], [w, z], [q, z]].forEach(([e, zz]) => v(e, zz, n, [1, 1, 1], 0)); }
  });
  const g = new THREE.BufferGeometry(); const at = (n, arr, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(arr, k));
  at('position', pos, 3); at('normal', nor, 3); at('aC', cen, 2); at('aR', alea, 4); at('aBar', bar, 3); at('aCara', cara, 1); at('aTam', tam, 1); g.cuantas = tam.length / 24;
  return g;
}

// ---------- objetos que salen en las dos páginas ----------
export function objHosting() {
  const g = new THREE.Group(); g.leds = [];
  for (let i = 0; i < 3; i++) {
    const b = malla(geoBloque(1.02, 0.2, 0.62, 0.05, 0.025), cristal(0x1a4684, 0x4b95ea, { celda: 0.28, talla: 0.3, filo: 0.6 }), 0, (i - 1) * 0.235, 0); g.add(b);
    g.add(malla(new THREE.PlaneGeometry(0.42, 0.035), new THREE.MeshBasicMaterial({ color: 0x0a2350 }), -0.2, (i - 1) * 0.235, 0.314));
    for (let j = 0; j < 3; j++) { const l = malla(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ color: j ? C.cian : C.blanco }), 0.18 + j * 0.095, (i - 1) * 0.235, 0.315); l.rotation.z = Math.PI / 4; g.add(l); g.leds.push(l); }
  }
  g.late = (t) => g.leds.forEach((l, i) => l.scale.setScalar(0.55 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (2 + (i % 4) * 0.7) + i * 1.9), 2)));
  return g;
}
export function objDominio(texto = 'tudominio.es') {
  const g = new THREE.Group(); g.add(malla(geoBloque(1.5, 0.42, 0.26, 0.1, 0.035), cristal(0x2f8fc0, 0x8fe2f7, { celda: 0.3, talla: 0.28, filo: 0.6 })));
  g.add(malla(geoBloque(1.32, 0.27, 0.05, 0.06, 0.01), cristal(0x071a3c, 0x0f2f63, { celda: 0.9, talla: 0.05, filo: 0 }), 0, 0, 0.13));
  const p = pantalla(1.3, 0.26, (x, w, h) => { x.fillStyle = css(C.cian); x.save(); x.translate(0.12, h / 2); x.rotate(Math.PI / 4); x.fillRect(-0.03, -0.03, 0.06, 0.06); x.restore(); x.fillStyle = css(C.blanco); escribe(x, texto, 0.22, h / 2 + 0.008, 0.155, { peso: 650, base: 'middle' }); }, 420); p.position.z = 0.161; g.add(p);
  return g;
}
export function objLlave() {
  const m = cristal(0x8fb4e0, 0xffffff, { celda: 0.12, talla: 0.55, emis: 0.12, filo: 0.8 }), g = new THREE.Group();
  g.add(malla(geoForma(poli(6, 0.3, 0), 0.13, 0.03, [poli(6, 0.14, 0)]), m, -0.52, 0, 0));
  g.add(malla(geoForma([[-0.24, 0.05], [-0.24, -0.05], [0.26, -0.05], [0.26, -0.2], [0.37, -0.2], [0.37, -0.05], [0.46, -0.05], [0.46, -0.26], [0.6, -0.26], [0.6, -0.05], [0.66, -0.05], [0.72, 0], [0.66, 0.05]], 0.1, 0.016), m)); return g;
}
export function marcoWeb(tex, w = 1.6) {
  const h = w / 1.6, g = new THREE.Group(); g.add(malla(geoBloque(w + 0.1, h + 0.1, 0.12, 0.06, 0.03), cristal(0x20508E, 0x5BC4E2, { celda: 0.3, talla: 0.3, filo: 0.7 })));
  g.pant = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }), 0, 0, 0.063); g.add(g.pant); return g;
}

// ---------- bucle con pausa fuera de pantalla ----------
export function bucle(el, pinta) {
  let vivo = false, visto = false, t0 = performance.now(), t = 0;
  const paso = (a) => { if (!visto) { vivo = false; return; } const dt = clamp((a - t0) / 1000, 0, 0.05); t0 = a; t += dt; pinta(t, dt); requestAnimationFrame(paso); };
  new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !vivo) { vivo = true; t0 = performance.now(); requestAnimationFrame(paso); } }, { rootMargin: '80px' }).observe(el);
}
