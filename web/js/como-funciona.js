/* LPPS v4 · /como-funciona/: un solo viaje de cristal.
   Las mismas ~400 esquirlas son la voz de la llamada, las tres respuestas, tu web vieja, la nueva, sus cambios y la publicada;
   después, lo que necesitamos de ti cae en la mesa y el lobo te entrega la llave. T = acto + avance (0-,5 quieto; ,5-1 paso al siguiente). */
import { THREE, C, webgl, crearRenderer, textura, cristal, geoBloque, geoForma, poli, malla, lobo, halo, pantalla, css, escribe, camino, haz, geoEsquirlas, GOLPE, objHosting, objDominio, objLlave, marcoWeb, bucle, clamp, mezcla, tramo, sale, rebote, GLSL_LUZ } from './cf-cristal.js';
import { crearEsquirlas, relieve, despedida } from './cf-esquirlas.js';
import { estadosVivos } from './cf-estados.js';

const d = document, html = d.documentElement, L = window.LPPS || {}, reducido = !!L.reducido;
const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

// ---------- arranque: los cuatro estados se encienden de izquierda a derecha; al pulsar, baja a su paso ----------
const estados = $$('.cf-estado');
const encenderEstados = () => { const pausas = reducido ? [0, 0, 0, 0] : [0, 380, 700, 980]; estados.forEach((e, i) => setTimeout(() => e.classList.add('encendido'), pausas[i])); };
(L.cargaLista || Promise.resolve()).then(() => setTimeout(encenderEstados, html.classList.contains('entrando') ? 750 : 450));
$$('[data-ir]').forEach((a) => a.addEventListener('click', (e) => {
  const destino = d.getElementById(a.dataset.ir); if (!destino) return;
  e.preventDefault();
  const y = destino.getBoundingClientRect().top + scrollY + (html.classList.contains('con3d') ? 4 : -40);
  L.irA ? L.irA(y) : scrollTo({ top: y });
  history.replaceState(null, '', `#${a.dataset.ir}`);
  setTimeout(() => { destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true }); }, reducido ? 0 : 1100);
}));

const viaje = $('[data-viaje]');
if (viaje && !reducido && webgl()) iniciar().catch((e) => { console.warn('viaje 3D', e); html.classList.remove('con3d'); window.ScrollTrigger && ScrollTrigger.refresh(); });

async function iniciar() {
  html.classList.add('con3d');
  const escena = $('[data-escena]'), lienzo = $('[data-lienzo]'), actos = $$('.cf-acto', viaje);
  const mqM = matchMedia('(max-width: 900px)');
  window.ScrollTrigger && ScrollTrigger.refresh();
  if (location.hash) { const h = $(location.hash); h && L.irA && L.irA(h.getBoundingClientRect().top + scrollY + 4); }
  const renderer = crearRenderer(lienzo, mqM.matches ? 1.5 : 1.75);
  await (d.fonts ? Promise.all([d.fonts.ready, d.fonts.load('700 20px "Mona Sans"')]) : null);
  const [tVieja, tHalo] = await Promise.all([textura('halo-vieja-1600.webp'), textura('cf-halo-0.webp')]);
  const geo = geoEsquirlas({ cortes: [-1 / 3, 1 / 3] }); estadosVivos({ geo, tVieja, tHalo }).catch((e) => console.warn('estados 3D', e));

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60); cam.position.z = 8;
  const mundo = new THREE.Group(); scene.add(mundo);
  const MEDIO = 8 * Math.tan(THREE.MathUtils.degToRad(16)); // media altura visible en z = 0

  // ---------- las esquirlas ----------
  const web = new THREE.Group(); mundo.add(web);
  const { malla: esq, u } = crearEsquirlas(geo, { tO: tVieja, tA: tHalo }); web.add(esq);
  // las tres respuestas, en letras con volumen sobre su losa (el texto accesible sigue en el HTML)
  const letras = $$('.cf-resp').map((e, i) => { const g = new THREE.Group(), k = relieve(e.querySelector('dt').textContent, { alto: 0.37, max: 2.92, fondo: 0.14, brillo: 0.75 }), r = relieve(e.querySelector('dd').textContent, { alto: 0.182, max: 2.92, fondo: 0.05, peso: 750, ancho: 'normal', cara: 0xBDEBFA, brillo: 0.25, capas: 5 }); k.position.set(-1.46, -0.008 + (0.37 - k.tam) * 0.22 - k.tam * 0.3 - 0.12, 0); r.position.set(-1.455, -0.262 - r.tam * 0.3 - 0.12, 0); g.add(k, r); g.k = k; g.r = r; g.b = 2 - i; web.add(g); return g; });
  const luzWeb = halo(C.vivo, 6.4, 0.5); luzWeb.position.z = -0.7; luzWeb.scale.set(7, 5, 1); web.add(luzWeb);
  const destello = halo(C.cian, 3.4, 0); destello.position.set(GOLPE[0], GOLPE[1], 0.3); web.add(destello);

  // ---------- 04 · la montura: base, dominio y hosting, unidos por el hilo de luz ----------
  const mont = new THREE.Group(); mundo.add(mont);
  const base = malla(geoBloque(3.0, 0.3, 0.95, 0.1, 0.05), cristal(0x173f7c, 0x3a80dc, { celda: 0.34, talla: 0.36, filo: 0.7 }), 0, -0.98, 0); mont.add(base);
  const ranura = malla(geoBloque(2.5, 0.05, 0.16, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: C.cian }), 0, -0.82, 0); mont.add(ranura);
  const urlB = pantalla(2.2, 0.24, (x, w, h) => { x.fillStyle = css(C.blanco); escribe(x, 'https://tudominio.es', w / 2, h / 2, 0.16, { peso: 650, alinea: 'center', base: 'middle' }); }, 380); urlB.position.set(0, -0.98, 0.482); mont.add(urlB);
  const dom4 = objDominio('tu dominio'), hos4 = objHosting(); dom4.position.set(-0.98, -1.62, 0.5); hos4.position.set(1.0, -1.6, 0.4); hos4.scale.setScalar(0.8); mont.add(dom4, hos4);
  const rotHos = pantalla(1.1, 0.24, (x, w, h) => { x.fillStyle = css(C.blanco); escribe(x, 'tu hosting', w / 2, h / 2, 0.165, { peso: 650, alinea: 'center', base: 'middle' }); }, 420); rotHos.position.set(1.0, -2.02, 0.65); mont.add(rotHos);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const hilos = [new THREE.CatmullRomCurve3([v3(-1.2, -1.42, 0.5), v3(-1.22, -1.26, 0.7), v3(-0.75, -1.22, 0.75), v3(-0.35, -1.2, 0.6), v3(-0.3, -1.1, 0.4)]), new THREE.CatmullRomCurve3([v3(1.05, -1.36, 0.45), v3(1.02, -1.24, 0.7), v3(0.7, -1.24, 0.76), v3(0.35, -1.2, 0.6), v3(0.3, -1.1, 0.4)])].map((c, i) => { const h = haz(c, 0.02, i ? C.vivo : C.cian, { seg: 60 }); mont.add(h); return h; });

  // ---------- 05 · la mesa y lo que nos traes ----------
  const mesa = new THREE.Group(); mundo.add(mesa);
  const tabla = malla(geoForma([[-1.85, -0.2], [-1.45, -0.72], [1.45, -0.72], [1.85, -0.2], [1.5, 0.62], [-1.5, 0.62]], 0.16, 0.05), cristal(0x12356c, 0x2f74cf, { celda: 0.42, talla: 0.3, filo: 0.8 })); tabla.rotation.x = -Math.PI / 2; tabla.position.y = -0.08; mesa.add(tabla);
  const luzMesa = halo(C.vivo, 5, 0.55); luzMesa.scale.set(5.4, 2.2, 1); luzMesa.position.set(0, -0.25, -0.8); mesa.add(luzMesa);
  const cosas = [];
  { // la llamada: un móvil con la voz en marcha
    const g = new THREE.Group(); g.add(malla(geoBloque(0.74, 1.42, 0.12, 0.1, 0.03), cristal(0x2f74cf, 0x8fd8f2, { celda: 0.4, talla: 0.25, filo: 0.5 })));
    const p = pantalla(0.64, 1.3, () => {}, 340); p.position.z = 0.062; g.add(p);
    const caras = $$('.pie-lobo path').map((q) => [q.getAttribute('fill'), new Path2D(q.getAttribute('d'))]);
    let ult = -1;
    g.vive = (t) => { const f = Math.floor(t * 14); if (f === ult) return; ult = f; p.redibuja((x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0E2A5C'); gr.addColorStop(1, '#050F24'); x.fillStyle = gr; camino(x, 0, 0, w, h, 0.07); x.fill();
      x.save(); x.translate(w / 2 - 0.115, 0.2); x.scale(0.00125, 0.00125); x.translate(-107, -79); caras.forEach(([c, q]) => { x.fillStyle = c; x.fill(q); }); x.restore();
      x.fillStyle = css(C.blanco); escribe(x, 'LPPS', w / 2, 0.63, 0.095, { peso: 800, ancho: 'expanded', alinea: 'center' });
      for (let i = 0; i < 13; i++) { const a = 0.03 + 0.13 * Math.abs(Math.sin(t * 5 + i * 0.9) * Math.sin(t * 2.3 + i * 0.5)); x.fillStyle = i % 3 ? css(C.cian) : css(C.blanco); x.fillRect(0.08 + i * 0.0375, 0.82 - a / 2, 0.02, a); }
      x.save(); x.translate(w / 2, 1.09); x.rotate(Math.PI / 4); x.fillStyle = css(C.cian); x.fillRect(-0.075, -0.075, 0.15, 0.15); x.restore();
    }); }; g.base = 0.71; g.x = -1.12; g.ry = 0.32; cosas.push(g); }
  { // logo y fotos
    const g = new THREE.Group(); const fotos = [];
    const F = [[-0.34, 0.5, -0.16, 0.13], [0.36, 0.55, -0.1, -0.11], [0.02, 0.72, -0.24, 0.02]];
    F.forEach(([x, y, z, r], i) => { const q = new THREE.Group(); q.add(malla(geoBloque(0.66, 0.84, 0.04, 0.03, 0.01), cristal(0xc4d5ee, 0xffffff, { celda: 2, talla: 0.04, filo: 0 }))); const f = malla(new THREE.PlaneGeometry(0.56, 0.62), new THREE.MeshBasicMaterial({ color: 0x20508E }), 0, 0.06, 0.022); textura(`cf-foto-${i}.webp`).then((t) => { t.repeat.set(1, 0.886); t.offset.set(0, 0.08); f.material.map = t; f.material.color.set(0xffffff); f.material.needsUpdate = true; }); q.add(f); q.position.set(x, y, z); q.rotation.z = r; q.r0 = r; g.add(q); fotos.push(q); });
    const pl = new THREE.Group(); pl.add(malla(geoBloque(0.86, 0.4, 0.16, 0.1, 0.035), cristal(0x2f8fc0, 0x8fe2f7, { celda: 0.24, talla: 0.35, filo: 0.6 }))); const tl = pantalla(0.8, 0.3, (x, w, h) => { x.fillStyle = css(C.noche); escribe(x, 'HALO', w / 2 + 0.02, h / 2 + 0.01, 0.17, { peso: 650, ancho: 'expanded', alinea: 'center', base: 'middle', esp: 0.2 }); }, 420); tl.position.z = 0.083; pl.add(tl); pl.position.set(0, 0.2, 0.28); g.add(pl);
    g.vive = (t) => fotos.forEach((q, i) => { q.rotation.z = q.r0 + Math.sin(t * 1.1 + i * 2) * 0.03; }); g.base = 0; g.x = 0.06; g.ry = -0.05; cosas.push(g); }
  { // la información de lo que vendes: hojas y una etiqueta
    const g = new THREE.Group(); const hoja = (z, r, dib) => { const q = new THREE.Group(); q.add(malla(geoForma([[-0.44, -0.6], [0.44, -0.6], [0.44, 0.42], [0.26, 0.6], [-0.44, 0.6]], 0.035, 0.008), cristal(0xb9cdea, 0xffffff, { celda: 3, talla: 0.03, filo: 0 }))); if (dib) { const p = pantalla(0.88, 1.2, dib, 340); p.position.z = 0.019; q.add(p); } q.position.set(0, 0.6, z); q.rotation.z = r; g.add(q); return q; };
    hoja(-0.12, -0.12); hoja(-0.06, 0.06);
    hoja(0, -0.02, (x, w) => { x.fillStyle = css(C.lobo); ['Lámparas', 'hechas a mano'].forEach((s, i) => escribe(x, s, 0.09, 0.22 + i * 0.115, 0.098, { peso: 800 })); x.fillStyle = css(C.lobo, 0.28); [0.7, 0.62, 0.68, 0.4].forEach((l, i) => x.fillRect(0.09, 0.46 + i * 0.075, l, 0.024)); x.fillStyle = css(C.cian); x.fillRect(0.09, 0.84, 0.3, 0.24); x.fillStyle = css(C.vivo); x.beginPath(); x.moveTo(0.44, 1.08); x.lineTo(0.6, 0.82); x.lineTo(w - 0.09, 1.08); x.fill(); });
    const et = new THREE.Group(); et.add(malla(geoForma([[-0.2, -0.3], [0.2, -0.3], [0.2, 0.16], [0, 0.34], [-0.2, 0.16]], 0.06, 0.015, [poli(6, 0.045).map(([x, y]) => [x, y + 0.19])]), cristal(0x2f8fc0, 0x8fe2f7, { celda: 0.2, talla: 0.35 }))); et.position.set(0.42, 0.34, 0.2); et.rotation.z = -0.25; g.add(et);
    g.vive = (t) => { et.rotation.z = -0.25 + Math.sin(t * 1.7) * 0.12; }; g.base = 0; g.x = 1.18; g.ry = -0.35; cosas.push(g); }
  cosas.forEach((g) => mesa.add(g));

  // ---------- el lobo (05 y 06) y la llave ----------
  const lob = lobo({ enc: 0 }); mundo.add(lob); const luzLobo = halo(C.vivo, 5, 0); luzLobo.position.z = -0.8; lob.add(luzLobo);
  const mias = [objDominio(), objHosting(), marcoWeb(tHalo, 1.3)]; const cosas6 = new THREE.Group(); mundo.add(cosas6);
  mias.forEach((o) => { cosas6.add(o); o.ms = []; o.traverse((q) => q.material && q.material.uniforms && q.material.uniforms.uEnc && o.ms.push(q.material)); });
  const pant6 = mias[2].pant.material;
  const llave = objLlave(); mundo.add(llave); const luzLlave = halo(C.cian, 1.6, 0.7); llave.add(luzLlave);

  // todo lo del último acto sabe deshacerse
  const adios = despedida([lob, llave, ...mias], { parte: mqM.matches ? 0.55 : 1 }); scene.add(adios.polvo); const luzFin = halo(0xBFEFFF, 3, 0); scene.add(luzFin); let fondoVisto = -1, x0 = 0;

  // polvo de cristal: da profundidad a todo el viaje
  const pol = (() => { const n = mqM.matches ? 50 : 110, g = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: 0x3a7bd0, transparent: true, opacity: 0.55 }), n), o = new THREE.Object3D(); const P = Array.from({ length: n }, () => [(Math.random() - 0.5) * 11, (Math.random() - 0.5) * 7, -4.5 + Math.random() * 4.2, 0.4 + Math.random() * 1.3, Math.random() * 6]); scene.add(g); g.frustumCulled = false; return (t, T, q) => { g.visible = q > 0.01; if (g.visible) P.forEach((p, i) => { o.position.set(p[0], ((p[1] + t * 0.05 * p[3] + T * 1.1 * p[3] + 53.5) % 7) - 3.5, p[2]); o.rotation.set(t * 0.3 + p[4], t * 0.2 + p[4], 0); o.scale.setScalar(p[3] * q); o.updateMatrix(); g.setMatrixAt(i, o.matrix); }); g.instanceMatrix.needsUpdate = true; }; })();

  // ---------- medidas ----------
  let W = 1, H = 1, hw = 1, movil = false, cx = 0, s = 1, cy = 0, AR = 2, tope = 99, tops = [];
  function tam() {
    W = escena.clientWidth; H = escena.clientHeight; movil = mqM.matches; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); hw = MEDIO * cam.aspect; const tx = actos[1].querySelector('.cf-txt').getBoundingClientRect().left - escena.getBoundingClientRect().left; tope = mqM.matches ? 99 : ((tx - 14) / W * 2 - 1) * (hw / 8);
    if (movil) { const A = (Math.min(0.53 * H, H - 372) / H) * 2 * MEDIO; AR = A; s = Math.min(A / 3.15, (hw * 2 * 0.9) / 3.2); cx = 0; cy = MEDIO - A / 2 + 0.08; } else { s = Math.min(1.28, (hw * 2 * 0.51) / 3.2); cx = hw - 1.6 * s - 0.24; cy = 0; }
    movil ? u.uOnda.value.set(-(hw + 0.3) / s, (hw + 0.3) / s) : u.uOnda.value.set((-hw * 0.24 - cx) / s, (hw - cx) / s + 0.5);
    tops = actos.map((a) => a.offsetTop).concat(viaje.offsetHeight);
  }
  tam(); new ResizeObserver(tam).observe(viaje); addEventListener('resize', tam);
  const leerT = () => { const yy = -viaje.getBoundingClientRect().top; if (yy < 0) return yy / H; for (let i = 0; i < 6; i++) { const a = tops[i], b = tops[i + 1]; if (yy < b || i === 5) { const q = yy - a, quieto = b - a - H; if (i === 5) { const q1 = quieto * 0.52; return Math.min(6, 5 + (q < q1 ? 0.5 * (q / q1) : 0.5 + (0.5 * (q - q1)) / (quieto - q1))); } return i + (q < quieto ? 0.5 * (q / quieto) : 0.5 + 0.5 * ((q - quieto) / H)); } } return 0; };
  const pista = (T, P) => { if (T <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (T <= P[i][0]) return mezcla(P[i - 1][1], P[i][1], tramo(P[i - 1][0], P[i][0], T)); return P[P.length - 1][1]; };

  // ---------- rótulos: texto real colocado sobre la escena ----------
  const rot = {}; $$('[data-rot]', viaje).forEach((e) => { rot[e.dataset.rot] = e; e._o = -1; });
  const vv = v3(0, 0, 0);
  const rotula = (n, obj, x, y, z, op) => { const e = rot[n]; if (!e) return; op = clamp(op); if (op !== e._o) { e.style.opacity = op.toFixed(3); e.style.visibility = op < 0.01 ? 'hidden' : 'visible'; e._o = op; } if (op < 0.01) return; vv.set(x, y, z); obj.updateWorldMatrix(true, false); vv.applyMatrix4(obj.matrixWorld).project(cam); let px = (vv.x * 0.5 + 0.5) * W; if (n < 'cosa-3' && n > 'cosa') { const m = e.offsetWidth / 2 + 12; px = Math.min(px, W - m); } e.style.transform = `translate3d(${px.toFixed(1)}px, ${((-vv.y * 0.5 + 0.5) * H).toFixed(1)}px, 0) translate(var(--ax, 0), var(--ay, -50%))`; };

  // ---------- 03 · los cambios: con el scroll o a mano ----------
  const mandos = $$('[data-mando]'), rondas = $$('[data-ronda]'), hiloR = $('[data-rondas-hilo]');
  const tex = { 0: tHalo }; let bits = 0, mano = false, anim = null;
  const pide = async (n) => (tex[n] = tex[n] || await textura(`cf-halo-${n}.webp`).then((q) => { renderer.initTexture(q); return q; }));
  let pedidas = false; const precarga = () => { if (pedidas) return; pedidas = true; for (let i = 1; i < 8; i++) pide(i); };
  async function cambia(n) {
    if (n === bits) return; bits = n; mandos.forEach((m, i) => m.setAttribute('aria-pressed', String(!!(n & (1 << i)))));
    const t = await pide(n); if (n !== bits) return;
    if (anim) { anim.kill(); u.tA.value = u.uBar.value > 0.45 ? u.tB.value : u.tA.value; }
    u.tB.value = t; u.uBar.value = 0; pant6.map = t; pant6.needsUpdate = true;
    anim = gsap.to(u.uBar, { value: 1, duration: 1.15, ease: 'power2.inOut', onComplete: () => { u.tA.value = t; u.uBar.value = 0; anim = null; } });
  }
  mandos.forEach((m, i) => m.addEventListener('click', () => { mano = true; cambia(bits ^ (1 << i)); }));

  // ---------- 48 h: dos ruedas de cifras ----------
  const cuarenta = $('[data-48]'), ruedas = $$('[data-rueda]'); let en48 = false;
  const pon48 = (v) => { if (v === en48) return; en48 = v; ruedas.forEach((r, i) => gsap.to(r, { yPercent: v ? (i ? -80 : -40) : 0, duration: v ? 1.5 + i * 0.35 : 0.5, ease: v ? 'expo.inOut' : 'power2.out', overwrite: true })); };

  // ---------- ratón ----------
  const raton = { dentro: false, x: 0, y: 0, sx: 0, sy: 0, k: 0 }, ray = new THREE.Raycaster(), plano = new THREE.Plane(), nn = v3(0, 0, 1), pp = v3(0, 0, 0), ndc = new THREE.Vector2();
  const aPlano = (px, py) => { ndc.set(px, py); ray.setFromCamera(ndc, cam); web.updateWorldMatrix(true, false); nn.set(0, 0, 1).transformDirection(web.matrixWorld); pp.setFromMatrixPosition(web.matrixWorld); plano.setFromNormalAndCoplanarPoint(nn, pp); const r = ray.ray.intersectPlane(plano, pp); return r ? web.worldToLocal(r) : null; };
  if (L.fino) addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = escena.getBoundingClientRect(); raton.x = ((e.clientX - r.left) / W) * 2 - 1; raton.y = -(((e.clientY - r.top) / H) * 2 - 1); raton.dentro = true; }, { passive: true });
  viaje.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button')) return; const r = escena.getBoundingClientRect(), q = aPlano(((e.clientX - r.left) / W) * 2 - 1, -(((e.clientY - r.top) / H) * 2 - 1)); if (!q || Math.abs(q.x) > 1.75 || Math.abs(q.y) > 1.15) return; choque(q.x, q.y, 1); });
  const choque = (x, y, f) => { const c = u.uChoque.value; gsap.killTweensOf(c); c.set(x, y, 0, f); gsap.to(c, { z: 4, w: 0, duration: 1.5, ease: 'power1.out' }); };

  // ---------- cada fotograma ----------
  let T = leerT(), encajada = false, haloEst = '', montEst = ''; const eHalo = $('[data-halo]'), eMont = $('[data-m-estado]');
  function pinta(t, dt) {
    const TT = leerT(); T += (TT - T) * (1 - Math.pow(0.0008, dt)); if (Math.abs(TT - T) > 1.2) T = TT;
    raton.sx += (raton.x - raton.sx) * Math.min(1, dt * 5); raton.sy += (raton.y - raton.sy) * Math.min(1, dt * 5);
    if (T > 1.2) precarga();
    // esquirlas
    u.uTope.value = T > 0.98 && T < 1.5 ? tope : 99; u.uT.value = t; u.uVoz.value = 0.35 + 0.65 * tramo(-0.75, -0.15, T);
    u.uK1.value = tramo(0.02, 0.36, T); u.uK2.value = clamp((T - 0.56) / 0.3); u.uTex.value = tramo(0.72, 0.92, T);
    u.uGrieta.value = clamp((T - 0.95) / 0.16); u.uRoto.value = clamp((T - 1.04) / 0.36); u.uFuga.value = clamp((T - 3.52) / 0.42);
    const m4 = tramo(2.55, 2.96, T), cae = tramo(3.02, 3.13, T);
    const lado = pista(T, [[0.5, 1], [0.98, -1], [1.5, -1], [1.98, 1], [2.5, 1], [2.96, -1]]);
    const esc4 = movil ? 0.72 : 0.75;
    web.visible = T < 3.98;
    web.position.set(cx * lado, cy + (movil ? 0.05 : 0) + m4 * ((movil ? -0.1 : 0.13) + (1 - cae) * 0.42) * s + Math.sin(t * 0.8) * 0.03 * (1 - m4), pista(T, [[0.5, 0], [0.75, -1.6], [1, 0], [1.5, 0], [1.75, -0.9], [2, 0], [2.5, 0], [2.75, -0.8], [2.96, 0]]));
    web.scale.setScalar(s * mezcla(1, esc4, m4));
    web.rotation.set(-0.03 - raton.sy * 0.05, pista(T, [[0, -0.32], [0.4, -0.16], [0.6, -0.16], [1, 0.26], [1.45, 0.16], [2, -0.22], [2.5, -0.16], [2.96, 0.14]]) * (movil ? 0.6 : 1) + raton.sx * 0.09, 0);
    luzWeb.material.opacity = 0.42 + 0.12 * Math.sin(t) + 0.35 * tramo(1.1, 1.4, T) * (1 - m4 * 0.5) - 0.8 * u.uFuga.value;
    destello.material.opacity = Math.max(0, Math.sin(Math.PI * clamp((T - 0.97) / 0.3))) * 0.6; destello.scale.setScalar(1 + 5 * tramo(0.97, 1.27, T));
    if (L.fino) { const q = web.visible && T > 0.95 && T < 3.5 ? aPlano(raton.x, raton.y) : null; const den = raton.dentro && q && Math.abs(q.x) < 1.7 && Math.abs(q.y) < 1.1; raton.k += ((den ? 1 : 0) - raton.k) * Math.min(1, dt * 6); if (den) u.uRaton.value.set(q.x, q.y, raton.k); else u.uRaton.value.z = raton.k; }
    const v1 = tramo(0.3, 0.42, T) * (1 - tramo(0.5, 0.56, T)); [2, 1, 0].forEach((b, i) => { const g = letras[i], on = clamp((T - 0.24 - i * 0.055) / 0.09) * (1 - tramo(0.52, 0.6, T)); g.visible = on > 0.001; g.position.set((b - 1) * 0.06, (b - 1) * 0.9167 + Math.sin(t * 0.9 + b * 1.7) * 0.025, (1 - Math.abs(b - 1)) * -0.12 + (b - 1) * 0.12 + 0.045); g.k.u.uL.value = on; g.r.u.uL.value = clamp(on * 1.6 - 0.6); g.k.u.uT.value = g.r.u.uT.value = t - i * 0.5; });
    rotula('ficha', web, -1.54, -1.44, 0, v1);
    rotula('llamada', web, movil ? 0 : 0.7, 1.42, 0, tramo(-0.35, -0.12, T) * (1 - tramo(0.08, 0.18, T)));
    rotula('halo', web, -1.55, 1.13, 0, tramo(0.94, 1, T) * (1 - tramo(1.5, 1.56, T))); const he = T > 1.27 ? 'Halo · nueva' : 'Halo · antes'; if (he !== haloEst) { eHalo.textContent = haloEst = he; eHalo.parentNode.classList.toggle('on', T > 1.27); }
    // cambios
    if (T < 1.9) mano = false; if (!mano && T > 1.5) cambia(T > 2.36 ? 7 : T > 2.22 ? 3 : T > 2.06 ? 1 : 0); else if (T <= 1.5 && bits) cambia(0);
    rondas[0].classList.toggle('hecha', T > 2.06); rondas[1].classList.toggle('hecha', T > 2.36); hiloR.style.transform = `scaleX(${clamp((T - 2.06) / 0.3).toFixed(3)})`;
    // montura
    const mv = tramo(2.62, 2.98, T), mf = tramo(3.52, 3.9, T); mont.visible = mv > 0.001 && mf < 0.999;
    if (mont.visible) {
      mont.position.set(web.position.x, cy + (movil ? 0.05 : 0) - (1 - mv) * 3 - mf * 4 + (movil ? -0.1 * s + 0.03 : 0.19), 0); mont.scale.setScalar(s * esc4 * 1.02); mont.rotation.set(0.05 - raton.sy * 0.05, 0.14 + raton.sx * 0.09 + (1 - mv) * 0.8, 0);
      hilos.forEach((h, i) => { h.u.uDib.value = clamp((T - 3.13 - i * 0.03) / 0.14); h.u.uT.value = t; }); hos4.late(T > 3.1 ? t : t * 0.3);
      const enc = tramo(3.24, 3.32, T); ranura.material.color.set(C.lobo).lerp(new THREE.Color(C.cian), Math.max(enc, cae * 0.6)); urlB.material.opacity = 0.35 + 0.65 * enc; base.material.uniforms.uEmis.value = enc * 0.16;
      const ya = T > 3.125; if (ya && !encajada && T < 3.4) choque(0, -1, 1.1); encajada = ya;
    }
    const me = T > 3.28 ? 'Publicada · tu hosting · tu dominio' : 'Esperando tu visto bueno'; if (me !== montEst) { eMont.textContent = montEst = me; eMont.parentNode.classList.toggle('on', T > 3.28); }
    rotula('estado', mont, 0, movil ? -2.42 : -2.32, 0.4, tramo(2.94, 3.02, T) * (1 - tramo(3.5, 3.56, T)) * (movil && (H < 720 || W > 600) ? 0 : 1));
    const o48 = tramo(2.86, 3.02, T) * (1 - tramo(3.52, 3.66, T)); cuarenta.style.opacity = o48.toFixed(3); cuarenta.style.visibility = o48 < 0.01 ? 'hidden' : 'visible'; pon48(T > 3.2 && T < 3.8);
    // la mesa
    const ev = tramo(3.62, 3.98, T), ef = tramo(4.54, 4.86, T); mesa.visible = ev > 0.001 && ef < 0.999;
    if (mesa.visible) {
      const sm = movil ? s * 0.84 : s * 0.86; mesa.position.set(cx + (movil ? 0 : 0.02), cy - (movil ? 1.45 * s : 0.9) - (1 - ev) * 3.4 - ef * 3.5, 0); mesa.scale.setScalar(sm); mesa.rotation.set(0.2 - raton.sy * 0.05, -0.1 + raton.sx * 0.12 + (1 - ev) * -0.7, 0);
      cosas.forEach((g, i) => { const a = 3.94 + i * 0.12, k = clamp((T - a) / 0.13), k2 = Math.min(1, k / 0.72), y = 3.4 * (1 - k2 * k2) + (k > 0.72 ? Math.sin(((k - 0.72) / 0.28) * Math.PI) * 0.2 : 0); g.visible = k > 0; g.position.set(g.x, g.base + y + 0.01, 0.08); g.rotation.set((1 - k2) * (i % 2 ? 1.2 : -1.1), g.ry + (1 - k2) * (i - 1.2) * 1.6 + Math.sin(t * 0.6 + i) * 0.05, (1 - k2) * (i % 2 ? -0.7 : 0.8)); g.vive(t); });
      tabla.material.uniforms.uEmis.value = 0.05 + 0.14 * Math.max(...[0, 1, 2].map((i) => Math.max(0, 1 - Math.abs(T - 4.035 - i * 0.12) / 0.05)));
    }
    const fuera = 1 - tramo(4.5, 4.56, T);
    if (movil) [0, 1, 2, 3].forEach((i) => { const a = [4.02, 4.14, 4.26, 4.38][i], b = [4.14, 4.26, 4.38, 9][i]; rotula(`cosa-${i}`, mesa, 0, 0, 0, tramo(a, a + 0.02, T) * (1 - tramo(b - 0.02, b, T)) * fuera); rot[`cosa-${i}`].style.transform = `translate3d(${W / 2}px, ${H * 0.035}px, 0) translate(-50%, 0)`; });
    else { cosas.forEach((g, i) => rotula(`cosa-${i}`, mesa, g.x * 1.16, -0.3, 0.72, tramo(4.03 + i * 0.12, 4.07 + i * 0.12, T) * fuera)); }
    // el lobo
    const l5 = tramo(3.7, 4.05, T), l6 = tramo(4.55, 4.98, T); lob.visible = l5 > 0.001;
    if (lob.visible) {
      const on = Math.max(tramo(4.36, 4.44, T), 0.16), L5 = movil ? [0.02, cy + 0.02 * s, -1.4, s * 1.22] : [cx, 0.95, -1.7, 1.3], L6 = movil ? [-hw * 0.61, cy + 0.12, 0, hw * 0.5] : [-hw + 1.22, 0.06, 0, Math.min(1.36, hw * 0.33)];
      lob.position.set(mezcla(L5[0], L6[0], l6), mezcla(L5[1], L6[1], l6) - (1 - l5) * 2.4 + Math.sin(t * 0.7) * 0.04, mezcla(L5[2], L6[2], l6) + Math.sin(l6 * Math.PI) * 0.8); lob.scale.setScalar(mezcla(L5[3], L6[3], l6));
      lob.rotation.set(-raton.sy * 0.12, mezcla(-0.35, 0.34, l6) + raton.sx * 0.22 + Math.sin(t * 0.5) * 0.06 + Math.sin(l6 * Math.PI) * -0.9, 0); lob.enciende(on); luzLobo.material.opacity = (on - 0.1) * 0.75; luzLobo.scale.setScalar(4.2 + Math.sin(t * 1.4) * 0.25);
      if (!movil) rotula('cosa-3', lob, 0.72, 0.62, 0, tramo(4.38, 4.44, T) * fuera);
    }
    // la llave y las tres cosas
    const s6 = tramo(4.66, 5, T); cosas6.visible = llave.visible = s6 > 0.001;
    if (cosas6.visible) {
      const e6 = movil ? hw * 0.36 : Math.min(0.78, hw * 0.195), x6 = movil ? hw * 0.04 : -hw + Math.min(3.35, hw * (W < 1200 ? 0.77 : 0.83)), dy = movil ? Math.min(0.95, s * 1.22, AR * 0.29) : 1.28, y6 = movil ? cy + 0.12 : 0.05; const pts = []; x0 = x6;
      mias.forEach((o, i) => { const k = tramo(4.7 + i * 0.06, 4.95 + i * 0.04, T), on = tramo(5.1 + i * 0.12, 5.14 + i * 0.12, T), pul = Math.max(0, 1 - Math.abs(T - 5.12 - i * 0.12) / 0.045); o.position.set(x6 + (1 - k) * -2.2, y6 + (1 - i) * dy, (1 - k) * -3 + pul * 0.35); o.scale.setScalar(e6 * (0.94 + 0.06 * on) * mezcla(0.3, 1, k) * (i === 1 ? 1.08 : 1)); o.rotation.set(0.12 - raton.sy * 0.1, -0.3 + raton.sx * 0.2 + Math.sin(t * 0.6 + i * 2) * 0.08 + (1 - k) * 2, 0); o.ms.forEach((m) => { m.uniforms.uEnc.value = 0.12 + 0.88 * on; m.uniforms.uEmis.value = pul * 0.25; }); pts.push(o.position);
        rotula(`mio-${i}`, cosas6, x6 + (movil ? 0.86 * e6 + 0.04 : 0.86 * e6 + 0.12), y6 + (1 - i) * dy, 0, on * (1 - tramo(5.52 + (2 - i) * 0.03, 5.6 + (2 - i) * 0.03, T))); });
      mias[1].late(T > 5.22 ? t : 0); pant6.color.setScalar(0.25 + 0.75 * tramo(5.34, 5.38, T));
      const boca = v3(lob.position.x + 0.62 * lob.scale.x, lob.position.y - 0.42 * lob.scale.x, 0.5), xi = x6 - e6 * 1.02, P = [boca, v3(xi, pts[0].y, 0.45), v3(xi, pts[1].y, 0.45), v3(xi, pts[2].y, 0.45), v3(movil ? xi : xi - 0.4, pts[2].y - (movil ? 0.1 : 0.05), 1.0)], q = clamp((T - 4.98) / 0.12, 0, 4), i = Math.min(3, Math.floor(q)), f = tramo(0, 0.72, q - i);
      llave.position.lerpVectors(P[i], P[i + 1], q >= 4 ? 1 : f); llave.position.y += Math.sin(t * 1.3) * 0.03; const turno = q < 4 && q > 0 ? tramo(0.72, 1, q - i) : 0;
      llave.rotation.set(turno * Math.PI * (i < 3 ? 1 : 0), 0.25 + raton.sx * 0.3 + Math.sin(t * 0.8) * 0.12, 0.1); llave.scale.setScalar(e6 * 0.86 * tramo(4.85, 5, T));
    }
    // la despedida: todo se deshace en polvo y se va con la luz; al acabar, el lienzo está vacío
    const de = clamp((T - 5.52) / 0.42), vac = 1 - tramo(5.62, 5.94, T); adios.pon(de * 1.45, t);
    if (de > 0) { const L6 = lob.position, su = tramo(0.72, 1, de); adios.u.uRan.value.set(L6.y - (movil ? 1.15 : 1.9), L6.y + (movil ? 1.15 : 1.9)); adios.u.uLuz.value.set(mezcla(L6.x, x0, 0.42), L6.y + (movil ? 0.35 : 0.7) + su * 0.5, 0.5); adios.u.uTam.value = movil ? 0.05 : 0.075; luzFin.position.copy(adios.u.uLuz.value); luzFin.material.opacity = tramo(0.12, 0.62, de) * (1 - tramo(0.82, 0.99, de)); luzFin.scale.set((movil ? 1.8 : 2.8) * (0.4 + tramo(0.1, 0.8, de)) * Math.pow(1 - su * 0.97, 1.6), (movil ? 1.8 : 2.8) * (0.4 + tramo(0.1, 0.8, de)) * (1 + su * 1.6), 1); luzLobo.material.opacity *= 1 - tramo(0, 0.6, de); luzLlave.material.opacity = 0.7 * (1 - tramo(0, 0.3, de)); } else luzLlave.material.opacity = 0.7;
    luzFin.visible = de > 0 && de < 1; if (de >= 1) lob.visible = cosas6.visible = llave.visible = adios.polvo.visible = false;
    if (vac !== fondoVisto) { fondoVisto = vac; escena.style.setProperty('--fondo', vac.toFixed(3)); }
    pol(t, T, vac);
    renderer.render(scene, cam);
  }
  L.viaje = { pinta, leer: () => T }; // para las comprobaciones
  // todo compilado y subido a la gráfica antes de empezar: sin tirones al aparecer cada pieza
  renderer.compile(scene, cam); scene.traverse((o) => { const m = o.material; if (m && m.map) renderer.initTexture(m.map); }); [tVieja, tHalo].forEach((q) => renderer.initTexture(q));
  bucle(escena, pinta);
}
