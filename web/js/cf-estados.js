/* LPPS v4 · los cuatro estados del arranque de /como-funciona/, vivos: cada ventana es una escena distinta hecha con las mismas piezas.
   01 la web vieja agrietada y la llamada · 02 el golpe: salta en esquirlas · 03 la nueva cambia de color, texto y foto · 04 publicada, con el lobo.
   Un solo renderer las dibuja y se copian a cada ventana. */
import { THREE, C, crearRenderer, textura, cristal, geoBloque, geoForma, malla, lobo, halo, pantalla, css, escribe, camino, haz, objHosting, objDominio, bucle, clamp, mezcla, tramo, rebote } from './cf-cristal.js';
import { crearEsquirlas } from './cf-esquirlas.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// móvil en plena llamada, con el lobo y la voz
function movilLlamada() {
  const g = new THREE.Group(); g.add(malla(geoBloque(0.86, 1.6, 0.14, 0.12, 0.035), cristal(0x2f74cf, 0x8fd8f2, { celda: 0.4, talla: 0.25, filo: 0.5 })));
  const p = pantalla(0.74, 1.46, () => {}, 300); p.position.z = 0.073; g.add(p); const caras = [...document.querySelectorAll('.pie-lobo path')].map((q) => [q.getAttribute('fill'), new Path2D(q.getAttribute('d'))]); let ult = -1;
  g.vive = (t) => { const f = Math.floor(t * 14); if (f === ult) return; ult = f; p.redibuja((x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#164488'); gr.addColorStop(1, '#050F24'); x.fillStyle = gr; camino(x, 0, 0, w, h, 0.08); x.fill();
    x.save(); x.translate(w / 2 - 0.175, 0.14); x.scale(0.0019, 0.0019); x.translate(-107, -79); caras.forEach(([c, q]) => { x.fillStyle = c; x.fill(q); }); x.restore();
    x.fillStyle = css(C.blanco); escribe(x, 'LPPS', w / 2, 0.76, 0.12, { peso: 850, ancho: 'expanded', alinea: 'center' });
    for (let i = 0; i < 11; i++) { const a = 0.04 + 0.22 * Math.abs(Math.sin(t * 5 + i * 0.9) * Math.sin(t * 2.3 + i * 0.5)); x.fillStyle = i % 3 ? css(C.cian) : css(C.blanco); x.fillRect(0.085 + i * 0.053, 0.98 - a / 2, 0.03, a); }
    x.save(); x.translate(w / 2, 1.25); x.rotate(Math.PI / 4); x.fillStyle = css(C.cian); x.fillRect(-0.08, -0.08, 0.16, 0.16); x.restore();
  }); }; return g;
}

const HACER = [
  ({ geo, tVieja, tHalo }) => { // 01 · en bruto
    const g = new THREE.Group(), { malla: m, u } = crearEsquirlas(geo, { tO: tVieja, tA: tHalo }); u.uK1.value = u.uK2.value = u.uTex.value = 1; m.scale.setScalar(1.16); m.position.set(0.12, 0.62, 0); m.rotation.set(0.04, 0.42, -0.05);
    const tel = movilLlamada(); tel.scale.setScalar(1.12); const luz = halo(C.cian, 3.2, 0.5); g.add(m, tel, luz);
    return { g, vive(t, k, h) { u.uT.value = t; u.uGrieta.value = k * (0.31 + 0.05 * Math.sin(t * 1.1) + h * 0.16); m.rotation.y = 0.42 + Math.sin(t * 0.5) * 0.05; u.uChoque.value.set(0.35, 0.12, ((t * 0.5) % 1.6) * 2.2, 0.05 + h * 0.2);
      const e = rebote(k * 1.4 - 0.4), tim = Math.max(0, Math.sin(t * 1.6)) * Math.sin(t * 38) * (0.018 + h * 0.03); tel.position.set(0.62, -1.02 - (1 - e) * 2.4, 1.1); tel.rotation.set(-0.06, -0.38 + Math.sin(t * 0.7) * 0.08, 0.1 + tim); tel.vive(t); luz.position.set(0.6, -1, 0.4); luz.material.opacity = 0.35 + 0.2 * Math.sin(t * 3); } };
  },
  ({ geo, tVieja, tHalo }) => { // 02 · tallada
    const g = new THREE.Group(), { malla: m, u } = crearEsquirlas(geo, { tO: tVieja, tA: tHalo }); u.uK1.value = u.uK2.value = u.uTex.value = u.uGrieta.value = 1; m.scale.setScalar(1.3); const luz = halo(C.cian, 5, 0.7); luz.position.set(0.1, 0.1, -0.8); g.add(m, luz);
    return { g, vive(t, k, h) { u.uT.value = t; const p = 0.5 - 0.5 * Math.cos(t * 0.75); u.uRoto.value = tramo(0, 1, k) * (0.30 + p * 0.17 + h * 0.16); m.position.set(-0.38, 0.0, -0.3); m.rotation.set(-0.05, -0.2 + Math.sin(t * 0.45) * 0.12, 0.03); luz.material.opacity = 0.45 + 0.3 * p; } };
  },
  ({ geo, tVieja, tHalo, tNueva }) => { // 03 · pulida
    const g = new THREE.Group(), { malla: m, u } = crearEsquirlas(geo, { tO: tVieja, tA: tHalo, tB: tNueva }); u.uK1.value = u.uK2.value = u.uTex.value = u.uGrieta.value = u.uRoto.value = 1; u.uRoto.value = 2; m.scale.setScalar(1.0); const luz = halo(C.vivo, 5.4, 0.75); luz.position.z = -0.8; g.add(m, luz);
    // lo que se cambia: un color, un titular y una foto
    const rom = [[0, 0.34], [0.34, 0], [0, -0.34], [-0.34, 0]], col = malla(geoForma(rom, 0.2, 0.04), cristal(0xC9A46A, 0xffe0a8, { celda: 0.3, talla: 0.3, filo: 0.4 })), col2 = malla(geoForma(rom, 0.2, 0.04), cristal(0xE0562A, 0xffa27e, { celda: 0.3, talla: 0.3, filo: 0.4 }));
    const aa = new THREE.Group(); aa.add(malla(geoBloque(0.74, 0.66, 0.16, 0.1, 0.03), cristal(0x2f8fc0, 0x8fe2f7, { celda: 0.3, talla: 0.22, filo: 0.5 }))); const ta = pantalla(0.7, 0.6, (x, w, h) => { x.fillStyle = css(C.noche); escribe(x, 'Aa', w / 2, h / 2 + 0.02, 0.4, { peso: 850, alinea: 'center', base: 'middle' }); }, 300); ta.position.z = 0.083; aa.add(ta);
    const fo = new THREE.Group(); fo.add(malla(geoBloque(0.72, 0.86, 0.07, 0.04, 0.015), cristal(0xc4d5ee, 0xffffff, { celda: 2, talla: 0.04, filo: 0 }))); const fm = new THREE.MeshBasicMaterial({ color: 0x20508E }); textura('cf-foto-0.webp').then((q) => { q.repeat.set(1, 0.886); q.offset.set(0, 0.08); fm.map = q; fm.color.set(0xffffff); fm.needsUpdate = true; }); fo.add(malla(new THREE.PlaneGeometry(0.62, 0.66), fm, 0, 0.05, 0.037)); g.add(col, col2, aa, fo);
    let giro = 0; return { g, vive(t, k, h, dt) { u.uT.value = t; giro += dt * (0.30 + h * 0.25) * (k > 0.6 ? 1 : 0); const n = Math.floor(giro), f = giro - n; u.tA.value = n % 2 ? tNueva : tHalo; u.tB.value = n % 2 ? tHalo : tNueva; u.uBar.value = clamp((f - 0.12) / 0.62);
      m.position.set(0, 0.72 + Math.sin(t * 0.8) * 0.03, 0); m.rotation.set(-0.02, -0.26 + Math.sin(t * 0.5) * 0.08, 0.02); const q = n % 2 ? 1 - tramo(0.1, 0.5, f) : tramo(0.1, 0.5, f), e = (i) => Math.max(0.01, rebote(k * 1.5 - 0.3 - i * 0.12)), sal = Math.sin(clamp(f / 0.3) * Math.PI) * 0.16;
      col.position.set(-1.05 - 0.13 * q, -1.18 + (1 - q) * sal, 0.75 - q * 0.3); col2.position.set(-0.93 + 0.0 * q, -1.18 + q * sal, 0.45 + q * 0.3); col.rotation.y = Math.sin(t) * 0.3; col2.rotation.y = Math.sin(t + 1) * 0.3; col.scale.setScalar(e(0) * (1 - q * 0.22)); col2.scale.setScalar(e(0) * (0.78 + q * 0.22));
      aa.position.set(-0.02, -1.2 + sal * 0.8, 0.7); aa.rotation.set(0, 0.18 + Math.sin(t * 0.8) * 0.12, 0.03); aa.scale.setScalar(e(1)); fo.position.set(0.98, -1.14 + sal * 0.6, 0.6); fo.rotation.set(0, -0.3 + Math.sin(t * 0.9 + 1) * 0.1, -0.1 + sal * 0.4); fo.scale.setScalar(e(2)); } };
  },
  ({ geo, tVieja, tHalo, tNueva }) => { // 04 · engastada
    const g = new THREE.Group(), mo = new THREE.Group(), lo = lobo({ enc: 1 }), { malla: m, u } = crearEsquirlas(geo, { tO: tVieja, tA: tNueva }); u.uK1.value = u.uK2.value = u.uTex.value = 1; u.uRoto.value = 2; m.scale.setScalar(0.86);
    const luz = halo(C.cian, 6, 0.6); luz.position.set(0, 0.6, -1.6); mo.add(malla(geoBloque(2.9, 0.32, 0.9, 0.1, 0.05), cristal(0x173f7c, 0x3a80dc, { celda: 0.34, talla: 0.36, filo: 0.7, emis: 0.12 }), 0, -1.0, 0), malla(geoBloque(2.5, 0.05, 0.16, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: C.cian }), 0, -0.83, 0));
    const url = pantalla(2.4, 0.26, (x, w, h) => { x.fillStyle = css(C.blanco); escribe(x, 'https://tudominio.es', w / 2, h / 2, 0.19, { peso: 700, alinea: 'center', base: 'middle' }); }, 340); url.position.set(0, -1.0, 0.457); mo.add(url);
    const dom = objDominio(), hos = objHosting(); dom.position.set(-0.72, -1.74, 0.5); dom.scale.setScalar(0.92); hos.position.set(0.95, -1.76, 0.4); hos.scale.setScalar(0.84); mo.add(dom, hos);
    const hi = [[v3(-0.9, -1.52, 0.55), v3(-0.95, -1.38, 0.75), v3(-0.5, -1.32, 0.7), v3(-0.35, -1.15, 0.42)], [v3(0.95, -1.5, 0.45), v3(0.95, -1.36, 0.7), v3(0.6, -1.32, 0.7), v3(0.4, -1.15, 0.42)]].map((c, i) => { const q = haz(new THREE.CatmullRomCurve3(c), 0.024, i ? C.vivo : C.cian, { seg: 40 }); mo.add(q); return q; });
    g.add(lo, luz, mo); mo.add(m); mo.position.y = 0.1;
    return { g, vive(t, k, h) { u.uT.value = t; const cae = rebote(k * 1.5 - 0.35); m.position.set(0, 0.04 + (1 - cae) * 1.3 + h * 0.06 * Math.abs(Math.sin(t * 4)), 0); u.uChoque.value.set(0, -1, clamp((k - 0.5) / 0.5) * 4, 1 - clamp((k - 0.5) / 0.5)); mo.rotation.set(0.05, 0.22 + Math.sin(t * 0.5) * 0.08, 0); hi.forEach((q) => { q.u.uDib.value = clamp((k - 0.55) / 0.3) * 1.01; q.u.uT.value = t; }); hos.late(t);
      lo.scale.setScalar(0.96); lo.position.set(0.12, mezcla(-0.2, 1.42, rebote(k * 1.8 - 0.8)) + h * 0.14, -0.75); lo.rotation.set(0, 0.12 + Math.sin(t * 0.7) * 0.12 + h * 0.2, 0); luz.material.opacity = 0.35 + 0.35 * k; } };
  },
];

export async function estadosVivos({ geo, tVieja, tHalo }) {
  const marcos = [...document.querySelectorAll('.cf-estado')]; if (!marcos.length) return;
  const tNueva = await textura('cf-halo-7.webp'), L = window.LPPS || {};
  const taller = document.createElement('canvas'), r = crearRenderer(taller, 1), dpr = Math.min(devicePixelRatio || 1, 1.75); let tw = 0, th = 0;
  const cam = new THREE.PerspectiveCamera(30, 0.8, 0.1, 40); cam.position.z = 8.2;
  const it = marcos.map((f, i) => { const o = HACER[i]({ geo, tVieja, tHalo, tNueva }), sc = new THREE.Scene(); sc.add(o.g); r.compile(sc, cam); const m = f.querySelector('.cf-estado-marco'), cv = m.querySelector('canvas'), q = { f, m, cv, ctx: cv.getContext('2d'), o, sc, k: 0, h: 0, s: 0, ve: true };
    f.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') q.s = 1; }); f.addEventListener('pointerleave', () => { q.s = 0; }); new IntersectionObserver(([e]) => { q.ve = e.isIntersecting; }).observe(f); return q; });
  function pinta(t, dt) {
    it.forEach((q) => {
      if (!q.ve) return; if (q.f.classList.contains('encendido')) q.k = Math.min(1, q.k + dt / 1.5); q.h += (q.s - q.h) * Math.min(1, dt * 5);
      const w = Math.round(q.m.clientWidth * dpr), h = Math.round(q.m.clientHeight * dpr); if (!w) return; if (w !== tw || h !== th) { r.setSize(w, h, false); tw = w; th = h; cam.aspect = w / h; cam.updateProjectionMatrix(); } if (q.cv.width !== w || q.cv.height !== h) { q.cv.width = w; q.cv.height = h; }
      q.o.vive(t, q.k, q.h, dt); r.render(q.sc, cam); q.ctx.clearRect(0, 0, w, h); q.ctx.drawImage(taller, 0, 0); if (!q.dib) { q.dib = true; q.m.classList.add('viva'); }
    });
  }
  L.estados = { pinta, it }; bucle(marcos[0].parentElement, pinta);
}
