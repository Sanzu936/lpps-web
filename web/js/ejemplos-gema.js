/* LPPS v4 · /ejemplos/ · el brillante que baja con el scroll y refracta las capturas (am-webgl-12).
   Un solo lienzo pegado (sticky) dentro de la escena. Las capturas se dibujan en el mismo lienzo
   como planos alineados con su marco del DOM. El diamante no es una malla: es una talla brillante
   de 57 facetas definida por planos, y el shader sigue el rayo POR DENTRO (reflexión interna total,
   Fresnel, IOR 2,42 y dispersión por canal). Lo que sale hacia atrás lee las capturas; el resto, un
   estudio de joyería. Se para junto a cada captura (anclas [data-ancla]).
   Tres pasadas: capturas → diamante (solo su cuadrado) → lienzo con resplandor, cáustica y destellos.
   Sin WebGL o con movimiento reducido: capturas normales y un brillante dibujado quieto. */
import * as THREE from 'three';

const d = document, html = d.documentElement;
const escena = d.querySelector('[data-gema-escena]');
const L = window.LPPS || {};
const reducido = html.classList.contains('reducido');

function quieta() { escena && escena.classList.add('quieta'); }

function webglOk() {
  try { const c = d.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; }
}

if (!escena) { /* nada */ }
else if (reducido || !webglOk()) quieta();
else {
  try { iniciar(); } catch (e) { console.warn('gema:', e); escena.classList.remove('gl'); quieta(); }
}

function iniciar() {
  const lienzo = escena.querySelector('.ej-lienzo');
  const caja = escena.querySelector('.ej-lienzo-caja');
  const filas = [...escena.querySelectorAll('.ej-fila')];
  const anclas = [...escena.querySelectorAll('[data-ancla]')];

  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const FOV = 30;
  const camara = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  // lo que hay detrás del diamante: las capturas se pintan primero aquí y él las refracta
  const fondo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

  // ---------- la talla: brillante redondo de 57 facetas, con proporciones reales ----------
  // radio del filetín = 1. Cada anillo son planos «±y + m·(radio en su acimut) = c».
  const rad = Math.PI / 180, C225 = Math.cos(22.5 * rad), C1125 = Math.cos(11.25 * rad);
  const TABLA = 0.56, FIL = 0.016;                       // tabla 56 %, medio filetín
  const mB = Math.tan(34.5 * rad), mP = Math.tan(40.75 * rad); // corona y pabellón
  const yT = FIL + mB * (1 - TABLA);                     // altura de la tabla
  const rE = 0.5 * (1 + TABLA * C225);                   // punta de la estrella: al 50 % del camino
  const mE = mB * (rE * C225 - TABLA) / (rE - TABLA * C225);
  const mU = mB * (1 - rE * C225) / (C1125 * (1 - rE));  // medias facetas altas
  const rL = 0.23;                                       // medias facetas bajas: 77 %
  const mL = mP * (1 - rL * C225) / (C1125 * (1 - rL));
  const CENTRO = -0.25;                                  // gira sobre su centro de masa, no sobre la tabla
  const f = (n) => n.toFixed(6);
  const eje = (g0) => { const a = [0, 45, 90, 135].map((g) => (g + g0) * rad); return [a.map((x) => f(Math.cos(x))).join(','), a.map((x) => f(Math.sin(x))).join(',')]; };
  const ejes = { A: eje(0), B: eje(22.5), C: eje(11.25), D: eje(33.75) };
  const ANILLOS = [ // eje, pendiente, constante, signo de y
    ['A', mB, FIL + mB, 1], ['B', mE, yT + mE * TABLA * C225, 1], ['C', mU, FIL + mU * C1125, 1], ['D', mU, FIL + mU * C1125, 1],
    ['A', mP, FIL + mP, -1], ['C', mL, FIL + mL * C1125, -1], ['D', mL, FIL + mL * C1125, -1],
  ];
  // cada anillo de 8 facetas son dos vec4 (las opuestas comparten producto escalar)
  const llamadas = (fn) => ANILLOS.map(([e, m, c, s]) => [1, -1].map((k) => `  ${fn}(${k}.*o${e}, ${k}.*d${e}, ${k}.*${e}X, ${k}.*${e}Z, o.y, d.y, ${f(m)}, ${f(c)}, ${f(s)}`)).flat();
  const productos = Object.keys(ejes).map((e) => `  vec4 o${e} = o.x*${e}X + o.z*${e}Z, d${e} = d.x*${e}X + d.z*${e}Z;`).join('\n');

  // ---------- el estudio de joyería, horneado una vez en una textura octaédrica ----------
  // luces puntuales: dan el fuego y son las que encienden los destellos en estrella
  const LUCES = [[-0.42, 0.72, 0.56], [0.5, 0.62, 0.6], [0.78, 0.1, 0.62], [-0.8, 0.16, 0.57], [0.1, 0.92, 0.38], [-0.3, -0.52, 0.8], [0.42, -0.4, 0.81], [0.3, 0.42, 0.86], [-0.62, 0.46, -0.63], [0.7, 0.5, -0.5]]
    .map((v) => new THREE.Vector3(...v).normalize());
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pase = new THREE.Scene(), camPase = new THREE.Camera();
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); hoja.frustumCulled = false; pase.add(hoja);
  function pintarPase(mat, destinoRT) { hoja.material = mat; renderer.setRenderTarget(destinoRT); renderer.render(pase, camPase); renderer.setRenderTarget(null); }

  const estudio = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false });
  const matEstudio = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { uL: { value: LUCES } }, vertexShader: VERT,
    fragmentShader: `varying vec2 vUv; uniform vec3 uL[${LUCES.length}];
float caja(vec3 d, vec3 c, vec2 t, float giro, float b){
  c = normalize(c); float z = dot(d, c); if (z < 0.05) return 0.0;
  vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), c)), y = cross(c, x);
  vec2 p = vec2(dot(d, x), dot(d, y)) / z; float s = sin(giro), k = cos(giro); p = mat2(k, -s, s, k) * p;
  vec2 q = 1.0 - smoothstep(t - b, t + b, abs(p)); return q.x * q.y;
}
void main(){
  vec2 e = vUv * 2.0 - 1.0; vec3 d = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (d.z < 0.0) d.xy = (1.0 - abs(d.yx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.y >= 0.0 ? 1.0 : -1.0);
  d = normalize(d);
  vec3 cian = vec3(0.105, 0.552, 0.761), lobo = vec3(0.028, 0.174, 0.624), blanco = vec3(1.0, 1.02, 1.06);
  vec3 c = mix(vec3(0.002, 0.006, 0.018), vec3(0.018, 0.05, 0.13), smoothstep(-0.4, 0.9, d.y));
  c += blanco * 5.5 * caja(d, vec3(-0.5, 0.72, 0.5), vec2(0.34, 0.15), 0.35, 0.015);
  c += blanco * 6.0 * caja(d, vec3(0.72, 0.45, 0.52), vec2(0.055, 0.62), -0.25, 0.012);
  c += blanco * 4.2 * caja(d, vec3(0.88, 0.2, 0.42), vec2(0.03, 0.7), -0.2, 0.01);
  c += blanco * 4.0 * caja(d, vec3(0.12, 0.95, 0.1), vec2(0.5, 0.1), 0.1, 0.015);
  c += blanco * 3.0 * caja(d, vec3(-0.15, -0.55, 0.8), vec2(0.32, 0.035), 0.12, 0.01);
  c += cian * 5.0 * caja(d, vec3(-0.9, 0.05, 0.42), vec2(0.1, 0.7), 0.15, 0.03);
  c += cian * 2.6 * caja(d, vec3(0.5, -0.6, 0.55), vec2(0.35, 0.07), -0.4, 0.03);
  c += lobo * 5.0 * caja(d, vec3(0.6, 0.1, -0.75), vec2(0.28, 0.4), 0.3, 0.12);
  c += lobo * 5.0 * caja(d, vec3(-0.6, -0.35, -0.7), vec2(0.4, 0.4), 0.0, 0.15);
  c += lobo * 0.9 * (1.0 - smoothstep(-0.9, 0.2, d.y));
  // la cámara y quien mira tapan la luz de frente: de ahí salen las flechas oscuras
  c *= 1.0 - 0.9 * smoothstep(0.90, 0.955, d.z);
  for (int i = 0; i < ${LUCES.length}; i++) c += blanco * 34.0 * smoothstep(0.9982, 0.9992, dot(d, uL[i]));
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  pintarPase(matEstudio, estudio); matEstudio.dispose();

  // ---------- el diamante: se sigue el rayo por dentro ----------
  const MARGEN = 1.3; // medio lado del cuadrado, en radios
  const talla = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const uTalla = {
    uFondo: { value: fondo.texture }, uEstudio: { value: estudio.texture }, uPantalla: { value: new THREE.Vector2(1, 1) },
    uCam: { value: new THREE.Vector3() }, uPos: { value: new THREE.Vector3() }, uR: { value: 1 }, uGiro: { value: new THREE.Matrix3() },
  };
  const matTalla = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: uTalla, vertexShader: VERT, defines: { REBOTES: 6, CANALES: 3 },
    fragmentShader: `varying vec2 vUv;
uniform sampler2D uFondo, uEstudio; uniform vec2 uPantalla; uniform vec3 uCam, uPos; uniform float uR; uniform mat3 uGiro;
${Object.entries(ejes).map(([k, [x, z]]) => `const vec4 ${k}X = vec4(${x}), ${k}Z = vec4(${z});`).join('\n')}
const float YT = ${f(yT)}, CENTRO = ${f(CENTRO)};
float mayor(vec4 v){ return max(max(v.x, v.y), max(v.z, v.w)); }
float menor(vec4 v){ return min(min(v.x, v.y), min(v.z, v.w)); }

// --- entrada: la última cara por la que entra y la primera por la que sale ---
void entra(vec4 ou, vec4 du, vec4 X, vec4 Z, float oy, float dy, float m, float c, float s, inout float tN, inout float t2, inout float tF, inout vec3 n){
  vec4 N = c - s*oy - m*ou, D = s*dy + m*du, q = N / D;
  tF = min(tF, menor(mix(vec4(1e5), q, greaterThan(D, vec4(1e-5)))));
  vec4 a = mix(vec4(-1e5), q, lessThan(D, vec4(-1e-5)));
  float g = mayor(a); vec4 e = vec4(greaterThanEqual(a, vec4(g)));
  float g2 = mayor(mix(a, vec4(-1e5), greaterThan(e, vec4(0.5))));
  if (g > tN) { t2 = max(tN, g2); tN = g; n = vec3(m*dot(e, X), s, m*dot(e, Z)); } else t2 = max(t2, g);
}
// --- por dentro: la primera cara que encuentra ---
void sale(vec4 ou, vec4 du, vec4 X, vec4 Z, float oy, float dy, float m, float c, float s, inout float t, inout vec3 n){
  vec4 D = s*dy + m*du, q = mix(vec4(1e5), (c - s*oy - m*ou) / D, greaterThan(D, vec4(1e-5)));
  float g = menor(q);
  if (g < t) { t = g; vec4 e = vec4(lessThanEqual(q, vec4(g))); n = vec3(m*dot(e, X), s, m*dot(e, Z)); }
}
// el filetín: cilindro fino pulido en 64 caras
vec3 filetin(vec3 p){ float a = (floor(atan(p.z, p.x) * 10.18592) + 0.5) / 10.18592; return vec3(cos(a), 0.0, sin(a)); }

float dentro(vec3 o, vec3 d, out vec3 n){
  float t = 1e4; n = vec3(0.0, 1.0, 0.0);
  if (d.y > 1e-5) t = (YT - o.y) / d.y;
${productos}
${llamadas('sale').map((x) => `${x}, t, n);`).join('\n')}
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - 1.0;
  float tc = (-b + sqrt(max(b*b - a*c, 0.0))) / max(a, 1e-6);
  if (tc < t && tc > 1e-4) { t = tc; n = filetin(o + d*tc); }
  n = normalize(n);
  return max(t, 0.0);
}
bool fuera(vec3 o, vec3 d, out float tN, out vec3 n, out float canto){
  float tF = 1e5, t2 = -1e5; tN = -1e5; n = vec3(0.0, 1.0, 0.0);
  float tt = (YT - o.y) / d.y; if (d.y < 0.0) tN = tt; else tF = tt;
${productos}
${llamadas('entra').map((x) => `${x}, tN, t2, tF, n);`).join('\n')}
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - 1.0, h = b*b - a*c;
  if (h < 0.0) return false;
  h = sqrt(h); float t0 = (-b - h) / a; tF = min(tF, (-b + h) / a);
  if (t0 > tN) { t2 = tN; tN = t0; n = filetin(o + d*t0); } else t2 = max(t2, t0);
  n = normalize(n); canto = tN - t2;
  return tN < tF;
}

vec3 luz(vec3 d){
  d /= abs(d.x) + abs(d.y) + abs(d.z);
  vec2 e = d.z >= 0.0 ? d.xy : (1.0 - abs(d.yx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.y >= 0.0 ? 1.0 : -1.0);
  return texture2D(uEstudio, e * 0.498 + 0.5).rgb;
}
// lo que ve un rayo al salir: hacia atrás, la web que hay debajo; si no, el estudio
vec3 mundo(vec3 p, vec3 d){
  vec3 w = uGiro * d, e = luz(w);
  float atras = smoothstep(0.02, 0.22, -w.z);
  if (atras > 0.0) {
    vec3 q = uPos + uGiro * (p - vec3(0.0, CENTRO, 0.0)) * uR;
    vec2 v = w.xy / max(-w.z, 0.2); v /= 1.0 + 0.55 * length(v);
    vec4 c = texture2D(uFondo, (q.xy + v * max(q.z, 0.0)) / uPantalla + 0.5);
    e = mix(e, c.rgb * 1.15 + e * 0.12, c.a * atras);
  }
  return e;
}
float fresnel(float ci, float ct, float n1, float n2){
  float a = (n1*ci - n2*ct) / (n1*ci + n2*ct), b = (n1*ct - n2*ci) / (n1*ct + n2*ci); return 0.5 * (a*a + b*b);
}
vec3 camino(vec3 p, vec3 v, vec3 n, float ior){
  vec3 d = refract(v, n, 1.0 / ior), suma = vec3(0.0), m; float queda = 1.0;
  for (int i = 0; i < REBOTES; i++) {
    float t = dentro(p, d, m); p += d * t;
    if (i == 0) {
      // licencia: las 8 facetas principales del pabellón dejan pasar parte de la luz, y en ellas se reconoce la web de debajo
      vec3 g = uPos + uGiro * (p - vec3(0.0, CENTRO, 0.0)) * uR; vec2 h = (uGiro * (v + (d - v) * 0.8 + m * (ior - 2.1) * 0.8)).xy;
      vec4 w = texture2D(uFondo, (g.xy + h * uR * 0.75) / uPantalla + 0.5);
      float pasa = m.y < -0.751 ? 0.5 * w.a : 0.0;
      suma += w.rgb * pasa * 0.8; queda *= 1.0 - pasa;
    }
    float ci = dot(d, m), k = 1.0 - ior*ior*(1.0 - ci*ci);
    if (k > 0.0) {
      float ct = sqrt(k), F = fresnel(ci, ct, ior, 1.0);
      vec3 s = ior*d + (ct - ior*ci)*m;
#if CANALES == 3
      suma += queda * (1.0 - F) * mundo(p, s);
#else
      // un solo recorrido: el color se abre solo al salir
      vec3 ab = (d - ci*m) * 0.085;
      suma += queda * (1.0 - F) * vec3(mundo(p, normalize(s - ab)).r, mundo(p, s).g, mundo(p, normalize(s + ab)).b);
#endif
      queda *= F;
    }
    if (queda < 0.02) break;
    d = reflect(d, m);
  }
  return suma + queda * luz(uGiro * d) * 0.6;
}
void main(){
  vec3 w = vec3((vUv * 2.0 - 1.0) * ${f(MARGEN)} * uR, 0.0) + uPos;
  vec3 v = normalize(w - uCam) * uGiro, o = (w - uPos) * uGiro / uR + vec3(0.0, CENTRO, 0.0) - v * 4.0;
  float t, canto; vec3 n;
  if (!fuera(o, v, t, n, canto)) { gl_FragColor = vec4(0.0); return; }
  vec3 p = o + v * t; float ci = -dot(v, n);
  float F = fresnel(ci, sqrt(1.0 - (1.0 - ci*ci) / 5.8564), 1.0, 2.42);
  vec3 c;
#if CANALES == 3
  c = vec3(camino(p, v, n, 2.385).r, camino(p, v, n, 2.42).g, camino(p, v, n, 2.468).b);
#else
  c = camino(p, v, n, 2.42);
#endif
  vec3 r = reflect(v, n);
  // el reflejo de fuera, contenido: que una caja de luz no tape lo que pasa dentro
  vec3 re = luz(uGiro * r); re = re / (1.0 + 0.5 * re) + max(re - 9.0, 0.0) * 0.5;
  c = c * (1.0 - F) + re * vec3(0.32, 0.42, 0.5) * F;
  c += vec3(0.30, 0.55, 0.75) * (1.0 - smoothstep(0.0, 0.0055, canto)) * 0.26; // el filo pulido coge luz
  // revelado: negros hondos y blancos que no se queman de golpe
  c = max(c - 0.006, 0.0) * 1.05; c = c * (1.0 + c * 0.16) / (1.0 + c);
  gl_FragColor = vec4(min(c, 1.0), 1.0);
}`,
  });

  // ---------- montaje: sombra, cáustica, diamante, resplandor y destellos ----------
  const VUELO = 2.7, NDEST = 4;
  const uMontaje = { uTalla: { value: talla.texture }, uFondo: { value: fondo.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uD: { value: Array.from({ length: NDEST }, () => new THREE.Vector4()) }, uGiroY: { value: 0 }, uPx: { value: 0.01 } };
  const gema = new THREE.Mesh(new THREE.PlaneGeometry(2 * VUELO, 2 * VUELO), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: uMontaje,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform sampler2D uTalla, uFondo; uniform vec2 uRes; uniform vec4 uD[${NDEST}]; uniform float uGiroY, uPx;
vec3 halo(vec2 uv, float l){ float o = exp2(l) / float(textureSize(uTalla, 0).x) * 0.6;
  return 0.25 * (textureLod(uTalla, uv + vec2(o, o), l).rgb + textureLod(uTalla, uv + vec2(-o, o), l).rgb + textureLod(uTalla, uv + vec2(o, -o), l).rgb + textureLod(uTalla, uv - o, l).rgb); }
vec3 srgb(vec3 c){ return sRGBTransferOETF(vec4(max(c, 0.0), 1.0)).rgb; }
void main(){
  vec2 uv = vP / ${f(MARGEN)} * 0.5 + 0.5; float r = length(vP);
  vec4 g = vec4(0.0);
  vec2 borde = 1.0 - smoothstep(1.04, ${f(MARGEN)}, abs(vP));
  if (borde.x * borde.y > 0.0) g = texture2D(uTalla, uv);
  // resplandor: sale de los niveles pequeños de la propia imagen
  vec3 b = (max(halo(uv, 3.0) - 0.42, 0.0) * 0.5 + max(halo(uv, 4.6) - 0.26, 0.0) * 0.55) * borde.x * borde.y;
  // sombra blanda y cáustica: la luz que el diamante tira a su alrededor, gira con él
  float cae = 1.0 - smoothstep(0.7, ${f(VUELO)}, r);
  vec2 s = vP - vec2(0.10, -0.28); float sombra = 0.38 * (1.0 - smoothstep(0.5, 1.35, length(s * vec2(1.0, 1.1))));
  // cáustica: motas de luz sueltas alrededor, que corren al girar la piedra
  float haz = 0.0;
  for (int i = 0; i < 12; i++) {
    float k = float(i), g1 = k * 2.399 + uGiroY * (0.5 + 0.17 * mod(k, 3.0)), R = 1.28 + 0.85 * fract(k * 0.618 + 0.2);
    vec2 u = vec2(cos(g1), sin(g1)), z = vP - vec2(0.0, -0.1) - u * R; z = vec2(dot(z, u), dot(z, vec2(-u.y, u.x)));
    haz += exp(-z.x * z.x * 420.0 - z.y * z.y * 3200.0) * pow(0.5 + 0.5 * sin(uGiroY * 2.1 + k * 1.9), 2.0);
  }
  float web = texture2D(uFondo, gl_FragCoord.xy / uRes).a; sombra *= web;
  vec3 luz = vec3(0.028, 0.174, 0.624) * 0.034 * cae * cae * cae * (1.0 - web) + mix(vec3(0.105, 0.552, 0.761), vec3(0.8, 0.95, 1.0), 0.3) * haz * (0.34 - 0.2 * web) * cae;
  // destellos en estrella, muy finos
  vec3 d = vec3(0.0);
  for (int i = 0; i < ${NDEST}; i++) {
    float f = uD[i].z; if (f < 0.01) continue;
    vec2 k = abs(vP - uD[i].xy); float L = 0.16 + 0.42 * f, w = max(uPx * 0.85, 0.005);
    float x = max(0.0, 1.0 - k.x / L), y = max(0.0, 1.0 - k.y / L);
    float e = x*x*x * exp(-k.y*k.y / (w*w)) + y*y*y * exp(-k.x*k.x / (w*w)) + 0.9 * exp(-dot(k, k) / (w*w*9.0));
    d += f * (e * vec3(1.0) + 0.28 * exp(-dot(k, k) * 90.0) * vec3(0.35, 0.75, 1.0));
  }
  vec3 mas = srgb(luz * (1.0 - g.a) + b + d), dia = srgb(g.rgb / max(g.a, 1e-3)) * g.a;
  float alfa = max(g.a, sombra * (1.0 - g.a));
  if (web < 0.5) alfa = max(alfa, 1.0 - (1.0 - alfa) * (1.0 - clamp(max(mas.r, max(mas.g, mas.b)), 0.0, 1.0)));
  gl_FragColor = vec4(dia + mas * (1.0 - dia), alfa);
}`,
  }));
  gema.position.z = 160;
  gema.renderOrder = 2;
  gema.frustumCulled = false;
  scene.add(gema);

  // las caras de la corona, para saber cuándo una pasa por el brillo
  const caras = [];
  const cara = (m, g, r, y) => { const a = g * rad; caras.push({ n: new THREE.Vector3(m * Math.cos(a), 1, m * Math.sin(a)).normalize(), p: new THREE.Vector3(r * Math.cos(a), y - CENTRO, r * Math.sin(a)) }); };
  for (let i = 0; i < 8; i++) { cara(mB, i * 45, 0.8, FIL + mB * 0.2); cara(mE, 22.5 + i * 45, 0.6, yT - 0.035); }
  for (let i = 0; i < 16; i++) cara(mU, 11.25 + i * 22.5, 0.9, FIL + mU * (C1125 - 0.9));
  cara(0, 0, 0.3, yT);
  const vn = new THREE.Vector3(), vista = new THREE.Vector3();
  function destellos(s) {
    vista.copy(camara.position).sub(gema.position).normalize();
    const lista = [];
    for (const c of caras) {
      vn.copy(c.n).applyMatrix3(uTalla.uGiro.value);
      const nv = vn.dot(vista); let t = 0;
      if (nv > 0.12) { vn.multiplyScalar(2 * nv).sub(vista); for (const l of LUCES) t = Math.max(t, vn.dot(l)); }
      const meta = Math.min(1, Math.max(0, (t - 0.988) / 0.0112)); // el cono en el que se enciende
      c.f = (c.f || 0) + (meta * meta - (c.f || 0)) * (1 - Math.pow(0.0005, s));
      if (c.f > 0.02) lista.push(c);
    }
    lista.sort((a, b) => b.f - a.f);
    const corte = lista[NDEST] ? lista[NDEST].f : 0; // así ninguno aparece de golpe
    uMontaje.uD.value.forEach((u, i) => { const c = lista[i]; if (!c) { u.z = 0; return; } vn.copy(c.p).applyMatrix3(uTalla.uGiro.value); u.set(vn.x, vn.y, (c.f - corte) * (i ? 0.75 : 1), 0); });
  }

  // ---------- calidad: en móvil un solo recorrido; en ordenador baja sola si no llega a 60, y sin GPU se queda el dibujo ----------
  const NIVELES = [{ px: 560, r: 4, c: 1 }, { px: 620, r: 5, c: 3 }, { px: 860, r: 6, c: 3 }];
  let nivel = L.fino && innerWidth > 820 ? 2 : 0;
  function calidad(n) { nivel = n; matTalla.defines.REBOTES = NIVELES[n].r; matTalla.defines.CANALES = NIVELES[n].c; matTalla.needsUpdate = true; }
  calidad(nivel);
  let tAntes = 0, nLentos = 0, nMuy = 0, nCuadros = 0;
  function vigilar() {
    const ya = performance.now(), dt = ya - tAntes; tAntes = ya;
    if (dt > 1500) return; // pestaña en segundo plano
    nCuadros++; if (dt > 24) nLentos++;
    nMuy = dt > 66 ? nMuy + 1 : Math.max(0, nMuy - 1);
    const arrastra = nMuy >= 10; // a tirones: no se espera a los 50 cuadros
    if (!arrastra && nCuadros < 50) return;
    if (nivel > 0 && (arrastra || nLentos > 28)) calidad(arrastra ? 0 : nivel - 1);
    else if (arrastra) apagar();
    nCuadros = nLentos = nMuy = 0;
  }

  // ---------- las capturas como planos en el mismo lienzo ----------
  const RECORTE = 1800; // alto de la parte de arriba de cada captura (px de la imagen de 1000 de ancho)
  const matFilo = new THREE.MeshBasicMaterial({ color: 0x3f4a61, toneMapped: false, depthTest: false, depthWrite: false });
  const planos = filas.map((fila) => {
    const marco = fila.querySelector('.ej-marco');
    const img = fila.querySelector('.ej-img');
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.visible = false;
    scene.add(m);
    // el filete del marco también va en el lienzo: si es del DOM, cruza por encima del diamante
    const filo = new THREE.Mesh(m.geometry, matFilo); filo.visible = false; filo.renderOrder = -1; scene.add(filo);
    const p = { fila, marco, m, filo, mat, tex: null, frac: 1 };
    const fuente = new Image();
    fuente.decoding = 'async';
    fuente.onload = () => {
      const w = 1000, h = Math.min(RECORTE, Math.round(fuente.naturalHeight * (1000 / fuente.naturalWidth)));
      const c = d.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(fuente, 0, 0, w, fuente.naturalHeight * (w / fuente.naturalWidth));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      p.tex = t; p.alto = h; mat.map = t; mat.needsUpdate = true;
      fila.classList.add('gl');
    };
    fuente.src = img.currentSrc || img.src;
    return p;
  });

  // ---------- tamaño ----------
  let W = 1, H = 1, base = 200;
  function medir() {
    const r = caja.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    const db = renderer.getDrawingBufferSize(new THREE.Vector2());
    fondo.setSize(Math.ceil(db.x * 0.6), Math.ceil(db.y * 0.6)); // dentro del diamante todo se ve reducido: sobra con esto
    uTalla.uPantalla.value.set(W, H); uMontaje.uRes.value.copy(db);
    camara.aspect = W / H;
    camara.position.set(0, 0, (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camara.near = 10; camara.far = camara.position.z * 3;
    camara.updateProjectionMatrix();
    uTalla.uCam.value.copy(camara.position);
    base = W <= 820 ? Math.max(44, Math.min(58, W * 0.13)) : Math.max(80, Math.min(118, W * 0.075));
  }
  addEventListener('resize', medir);

  // ---------- ratón: la gema se inclina hacia él ----------
  let mx = 0, my = 0, imx = 0, imy = 0;
  if (L.fino) addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  // en táctil: un toque sobre la escena le da un giro
  let empujon = 0;
  escena.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') empujon += 2.2; }, { passive: true });

  // ---------- recorrido entre anclas: se para junto a cada una y viaja entre ellas ----------
  const suave = (t) => t * t * (3 - 2 * t);
  const meseta = (t) => (t <= 0.32 ? 0 : t >= 0.68 ? 1 : suave((t - 0.32) / 0.36));
  const gx = { x: 0, y: 0, s: 1, viaje: 0 };
  function destino(cr) {
    const pts = anclas.map((a) => { const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2 - cr.left, y: r.top + r.height / 2 - cr.top, s: parseFloat(a.dataset.escala || '1') }; });
    const vc = innerHeight * 0.5 - cr.top; // el centro de la pantalla, en coordenadas del lienzo
    if (vc <= pts[0].y) return { ...pts[0], viaje: 0 };
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (vc < b.y) {
        const t = meseta((vc - a.y) / (b.y - a.y));
        // curva: primero baja por el canto de la captura, luego cruza por encima de la siguiente
        const cx = a.x, cy = b.y - (b.y - a.y) * 0.15;
        const u = 1 - t;
        return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y, s: a.s + (b.s - a.s) * t, viaje: Math.sin(t * Math.PI) };
      }
    }
    return { ...pts[pts.length - 1], viaje: 0 };
  }

  // ---------- pintar ----------
  let visible = false, ultimoY = scrollY, vel = 0, giro = 0, primera = true;
  function frame(_, dt) {
    if (!visible) return;
    const s = Math.min(dt / 1000, 0.05) || 0.016;
    const cr = caja.getBoundingClientRect();
    // planos alineados con su marco
    for (const p of planos) {
      const r = p.marco.getBoundingClientRect();
      const dentro = p.tex && r.bottom > cr.top - 50 && r.top < cr.bottom + 50;
      p.m.visible = p.filo.visible = !!dentro;
      if (!dentro) continue;
      p.m.scale.set(r.width, r.height, 1);
      p.m.position.set(r.left - cr.left + r.width / 2 - W / 2, H / 2 - (r.top - cr.top + r.height / 2), 0);
      p.filo.scale.set(r.width + 2, r.height + 2, 1); p.filo.position.copy(p.m.position);
      // dentro del marco, la captura baja un poco con el scroll (enseña algo más de la web)
      const vista = (1000 / (r.width / r.height)) / p.alto;
      const frac = Math.min(1, vista);
      const prog = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      p.tex.repeat.set(1, frac);
      p.tex.offset.set(0, (1 - frac) - (1 - frac) * prog * 0.22);
    }
    // gema
    const t = destino(cr);
    const k = primera ? 1 : 1 - Math.pow(0.0008, s);
    primera = false;
    gx.x += (t.x - gx.x) * k; gx.y += (t.y - gx.y) * k; gx.s += (t.s - gx.s) * k; gx.viaje += (t.viaje - gx.viaje) * k;
    const tam = base * gx.s * (1 - gx.viaje * 0.12);
    const cerca = 1 - gema.position.z / camara.position.z; // está por delante de las capturas: sin esto, la perspectiva lo saca de su ancla
    gema.position.x = (gx.x - W / 2) * cerca;
    gema.position.y = (H / 2 - gx.y) * cerca;
    gema.scale.setScalar(tam);
    // giro: lento siempre, más deprisa con el scroll y al viajar
    const y = scrollY; vel += ((y - ultimoY) / Math.max(s, 0.001) - vel) * 0.1; ultimoY = y;
    empujon *= Math.pow(0.04, s);
    giro += s * (0.3 + Math.min(Math.abs(vel), 3000) * 0.0011 + empujon);
    imx += (mx - imx) * (1 - Math.pow(0.02, s)); imy += (my - imy) * (1 - Math.pow(0.02, s));
    // parado enseña la tabla y el pabellón; al viajar se vuelca y se le ven las flechas de frente
    postura.set(0.42 + Math.sin(giro * 0.43) * 0.07 + imy * 0.26 + gx.viaje * 0.8, giro + imx * 0.4, Math.sin(giro * 0.7) * 0.08 - imx * 0.12 - gx.viaje * 0.35 * Math.sign(vel || 1));
    uTalla.uGiro.value.setFromMatrix4(m4.makeRotationFromEuler(postura));
    uTalla.uPos.value.copy(gema.position); uTalla.uR.value = tam;
    uMontaje.uGiroY.value = giro; uMontaje.uPx.value = 1 / (tam * renderer.getPixelRatio());
    destellos(s);
    // el shader caro solo pinta el cuadrado del diamante, al doble de la pantalla (filos limpios) y con tope
    const lado = Math.min(NIVELES[nivel].px, Math.ceil(2 * MARGEN * base * 1.45 * renderer.getPixelRatio() * 2 / 32) * 32);
    if (talla.width !== lado) talla.setSize(lado, lado);
    gema.visible = false;
    renderer.setRenderTarget(fondo); renderer.render(scene, camara);
    pintarPase(matTalla, talla);
    gema.visible = true;
    renderer.render(scene, camara);
    vigilar();
  }
  const postura = new THREE.Euler(), m4 = new THREE.Matrix4();

  medir();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { medir(); primera = true; } }, { rootMargin: '100px 0px' });
  io.observe(escena);
  if (window.gsap) gsap.ticker.add(frame);
  else { let prev = performance.now(); const bucle = (n) => { frame(0, n - prev); prev = n; requestAnimationFrame(bucle); }; requestAnimationFrame(bucle); }
  escena.classList.add('gl');

  function apagar() { visible = false; io.disconnect(); escena.classList.remove('gl'); filas.forEach((f) => f.classList.remove('gl')); quieta(); }
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); apagar(); });
}
