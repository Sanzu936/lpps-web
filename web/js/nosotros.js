/* LPPS v4 · /nosotros/: nombres que cambian de ancho; la luz entra en el lobo, se parte en dos y la web se forma por el camino;
   y el mural de para quién trabajamos, con un objeto de cristal por negocio. */
import { THREE, C, webgl, crearRenderer, textura, cristal, geoBloque, geoForma, poli, malla, lobo, halo, pantalla, css, haz, bucle, clamp, mezcla, tramo, sale, rebote, azar } from './cf-cristal.js';

const d = document, html = d.documentElement, L = window.LPPS || {}, reducido = !!L.reducido, fino = !!L.fino;
const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const hayGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

{
  // ---------- PABLO / LORIÉN: font-stretch 75 ↔ 125 con el ratón (en táctil, con el scroll) ----------
  const caja = $('[data-nombres]');
  if (caja && !reducido) {
    const [n0, n1] = $$('.ns-nombre', caja);
    const pon = (k) => { // k: 0 = PABLO ancho, 1 = LORIÉN ancho
      n0.style.setProperty('--w', `${(125 - 50 * k).toFixed(1)}%`);
      n1.style.setProperty('--w', `${(75 + 50 * k).toFixed(1)}%`);
      n0.style.opacity = (1 - k * 0.45).toFixed(3);
      n1.style.opacity = (0.55 + k * 0.45).toFixed(3);
    };
    if (fino) {
      let k = 0.5, objetivo = 0.5, raf = 0, visible = true;
      const paso = () => { k += (objetivo - k) * 0.09; pon(k); raf = Math.abs(objetivo - k) > 0.001 && visible ? requestAnimationFrame(paso) : 0; };
      const mover = () => { if (!raf) raf = requestAnimationFrame(paso); };
      addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; objetivo = clamp(e.clientX / innerWidth); if (visible) mover(); }, { passive: true });
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) mover(); }).observe(caja);
      pon(k);
    } else if (hayGsap) {
      pon(0);
      ScrollTrigger.create({ trigger: caja, start: 'top 85%', end: 'bottom 15%', onUpdate: (s) => pon(0.5 - 0.5 * Math.cos(s.progress * Math.PI * 2)) });
    }
  }
}

const con3d = !reducido && webgl();
if (con3d) { html.classList.add('con3d'); hayGsap && ScrollTrigger.refresh(); arrancar().catch((e) => { console.warn('nosotros 3D', e); html.classList.remove('con3d'); hayGsap && ScrollTrigger.refresh(); }); }
async function arrancar() { await (d.fonts ? d.fonts.ready : null); mural(); await recorrido(); }

// =====================================================================
// DE LA LLAMADA A PUBLICADA
// =====================================================================
async function recorrido() {
  const viaje = $('[data-ns-viaje]'), escena = $('[data-ns-escena]'), lienzo = $('[data-ns-lienzo]'); if (!viaje) return;
  const renderer = crearRenderer(lienzo, innerWidth < 760 ? 1.5 : 1.75);
  const [t1, t2, t3] = await Promise.all([textura('ns-fase-1.webp'), textura('ns-fase-2.webp'), textura('cf-halo-0.webp')]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.1, 120), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const FIN = 16.6, PUERTAS = [5, 8.8, 12.6];

  // el lobo es el prisma
  const lob = lobo({ enc: 0.14 }); lob.scale.setScalar(1.55); lob.rotation.y = 0.12; scene.add(lob);
  const luzLobo = halo(C.vivo, 6, 0.2); luzLobo.position.z = -1; scene.add(luzLobo);
  const fogonazo = halo(C.blanco, 1, 0); fogonazo.position.set(-0.75, 0.05, 0.6); scene.add(fogonazo);

  // haces: uno blanco que entra, dos que salen trenzados alrededor de la web
  const entra = haz(new THREE.LineCurve3(v3(-13, 0.05, 0), v3(-0.6, 0.05, 0)), 0.075, C.blanco, { seg: 40 }); scene.add(entra);
  class Trenza extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(u, o = v3(0, 0, 0)) { const x = 0.75 + u * (FIN - 0.75), a = 1.62 * tramo(0, 0.14, u) * (1 - tramo(0.88, 1, u)), g = this.f + u * 8.2; const z = Math.sin(g) * a; return o.set(x, -0.1 * (1 - tramo(0, 0.1, u)) + Math.cos(g) * a, mezcla(z, -0.35 - Math.abs(z) * 0.3, tramo(0.77, 0.89, u))); } }
  const haces = [haz(new Trenza(0.35), 0.062, C.cian, { seg: 340 }), haz(new Trenza(0.35 + Math.PI), 0.062, 0xDCEBFF, { seg: 340 })]; haces.forEach((h) => scene.add(h));
  // de x del mundo a fracción de tubo
  const tabla = Array.from({ length: 121 }, (_, i) => haces[0].curva.getPointAt(i / 120).x); const aU = (x) => { if (x <= tabla[0]) return 0; for (let i = 1; i < 121; i++) if (x <= tabla[i]) return (i - 1 + (x - tabla[i - 1]) / (tabla[i] - tabla[i - 1])) / 120; return 1; };
  // facetas que viajan por los haces
  const nF = 90, fac = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.075), cristal(C.vivo, C.blanco, { celda: 1, talla: 0.1, emis: 0.3, filo: 0 }), nF); fac.frustumCulled = false; scene.add(fac);
  fac.material.vertexShader = fac.material.vertexShader.replace('vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.)', 'vNL=mat3(instanceMatrix)*normal; vN=normalize(normalMatrix*vNL); vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.)');
  const rF = azar(3), F = Array.from({ length: nF }, () => ({ u: rF(), v: 0.012 + rF() * 0.03, r: 0.12 + rF() * 0.3, a: rF() * 6.3, s: 0.45 + rF() * 1.1 })), o3 = new THREE.Object3D(), pt = v3(0, 0, 0);

  // las puertas: la web las cruza y sale con algo más
  const puertas = PUERTAS.map((x) => { const g = new THREE.Group(); const f = (w, h, c) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]]; const m = cristal(0x173f7c, 0x4b95ea, { celda: 0.42, talla: 0.42, filo: 0.8, enc: 0.2 }); const a = malla(geoForma(f(3.1, 2.75, 0.55), 0.34, 0.06, [f(2.35, 2.0, 0.4)]), m); a.rotation.y = Math.PI / 2; g.add(a); g.m = m; g.luz = halo(C.cian, 5, 0); g.add(g.luz); g.position.x = x; scene.add(g); return g; });

  // la web: lo que ya ha cruzado cada puerta enseña su fase
  const uw = { tA: { value: t1 }, tB: { value: t2 }, tC: { value: t3 }, uX: { value: new THREE.Vector3(...PUERTAS) }, uT: { value: 0 }, uVe: { value: 0 } };
  const web = new THREE.Group(); scene.add(web);
  const marco = malla(geoBloque(2.5, 1.6, 0.14, 0.08, 0.035), cristal(0x20508E, 0x8fe2f7, { celda: 0.3, talla: 0.35, filo: 0.7 })); web.add(marco);
  const cara = malla(new THREE.PlaneGeometry(2.36, 1.475), new THREE.ShaderMaterial({ uniforms: uw, vertexShader: 'varying vec2 vU;varying float vX;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vX=w.x;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform sampler2D tA,tB,tC;uniform vec3 uX;uniform float uT,uVe;varying vec2 vU;varying float vX;
    float az(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    void main(){vec2 g=vU*vec2(14.,9.);vec2 c=floor(g);vec2 f=fract(g);float t=f.x+f.y>1.?1.:0.;float r=az(c+t*7.);
      float x=vX+(r-.5)*.22; vec3 v=mix(vec3(.05,.15,.33),vec3(.12,.31,.62),r*.8+.1*sin(uT*2.+r*20.));
      vec3 col=x>uX.z?texture2D(tC,vU).rgb:x>uX.y?texture2D(tB,vU).rgb:x>uX.x?texture2D(tA,vU).rgb:v;
      float l=0.;l+=smoothstep(.2,0.,abs(vX-uX.x));l+=smoothstep(.2,0.,abs(vX-uX.y));l+=smoothstep(.2,0.,abs(vX-uX.z));
      col+=vec3(.36,.77,.89)*l*(.45+.9*r); gl_FragColor=vec4(col,1.);}` }), 0, 0, 0.073); web.add(cara);
  const luzWeb = halo(C.vivo, 5, 0.6); luzWeb.position.z = -0.6; web.add(luzWeb);

  // el remate: el lobo asoma por detrás de la web publicada
  const lob2 = lobo({ enc: 1 }); scene.add(lob2); const luz2 = halo(C.cian, 7, 0); scene.add(luz2);
  const nE = 70, est = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.11), fac.material, nE); est.frustumCulled = false; scene.add(est);
  const E = Array.from({ length: nE }, () => { const a = rF() * 6.28, b = rF() * 2 - 1; return [Math.cos(a) * Math.sqrt(1 - b * b), Math.sin(a) * Math.sqrt(1 - b * b), b, 1.8 + rF() * 3.4, 0.4 + rF()]; });
  // polvo
  const nP = 170, pol = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.04), new THREE.MeshBasicMaterial({ color: 0x2F74CF, transparent: true, opacity: 0.6 }), nP); pol.frustumCulled = false; scene.add(pol);
  const P = Array.from({ length: nP }, () => [-9 + rF() * 32, (rF() - 0.5) * 8, -6 + rF() * 8, 0.5 + rF() * 1.4]);

  const rot = {};
  let W = 1, H = 1, movil = false, D = 8;
  const tam = () => { W = escena.clientWidth; H = escena.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); const tan = Math.tan(THREE.MathUtils.degToRad(17)); movil = W / H < 0.9; Object.values(rot).forEach((e) => { e._w = 0; }); D = Math.max(7.8, 2.75 / (2 * tan * cam.aspect)); };
  tam(); new ResizeObserver(tam).observe(escena);
  $$('[data-ns-rot]').forEach((e) => { rot[e.dataset.nsRot] = e; });
  const vv = v3(0, 0, 0), rotula = (n, x, y, z, op, ax = -50, ay = -50) => { const e = rot[n]; op = clamp(op); e.style.opacity = op.toFixed(3); e.style.visibility = op < 0.01 ? 'hidden' : 'visible'; if (op < 0.01) return; vv.set(x, y, z).project(cam); const m = (e._w = e._w || e.offsetWidth / 2) + 16; e.style.transform = `translate3d(${(movil ? clamp((vv.x * 0.5 + 0.5) * W, m, W - m) : (vv.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-vv.y * 0.5 + 0.5) * H).toFixed(1)}px, 0) translate(${ax}%, ${ay}%)`; };
  const raton = { x: 0, y: 0, sx: 0, sy: 0 }; if (fino) addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; raton.x = (e.clientX / innerWidth) * 2 - 1; raton.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const leer = () => { const r = viaje.getBoundingClientRect(); return -r.top / Math.max(1, r.height - H); };
  let p = leer(); const punta = v3(0, 0, 0);
  function pinta(t, dt) {
    const q = clamp(leer(), -0.3, 1.05); p += (q - p) * (1 - Math.pow(0.0008, dt)); if (Math.abs(q - p) > 0.5) p = q;
    raton.sx += (raton.x - raton.sx) * Math.min(1, dt * 4); raton.sy += (raton.y - raton.sy) * Math.min(1, dt * 4);
    const pano = !!L.panoramica;
    const llega = clamp((p + 0.16) / 0.27), dentro = tramo(0.10, 0.16, p), viajeK = clamp((p - 0.17) / 0.66), fin = tramo(0.83, 0.93, p);
    const wx = mezcla(1.7, FIN, viajeK * viajeK * (3 - 2 * viajeK) * 0.35 + viajeK * 0.65);
    // cámara: sigue a la cabeza de luz
    const tx = p < 0.17 ? mezcla(-2.6, 0.7, tramo(-0.1, 0.17, p)) : wx - mezcla(1, movil ? 0 : 0.35, tramo(0.17, 0.3, p)) + (1 - fin) * 0;
    const giroC = mezcla(-2.5, 0, fin) + Math.sin(viajeK * Math.PI * 2) * 0.7;
    cam.position.set(tx + (movil ? giroC * 0.7 : giroC) + raton.sx * 0.5, 0.75 - raton.sy * 0.4 + fin * -0.45, D); cam.lookAt(tx, fin * 0.32, 0);
    if (pano) { cam.position.set(6.6, 1.6, 15.2); cam.lookAt(6.6, 0.12, 0); }
    // la llamada entra
    entra.u.uDib.value = sale(llega) * 0.999 + (llega >= 1 ? 0.001 : 0); entra.u.uT.value = t; entra.visible = p < 0.5 || pano;
    lob.enciende(mezcla(0.14, 1, dentro)); luzLobo.material.opacity = 0.2 + dentro * 0.7; lob.rotation.y = 0.12 + raton.sx * 0.25 + Math.sin(t * 0.6) * 0.07; lob.rotation.x = raton.sy * 0.1;
    fogonazo.material.opacity = Math.max(0, 1 - Math.abs(p - 0.125) / 0.05); fogonazo.scale.setScalar(1 + 5 * dentro);
    // los dos haces
    const ucab = pano ? 1 : clamp(aU(mezcla(0.75, wx + 1.6, tramo(0.13, 0.24, p)))); haces.forEach((h) => { h.u.uDib.value = ucab >= 1 ? 1.01 : ucab; h.u.uT.value = t; h.visible = ucab > 0.002; });
    F.forEach((f, i) => { const u = (f.u + t * f.v) % 1, h = haces[i % 2]; if (u < ucab && Math.abs(0.75 + u * 15.8 - tx) < 7.5 || (pano && u < 1)) { h.curva.getPoint(u, pt); o3.position.set(pt.x, pt.y + Math.cos(f.a + t) * f.r, pt.z + Math.sin(f.a + t) * f.r); o3.scale.setScalar(f.s); } else o3.scale.setScalar(0); o3.rotation.set(t * 1.3 + f.a, t + f.a, 0); o3.updateMatrix(); fac.setMatrixAt(i, o3.matrix); }); fac.instanceMatrix.needsUpdate = true;
    // la web
    const nace = tramo(0.16, 0.22, p), gr = mezcla(1, movil ? 1.0 : 1.22, fin); web.visible = nace > 0.01; web.position.set(wx, Math.sin(t * 0.9) * 0.05 * (1 - fin) - fin * (movil ? 0.2 : 0.16), fin * 0.9); web.scale.setScalar(nace * gr); web.rotation.set(Math.sin(t * 0.7) * 0.04 * (1 - fin) + raton.sy * 0.06, (1 - fin) * (-0.18 + Math.sin(viajeK * 9) * 0.10) + raton.sx * 0.1 + (1 - nace) * 2.4, Math.sin(viajeK * 12) * 0.03); uw.uT.value = t; luzWeb.material.opacity = 0.5 + 0.35 * fin;
    puertas.forEach((g, i) => { const c = Math.max(0, 1 - Math.abs(wx - PUERTAS[i]) / 1.5), ya = pano ? 1 : tramo(PUERTAS[i] - 1.5, PUERTAS[i] - 0.6, wx); g.m.uniforms.uEnc.value = 0.22 + 0.78 * ya; g.m.uniforms.uEmis.value = c * 0.4 * nace; g.luz.material.opacity = c * 0.55 * nace; g.rotation.x = Math.sin(t * 0.4 + i) * 0.05; g.scale.setScalar(1 + c * 0.06); });
    // remate
    const sube = rebote((p - 0.85) / 0.1); lob2.visible = p > 0.85 || pano; lob2.position.set(FIN + (movil ? 0.1 : 0.15), mezcla(-0.6, movil ? 1.4 : 1.6, sube), -0.5); lob2.scale.setScalar(movil ? 0.98 : 1.05); lob2.rotation.set(raton.sy * 0.15, 0.1 + raton.sx * 0.35 + Math.sin(t * 0.8) * 0.06, 0); luz2.position.set(FIN, 0.7, -1.4); luz2.material.opacity = tramo(0.86, 0.94, p) * 0.5;
    if (pano) { web.visible = true; web.position.set(FIN, -0.1, 0.2); web.scale.setScalar(1); web.rotation.set(0, -0.1, 0); lob2.position.set(FIN + 0.1, 1.35, -0.4); lob2.scale.setScalar(0.75); lob.enciende(1); entra.u.uDib.value = 1.01; }
    const eb = clamp((p - 0.875) / 0.16); est.visible = eb > 0 && !pano; if (est.visible) { E.forEach((e, i) => { const k = sale(eb) * e[3]; o3.position.set(FIN + e[0] * k * 1.3, 0.2 + e[1] * k + Math.sin(t + i) * 0.06, e[2] * k * 0.8); o3.rotation.set(t * 0.6 + i, t * 0.4 + i, 0); o3.scale.setScalar(e[4] * 1.2); o3.updateMatrix(); est.setMatrixAt(i, o3.matrix); }); est.instanceMatrix.needsUpdate = true; }
    P.forEach((e, i) => { o3.position.set(e[0], ((e[1] + t * 0.06 * e[3] + 400) % 8) - 4, e[2]); o3.rotation.set(t * 0.3 + i, t * 0.2, 0); o3.scale.setScalar(e[3]); o3.updateMatrix(); pol.setMatrixAt(i, o3.matrix); }); pol.instanceMatrix.needsUpdate = true;
    cam.updateMatrixWorld();
    // rótulos
    rotula('est-0', movil ? -2.0 : -2.9, 0.62, 0, tramo(-0.12, -0.02, p) * (1 - tramo(0.15, 0.2, p))); rot['est-0'].classList.toggle('on', p > 0);
    PUERTAS.forEach((x, i) => { const n = `est-${i + 1}`, lejos = Math.abs(x - tx); rotula(n, x, 2.02, 0, nace * (1 - tramo(movil ? 1.5 : 3.0, movil ? 2.1 : 3.9, lejos)) * (1 - fin)); rot[n].classList.toggle('on', wx > x - 1.2); });
    rotula('est-4', FIN, movil ? -1.45 : -1.5, 0.9, tramo(0.88, 0.94, p));
    haces.forEach((h, i) => { const u = aU(mezcla(1.9, wx - (movil ? 0.2 : 2.0), tramo(0.2, 0.34, p))); h.curva.getPointAt(clamp(u, 0, 1), pt); const y = pt.y; rotula(`quien-${i}`, pt.x, y + (y > 0 ? -0.34 : 0.34), pt.z, tramo(0.19, 0.24, p) * (1 - tramo(0.78, 0.84, p)) * clamp((Math.abs(y) - (movil ? 0.7 : 0.45)) * 3)); });
    renderer.render(scene, cam);
  }
  L.viaje = { pinta, leer: () => p }; 
  // todo compilado y subido a la gráfica antes de empezar: sin tirones al aparecer cada pieza
  renderer.compile(scene, cam); scene.traverse((o) => { const m = o.material; if (m && m.map) renderer.initTexture(m.map); }); [t1, t2, t3].forEach((q) => renderer.initTexture(q));
  bucle(escena, pinta);
}

// =====================================================================
// PARA QUIÉN TRABAJAMOS: un taller que dibuja los siete objetos
// =====================================================================
function mural() {
  const filas = $$('[data-tipo]'); if (!filas.length) return;
  const AZ = () => cristal(0x173f7c, 0x3a86e4, { celda: 0.42, talla: 0.34, filo: 0.6 }), CI = () => cristal(0x2f8fc0, 0x8fe2f7, { celda: 0.36, talla: 0.34, filo: 0.6 }), BL = () => cristal(0xb4c8e6, 0xffffff, { celda: 0.4, talla: 0.22, filo: 0.4 }), OS = () => cristal(0x081a3a, 0x12336b, { celda: 0.6, talla: 0.14, filo: 0.25 });
  const plano = (w, h, c, x, y, z) => malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c }), x, y, z);
  const ent = (k, i, n = 6) => rebote(k * (1 + n * 0.12) - i * 0.12);
  const persona = (m) => { const g = new THREE.Group(); g.add(malla(new THREE.CylinderGeometry(0.1, 0.21, 0.5, 6), m, 0, 0.25, 0), malla(new THREE.IcosahedronGeometry(0.16, 0), m, 0, 0.68, 0)); return g; };
  const HACER = {
    saas() { // un panel de control que se mueve solo
      const g = new THREE.Group(), pan = new THREE.Group(); g.add(pan);
      pan.add(malla(geoBloque(3.3, 2.15, 0.16, 0.16, 0.05), AZ()), malla(geoBloque(3.08, 1.93, 0.06, 0.1, 0.01), OS(), 0, 0, 0.07));
      pan.add(plano(0.55, 0.08, C.blanco, -1.15, 0.78, 0.115)); [0, 1, 2].forEach((i) => pan.add(plano(0.09, 0.09, i ? C.vivo : C.cian, 1.05 + i * 0.16, 0.78, 0.115)));
      const bs = [0.5, 0.75, 0.62, 0.95, 1.2].map((h, i) => { const b = malla(geoBloque(0.22, 1, 0.3, 0.04, 0.02).translate(0, 0.5, 0), i === 4 ? BL() : i % 2 ? CI() : AZ(), -1.25 + i * 0.31, -0.82, 0.24); b.h0 = h; pan.add(b); return b; });
      const ro = new THREE.Group(); ro.position.set(0.92, -0.12, 0.26); const gajo = (a, b, m) => { const s = new THREE.Shape(); s.absarc(0, 0, 0.56, a, b, false); s.absarc(0, 0, 0.3, b, a, true); return malla(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 14 }), m); }; const gj = [gajo(0, 2.9, CI()), gajo(3.0, 4.9, AZ()), gajo(5.0, 6.18, BL())]; gj.forEach((q) => ro.add(q)); pan.add(ro);
      const av = new THREE.Group(); av.add(malla(geoBloque(1.15, 0.42, 0.14, 0.09, 0.03), BL()), plano(0.16, 0.16, C.vivo, -0.36, 0, 0.08), plano(0.5, 0.06, C.lobo, 0.12, 0.06, 0.08), plano(0.32, 0.05, 0x8093B3, 0.03, -0.07, 0.08)); av.children[1].rotation.z = Math.PI / 4; pan.add(av);
      return { g, ry: -0.5, rx: 0.2, vive(t, k, h) { bs.forEach((b, i) => { b.scale.y = Math.max(0.02, (b.h0 + Math.sin(t * (1.2 + h * 2) + i * 1.3) * 0.16) * ent(k, i)); }); ro.rotation.z = t * (0.35 + h * 1.4); gj.forEach((q, i) => q.position.set(Math.cos([1.45, 3.95, 5.6][i]) * 0.09 * h, Math.sin([1.45, 3.95, 5.6][i]) * 0.09 * h, 0)); ro.scale.setScalar(Math.max(0.01, ent(k, 2))); av.position.set(1.2, 1.02 + Math.sin(t * 1.4) * 0.06, 0.55 + h * 0.3); av.scale.setScalar(Math.max(0.01, ent(k, 5))); } };
    },
    apps() { // un móvil del que saltan las apps
      const g = new THREE.Group(); g.add(malla(geoBloque(1.55, 2.95, 0.24, 0.2, 0.06), AZ()), malla(geoBloque(1.36, 2.74, 0.06, 0.14, 0.01), OS(), 0, 0, 0.11), plano(0.4, 0.07, C.vivo, 0, 1.2, 0.15));
      const ms = [CI, BL, AZ, AZ, CI, BL, BL, AZ, CI], ic = ms.map((m, i) => { const q = new THREE.Group(); q.add(malla(geoBloque(0.35, 0.35, 0.16, 0.08, 0.025), m())); q.x0 = (i % 3 - 1) * 0.42; q.y0 = 0.72 - Math.floor(i / 3) * 0.47; g.add(q); return q; });
      const dk = malla(geoBloque(1.2, 0.36, 0.1, 0.1, 0.02), CI(), 0, -1.02, 0.18); g.add(dk);
      const av = new THREE.Group(); av.add(malla(geoBloque(0.3, 0.3, 0.12, 0.07, 0.02), BL())); g.add(av);
      return { g, ry: 0.55, rx: 0.16, vive(t, k, h) { ic.forEach((q, i) => { const s = Math.max(0, Math.sin(t * 1.3 - i * 0.7)), e = ent(k, i, 9); q.position.set(q.x0 * (1 + h * 0.45), q.y0 * (1 + h * 0.18), 0.2 + s * s * 0.55 + h * 0.6 + (1 - clamp(e)) * 2); q.rotation.y = s * 0.5; q.rotation.z = s * 0.1; q.scale.setScalar(Math.max(0.01, e)); }); const s0 = Math.max(0, Math.sin(t * 1.3)); av.position.set(ic[1].position.x + 0.2, ic[1].position.y + 0.2, ic[1].position.z + 0.12); av.scale.setScalar(0.55 + 0.12 * Math.sin(t * 5)); dk.scale.setScalar(Math.max(0.01, ent(k, 6, 9))); } };
    },
    info() { // un curso: vídeo con su play y las lecciones detrás
      const g = new THREE.Group(); const fi = [2, 1, 0].map((i) => { const q = new THREE.Group(); q.add(malla(geoBloque(2.7, 1.7, 0.14, 0.18, 0.04), i === 1 ? CI() : AZ())); q.i = i; g.add(q); return q; }); const f = fi[2];
      f.add(malla(geoBloque(2.5, 1.5, 0.05, 0.12, 0.01), OS(), 0, 0, 0.06)); const pl = new THREE.Group(); pl.add(malla(geoForma(poli(8, 0.5, Math.PI / 8), 0.18, 0.04), CI()), malla(geoForma([[-0.15, -0.23], [0.27, 0], [-0.15, 0.23]], 0.14, 0.02), BL(), 0, 0, 0.13)); pl.position.set(0, 0.1, 0.26); f.add(pl);
      f.add(plano(2.1, 0.06, 0x20508E, 0, -0.56, 0.095)); const ba = plano(1, 0.06, C.cian, 0, -0.56, 0.098); ba.geometry.translate(0.5, 0, 0); ba.position.x = -1.05; f.add(ba); const pu = malla(new THREE.OctahedronGeometry(0.1), BL(), 0, -0.56, 0.14); f.add(pu);
      const on = [0, 1, 2].map(() => { const r = malla(new THREE.RingGeometry(0.56, 0.6, 8, 1, Math.PI / 8), new THREE.MeshBasicMaterial({ color: C.cian, transparent: true, depthWrite: false })); r.position.set(0, 0.1, 0.2); f.add(r); return r; });
      return { g, ry: -0.48, rx: 0.2, esc: 0.84, vive(t, k, h) { fi.forEach((q) => { const e = clamp(ent(k, q.i)); q.position.set(q.i * (0.24 + h * 0.2) - 0.2, q.i * (0.27 + h * 0.1) - 0.25 + Math.sin(t * 1.1 - q.i * 0.7) * 0.05, -q.i * (0.5 + h * 0.25) + (1 - e) * -3); q.scale.setScalar(Math.max(0.01, e)); }); const b = (t * (0.09 + h * 0.1)) % 1; ba.scale.x = Math.max(0.001, 2.1 * b); pu.position.x = -1.05 + 2.1 * b; pu.rotation.y = t; pl.scale.setScalar(1 + 0.05 * Math.sin(t * 3) + h * 0.15); pl.rotation.y = Math.sin(t * 0.9) * 0.25; on.forEach((r, i) => { const w = (t * 0.45 + i / 3) % 1; r.scale.setScalar(1 + w * 1.1); r.material.opacity = (1 - w) * 0.5; }); } };
    },
    academia() { // birrete sobre libros
      const g = new THREE.Group(), li = [[2.3, 0.36, 1.6, AZ, -1.25, 0.1], [2.05, 0.32, 1.45, BL, -0.9, -0.14], [2.15, 0.34, 1.5, CI, -0.56, 0.06]].map(([w, h, f, m, y, r]) => { const q = new THREE.Group(); q.add(malla(geoBloque(w, h, f, 0.06, 0.03), m()), malla(geoBloque(w - 0.1, h * 0.55, f - 0.06, 0.02, 0.01), BL(), 0.1, 0, 0.05)); q.y0 = y; q.r0 = r; g.add(q); return q; });
      const b = new THREE.Group(); const ta = malla(geoBloque(2.05, 2.05, 0.12, 0.12, 0.035), AZ()); ta.rotation.set(-Math.PI / 2, 0, Math.PI / 4); b.add(ta, malla(new THREE.CylinderGeometry(0.62, 0.7, 0.46, 8), OS(), 0, -0.26, 0), malla(new THREE.OctahedronGeometry(0.1), CI(), 0, 0.1, 0));
      const co = new THREE.Group(); co.position.set(0, 0.08, 0); const cu = malla(new THREE.BoxGeometry(1.2, 0.035, 0.035), CI(), 0.6, 0, 0); co.add(cu); const bo = new THREE.Group(); bo.position.set(1.2, 0, 0); bo.add(malla(new THREE.BoxGeometry(0.035, 0.6, 0.035), CI(), 0, -0.3, 0), malla(new THREE.CylinderGeometry(0.06, 0.14, 0.36, 6), CI(), 0, -0.74, 0)); co.add(bo); co.rotation.y = -0.75; b.add(co); g.add(b);
      return { g, ry: 0.42, rx: 0.36, vive(t, k, h) { li.forEach((q, i) => { const e = ent(k, i); q.position.y = q.y0 + (1 - clamp(e)) * -2 + h * i * 0.1; q.rotation.y = q.r0 + Math.sin(t * 0.7 + i) * 0.05 + h * (i - 1) * 0.35; q.scale.setScalar(Math.max(0.01, clamp(e))); }); const e = ent(k, 4); b.position.y = 0.42 + Math.sin(t * 1.2) * 0.1 + h * 0.5 + (1 - e) * 2.4; b.rotation.set(Math.sin(t * 0.9) * 0.08, t * h * 0.0 + Math.sin(t * 0.5) * 0.25 + h * 0.8, 0.1); bo.rotation.z = Math.sin(t * 2.2) * 0.28; bo.rotation.x = Math.cos(t * 1.7) * 0.2; } };
    },
    coach() { // alguien sube, escalón a escalón, hasta su bandera
      const g = new THREE.Group(), N = 5, es = Array.from({ length: N }, (_, i) => { const h = 0.36 + i * 0.4, q = malla(geoBloque(0.62, h, 1.05, 0.05, 0.03).translate(0, h / 2, 0), i === N - 1 ? CI() : AZ(), -1.4 + i * 0.64, -1.35, 0); q.h = h; g.add(q); return q; });
      const yo = persona(BL()); g.add(yo); const ot = persona(CI()); ot.position.set(1.42, 0.62, -0.28); ot.scale.setScalar(0.94); g.add(ot);
      const ba = new THREE.Group(); ba.position.set(1.16, 0.62, 0.3); ba.add(malla(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), BL(), 0, 0.65, 0)); const te = malla(geoForma([[0, 0], [0.72, 0.2], [0, 0.46]], 0.06, 0.012), CI(), -0.02, 0.82, 0); te.rotation.y = Math.PI; ba.add(te); g.add(ba);
      return { g, ry: -0.42, rx: 0.24, esc: 0.88, y: -0.14, vive(t, k, h) { es.forEach((q, i) => { q.scale.y = Math.max(0.01, ent(k, i)); }); const c = (t * (0.62 + h * 0.5)) % (N + 1.2), i = Math.min(N - 1, Math.floor(c)), f = i < N - 1 ? tramo(0.35, 1, c - i) : 0, y0 = -1.35 + es[i].h, y1 = i < N - 1 ? -1.35 + es[i + 1].h : y0; const fest = c > N - 1 ? Math.abs(Math.sin((c - N + 1) * 7)) * 0.3 : 0; yo.position.set(-1.4 + (i + f) * 0.64 - (i === N - 1 ? 0.05 : 0), mezcla(y0, y1, f) + Math.sin(f * Math.PI) * 0.34 + fest, 0.22); yo.rotation.z = Math.sin(f * Math.PI) * -0.16; yo.scale.setScalar(Math.max(0.01, ent(k, 3)) * (c > N + 0.9 ? (N + 1.2 - c) / 0.3 : c < 0.2 ? c / 0.2 : 1)); ot.position.y = 0.65 + Math.abs(Math.sin(t * 2.4)) * 0.07; ot.scale.setScalar(0.94 * Math.max(0.01, ent(k, 5))); te.rotation.y = Math.PI + Math.sin(t * 3) * 0.3; ba.scale.setScalar(Math.max(0.01, ent(k, 5))); } };
    },
    tienda() { // la bolsa de la marca, y los pedidos que entran
      const g = new THREE.Group(), bo = new THREE.Group(); g.add(bo); const cu = geoForma([[-0.95, -1.05], [0.95, -1.05], [1.1, 0.72], [-1.1, 0.72]], 0.9, 0.05); bo.add(malla(cu, AZ(), 0, -0.25, 0)); bo.add(malla(geoBloque(1.95, 0.06, 0.72, 0.02, 0.01), OS(), 0, 0.47, 0));
      [-0.28, 0.28].forEach((z) => { const a = malla(new THREE.TorusGeometry(0.46, 0.05, 6, 12, Math.PI), CI(), 0, 0.46, z); bo.add(a); }); const lo = lobo(); lo.scale.setScalar(0.52); lo.position.set(0, -0.36, 0.5); const ro = malla(geoForma([[0, 0.42], [0.42, 0], [0, -0.42], [-0.42, 0]], 0.14, 0.03), CI(), 0, -0.36, 0.5); const ri = malla(geoForma([[0, 0.2], [0.2, 0], [0, -0.2], [-0.2, 0]], 0.12, 0.02), BL(), 0, -0.36, 0.6); bo.add(ro, ri);
      const ca = [BL, CI, AZ, CI].map((m, i) => { const q = new THREE.Group(), s = 0.5 + (i % 2) * 0.1; q.add(malla(geoBloque(s, s * 0.8, s, 0.04, 0.02), m()), malla(new THREE.BoxGeometry(0.09, s * 0.82, s * 1.02), i % 2 ? BL() : CI())); g.add(q); return q; });
      const et = new THREE.Group(); et.position.set(1.0, 0.5, 0.3); const eb = new THREE.Group(); eb.add(malla(geoForma([[-0.2, -0.62], [0.2, -0.62], [0.2, -0.14], [0, 0.04], [-0.2, -0.14]], 0.07, 0.015), BL())); et.add(eb); bo.add(et);
      return { g, ry: 0.45, rx: 0.24, vive(t, k, h) { const e = Math.max(0.01, ent(k, 0)); bo.scale.setScalar(e); ca.forEach((q, i) => { const w = (t * (0.24 + h * 0.2) + i / 4) % 1, a = 1.75 * (1 - w) * (i % 2 ? 1 : -1); q.position.set(a, 0.55 + Math.sin(w * Math.PI) * 1.25 - w * 0.7, 0.1); q.rotation.set(w * 3, w * 4 + i, 0); q.scale.setScalar(Math.max(0.01, Math.min(1, w * 6) * (w > 0.82 ? (1 - w) / 0.18 : 1) * clamp(ent(k, 4)))); const ap = Math.max(0, 1 - Math.abs(w - 0.93) / 0.07); if (ap > 0) bo.scale.set(e * (1 + ap * 0.045), e * (1 - ap * 0.05), e * (1 + ap * 0.045)); }); eb.rotation.z = Math.sin(t * 2) * 0.3; ro.rotation.y = ri.rotation.y = Math.sin(t) * 0.35; } };
    },
    agencia() { // un estudio pequeño con las luces encendidas y su gente
      const g = new THREE.Group(); const su = malla(geoBloque(3.5, 2.1, 0.14, 0.3, 0.04), OS(), 0, -1.32, 0); su.rotation.x = -Math.PI / 2; g.add(su);
      const ed = [[1.5, 2.3, 1.1, AZ, -0.45, 0], [1.15, 1.35, 1.0, CI, 0.92, 0.06]].map(([w, h, f, m, x, z]) => { const q = new THREE.Group(); q.add(malla(geoBloque(w, h, f, 0.1, 0.04).translate(0, h / 2, 0), m())); q.position.set(x, -1.26, z); g.add(q); return q; });
      const ve = []; const vent = (q, x, y, z, w = 0.26, h = 0.3) => { const v = plano(w, h, C.blanco, x, y, z); q.add(v); ve.push(v); }; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (j || i !== 1) vent(ed[0], -0.44 + i * 0.44, 0.5 + j * 0.6, 0.556); for (let i = 0; i < 2; i++) vent(ed[1], -0.26 + i * 0.52, 0.92, 0.506, 0.34, 0.32); ed[0].add(plano(0.34, 0.56, C.cian, 0, 0.34, 0.557)); ed[1].add(plano(0.86, 0.34, 0x0B1A36, 0, 0.36, 0.506));
      const te = malla(geoForma([[-0.62, 0], [0.62, 0], [0.36, 0.42], [-0.36, 0.42]], 0.8, 0.03), BL(), 0, 2.3, 0); ed[0].add(te); const an = malla(new THREE.OctahedronGeometry(0.17), CI(), 0, 3.0, 0); ed[0].add(an);
      const ge = [BL, CI, BL].map((m, i) => { const q = persona(m()); q.position.set([-1.15, 0.2, 1.05][i], -1.24, [0.78, 0.92, 0.84][i]); q.scale.setScalar(0.72); g.add(q); return q; });
      const a = new THREE.Color(0x173f7c), b = new THREE.Color(0xDFF3FF); return { g, ry: -0.5, rx: 0.3, esc: 0.84, y: -0.12, vive(t, k, h) { ed.forEach((q, i) => q.scale.set(1, Math.max(0.01, ent(k, i * 2)), 1)); ve.forEach((v, i) => v.material.color.copy(a).lerp(b, h > 0.5 ? 1 : tramo(-0.1, 0.35, Math.sin(t * 0.7 + i * 2.4)))); an.position.y = 2.98 + Math.sin(t * 1.6) * 0.07; an.rotation.y = t; ge.forEach((q, i) => { q.position.y = -1.24 + Math.abs(Math.sin(t * (1.6 + h * 3) + i * 1.1)) * (0.05 + h * 0.22); q.rotation.y = Math.sin(t * 0.8 + i * 2) * 0.6; q.scale.setScalar(0.72 * Math.max(0.01, ent(k, 3 + i))); }); } };
    },
  };
  const taller = d.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 1.75), renderer = crearRenderer(taller, 1); let tw = 0, th = 0;
  const cam = new THREE.PerspectiveCamera(26, 9 / 7, 0.1, 40); cam.position.set(0, 0, 7.5);
  const items = filas.map((f, i) => ({ f, i, cv: $('canvas', f), caja: $('.ns-mini', f), hace: HACER[f.dataset.tipo], obj: null, k: 0, h: 0, sobre: 0, visto: false, x: 0, gy: 0, gx: 0, my: 0, mx: 0 }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { const it = items.find((q) => q.f === e.target); it.visto = e.isIntersecting; }), { rootMargin: '10%' });
  items.forEach((it) => { it.ctx = it.cv.getContext('2d'); io.observe(it.f); it.f.addEventListener('pointerenter', () => { it.sobre = 1; }); it.f.addEventListener('pointerleave', () => { it.sobre = 0; it.my = it.mx = 0; }); if (fino) it.f.addEventListener('pointermove', (e) => { const r = it.caja.getBoundingClientRect(); it.my = clamp((e.clientX - r.left - r.width / 2) / innerWidth, -0.5, 0.5) * 1.6; it.mx = clamp((e.clientY - r.top - r.height / 2) / innerHeight, -0.5, 0.5) * 1.0; }); });
  const monta = (it) => { if (it.obj) return; it.obj = it.hace(); it.sc = new THREE.Scene(); it.luz = halo(C.vivo, 4.1, 0.42); it.luz.position.z = -2; it.sc.add(it.luz, it.obj.g); renderer.compile(it.sc, cam); };
  const ocio = window.requestIdleCallback || ((f) => setTimeout(f, 200)); const siguiente = (i) => { if (i < items.length) ocio(() => { monta(items[i]); siguiente(i + 1); }); }; siguiente(0); // se tallan de uno en uno en ratos libres
  function pinta(t, dt) {
    const H = innerHeight, estrecho = innerWidth <= 700;
    items.forEach((it) => {
      if (!it.visto) return; const r = it.f.getBoundingClientRect(), c = (r.top + r.height / 2) / H;
      const x = L.quietos ? 0 : (c - 0.5) * (estrecho ? 7 : 8) * (it.i % 2 ? 1 : -1); it.f.style.transform = `translate3d(${x.toFixed(2)}vw, 0, 0)`;
      const ya = c < 0.86 || L.quietos; if (ya) it.f.classList.add('on'); monta(it);
      it.luz.material.opacity = 0.4 * it.k; it.k = L.quietos ? 1 : clamp(it.k + (ya ? dt / 1.25 : 0)); const cen = estrecho && !fino ? tramo(0.26, 0.04, Math.abs(c - 0.5)) : 0; it.h += (Math.max(it.sobre && fino ? 1 : 0, cen) - it.h) * Math.min(1, dt * 5);
      it.gy += (it.my - it.gy) * Math.min(1, dt * 5); it.gx += (it.mx - it.gx) * Math.min(1, dt * 5);
      const o = it.obj; o.vive(t, it.k, it.h); o.g.rotation.set(o.rx + it.gx, o.ry + it.gy + (L.quietos ? 0 : clamp(c - 0.5, -0.5, 0.5) * 0.7) + Math.sin(t * 0.5 + it.i) * 0.06, 0); o.g.scale.setScalar((0.98 + it.h * 0.05) * (o.esc || 1)); o.g.position.y = o.y || 0;
      const w = Math.round(it.caja.clientWidth * dpr), h = Math.round(it.caja.clientHeight * dpr); if (!w) return; if (tw !== w || th !== h) { renderer.setSize(w, h, false); tw = w; th = h; } if (it.cv.width !== w || it.cv.height !== h) { it.cv.width = w; it.cv.height = h; }
      renderer.render(it.sc, cam); it.ctx.clearRect(0, 0, w, h); it.ctx.drawImage(taller, 0, 0);
    });
  }
  L.mural = { pinta, items }; bucle($('[data-mural]'), pinta);
}
