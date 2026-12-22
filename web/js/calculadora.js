/* LPPS v4 · calculadora de /por-que-nosotros/: lo que te piden por otra web con los años, frente a 500 € una vez.
   Lo típico es una torre que crece un piso por año; LPPS, una sola pieza con el lobo. Las dos, a la misma escala.
   Empieza vacía: sin valores de ejemplo de nadie. */
(() => {
  const d = document, L = window.LPPS || {};
  const calc = d.querySelector('[data-calc]'); if (!calc) return;
  const $ = (s) => calc.querySelector(s);
  const ini = $('[data-c="inicio"]'), cuota = $('[data-c="cuota"]'), anos = $('[data-c="anos"]');
  const vacia = $('[data-pila-vacia]');
  const total = $('[data-total]'), detalle = $('[data-detalle]');
  const dif = $('[data-dif]'), difU = $('[data-dif-u]'), difTxt = $('[data-dif-txt]'), difEtq = $('[data-dif-etq]');
  const LPPS = 500, MAX = 10;
  const anim = typeof gsap !== 'undefined' && !L.reducido;
  const eur = (v) => Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' });

  // «1.200», «1200,50», «1 200 €» → número; vacío → null
  const num = (s) => {
    let t = String(s).replace(/[€\s]/g, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  };

  // ---------- la torre: la base es lo que piden al empezar; cada año, un piso de doce cuotas.
  // Todo a escala en euros (la pieza de LPPS también): si la torre no cabe, la vista se aleja.
  const NS = 'http://www.w3.org/2000/svg';
  const caja = $('[data-dibujo]'), svg = $('[data-torre]'), loboEl = $('[data-lobo]');
  const nuevo = (t, cls, padre) => { const e = d.createElementNS(NS, t); if (cls) e.setAttribute('class', cls); padre.append(e); return e; };
  const cuerpo = (g, pre) => ({ g, izq: nuevo('polygon', pre + '-izq', g), cen: nuevo('polygon', pre + '-cen', g), der: nuevo('polygon', pre + '-der', g), tapa: nuevo('polygon', pre + '-tapa', g), tapa2: nuevo('polygon', pre + '-tapa-2', g) });
  const suelo1 = nuevo('polygon', 'tor-suelo', svg), suelo2 = nuevo('polygon', 'tor-suelo', svg);
  const fan = nuevo('g', 'fan', svg), fans = Array.from({ length: 6 }, () => nuevo('polygon', '', fan));
  const nivel = nuevo('line', 'lp-nivel', svg);
  const pisos = Array.from({ length: MAX + 1 }, (_, k) => { const p = cuerpo(nuevo('g', `tor tor-${k ? 'a' : 0}`, svg), 'tor'); p.meses = nuevo('path', 'tor-meses', p.g); p.t = nuevo('text', 'tor-ano', p.g); p.t.setAttribute('text-anchor', 'end'); p.t.textContent = k ? (k === 1 ? '1 año' : `${k} años`) : ''; p.v = 0; p.cae = 0; return p; });
  const lp = cuerpo(nuevo('g', '', svg), 'lp');
  const COS = [0.924, 0.383, -0.383, -0.924, -0.924, -0.383, 0.383, 0.924], SEN = [0.383, 0.924, 0.924, 0.383, -0.383, -0.924, -0.924, -0.383];
  const oct = (cx, cy, rx, ry) => COS.map((c, i) => [cx + c * rx, cy + SEN[i] * ry]);
  const pt = (el, a) => el.setAttribute('points', a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
  function prisma(b, cx, base, h, rx, ry) {
    const o = oct(cx, base - h, rx, ry), f = oct(cx, base, rx, ry);
    pt(b.der, [o[0], o[1], f[1], f[0]]); pt(b.cen, [o[1], o[2], f[2], f[1]]); pt(b.izq, [o[2], o[3], f[3], f[2]]); pt(b.tapa, o); pt(b.tapa2, oct(cx, base - h, rx * 0.72, ry * 0.72));
    return [o, f];
  }
  const vista = { e: 0.28, fan: 1 };                    // px por euro; opacidad de la torre vacía
  let W = 0, H = 0, rx = 0, ry = 0, xT = 0, xL = 0, yB = 0, lado = 0, tilt = [0, 0], flota = 0;
  function medir() {
    W = caja.clientWidth; H = caja.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    rx = Math.min(150, W * 0.18); ry = rx * 0.27; xT = W * (W < 700 ? 0.27 : 0.33); xL = W * 0.77; yB = H - ry - 14;
    lado = Math.min(W < 700 ? 132 : 250, H * 0.42); caja.style.setProperty('--lt', `${lado}px`); pintar();
  }
  const altoMax = () => H - ry * 2 - 40;
  function pintar() {
    if (!W) return;
    pt(suelo1, oct(xT + 14, yB + 8, rx * 1.35, ry * 1.4)); pt(suelo2, oct(xL + 14, yB + 8, rx * 1.35, ry * 1.4));
    let y = yB, ult = -1;
    pisos.forEach((p, k) => { if (p.v * vista.e > 0.3) ult = k; });
    pisos.forEach((p, k) => {
      const h = p.v * vista.e, ver = h > 0.3;
      p.g.style.display = ver ? '' : 'none'; if (!ver) return;
      const yy = y - p.cae, [o, f] = prisma(p, xT, yy, h, rx, ry);
      p.g.style.opacity = Math.max(0, 1 - p.cae / 120);
      // doce cuotas por piso: once ranuras, si caben
      let m = '';
      if (k && h > 40) for (let j = 1; j < 12; j++) { const q = (h * j) / 12; m += `M${o[3][0].toFixed(1)} ${(o[3][1] + q).toFixed(1)}L${o[2][0].toFixed(1)} ${(o[2][1] + q).toFixed(1)}H${o[1][0].toFixed(1)}L${o[0][0].toFixed(1)} ${(o[0][1] + q).toFixed(1)}`; }
      p.meses.setAttribute('d', m);
      p.t.setAttribute('x', xT - rx - 14); p.t.setAttribute('y', yy - h / 2 + ry * 0.4 + 5); p.t.style.display = k && (h > 19 || k === ult) && W >= 560 ? '' : 'none';
      y -= h;
    });
    const hL = LPPS * vista.e; prisma(lp, xL, yB, hL, rx, ry);
    nivel.setAttribute('x1', xL - rx); nivel.setAttribute('x2', xT + rx); nivel.setAttribute('y1', yB - hL); nivel.setAttribute('y2', yB - hL);
    loboEl.style.transform = `translate(${(xL - lado * 0.5).toFixed(1)}px, ${(yB - hL - lado * 0.93 - 6 + flota).toFixed(1)}px) perspective(700px) rotateY(${tilt[0]}deg) rotateX(${tilt[1]}deg)`;
    fan.style.opacity = vista.fan; fan.style.display = vista.fan > 0.01 ? '' : 'none';
    const hf = altoMax() / 6.4;
    fans.forEach((q, k) => { const a = oct(xT, yB - hf * (k + 1), rx, ry), c = oct(xT, yB - hf * k, rx, ry); pt(q, [a[3], a[4], a[5], a[6], a[7], a[0], c[0], c[1], c[2], c[3]]); q.style.opacity = 1 - k * 0.15; });
  }
  function ponTorre(i, porAno, anosN, listo) {
    vacia.hidden = listo;
    const meta = pisos.map((_, k) => (!listo ? 0 : k === 0 ? i : k <= anosN ? porAno : 0));
    const tot = meta.reduce((a, b) => a + b, 0), e = listo ? Math.min(altoMax() * 0.42 / LPPS, altoMax() / Math.max(tot, 1), (altoMax() - lado * 0.8) / LPPS) : 0.12 * altoMax() / LPPS;
    if (!anim) { pisos.forEach((p, k) => { p.v = meta[k]; p.cae = 0; }); vista.e = e; vista.fan = listo ? 0 : 1; pintar(); return; }
    gsap.to(vista, { e, fan: listo ? 0 : 1, duration: 0.9, ease: 'expo.out', overwrite: true, onUpdate: pintar });
    let orden = 0;
    pisos.forEach((p, k) => {
      const entra = p.v < 0.5 && meta[k] > 0; gsap.killTweensOf(p);
      if (entra) { p.v = meta[k]; p.cae = 150; const r = 0.09 * orden++; gsap.to(p, { cae: 0, duration: 0.55, delay: r, ease: 'bounce.out' }); }
      else gsap.to(p, { v: meta[k], cae: 0, duration: 0.45, ease: 'power3.out' });
    });
    gsap.to({}, { duration: 1.6, onUpdate: pintar });
  }

  const rodando = { tot: 0, dif: 0 };
  function rueda(clave, el, valor) {
    if (!anim) { el.textContent = eur(valor); rodando[clave] = valor; return; }
    gsap.to(rodando, { [clave]: valor, duration: 0.8, ease: 'power3.out', overwrite: 'auto', onUpdate: () => (el.textContent = eur(rodando[clave])) });
  }

  function calcular() {
    const i = num(ini.value), c = num(cuota.value), aRaw = num(anos.value);
    const a = aRaw == null || Number.isNaN(aRaw) ? null : Math.round(aRaw);
    [[ini, i], [cuota, c]].forEach(([el, v]) => el.toggleAttribute('aria-invalid', Number.isNaN(v)));
    anos.toggleAttribute('aria-invalid', a != null && (a < 1 || a > MAX));
    const listo = i != null && c != null && a != null && !Number.isNaN(i) && !Number.isNaN(c) && a >= 1 && a <= MAX;
    const anosN = a != null && a >= 1 && a <= MAX ? a : 0;
    ponTorre(i || 0, listo ? c * 12 : 0, anosN, listo);
    calc.classList.toggle('lista', listo);
    if (!listo) {
      total.textContent = '—'; dif.textContent = '—'; difU.textContent = ''; detalle.textContent = '';
      difEtq.textContent = 'La diferencia'; difTxt.textContent = 'Lo que te ahorras con un pago único.';
      rodando.tot = 0; rodando.dif = 0; calc.classList.remove('mas-barato'); return;
    }
    const meses = 12 * a, tot = i + c * meses, df = tot - LPPS;
    rueda('tot', total, tot);
    detalle.textContent = `${eur(i)} € al empezar + ${meses} cuotas de ${eur(c)} €`;
    if (df > 0) {
      calc.classList.remove('mas-barato');
      difEtq.textContent = 'La diferencia'; difU.textContent = ' €';
      difTxt.textContent = `Lo que te ahorras en ${a === 1 ? 'un año' : `${a} años`} con un pago único.`;
      rueda('dif', dif, df);
    } else {
      calc.classList.add('mas-barato');
      difEtq.textContent = 'La diferencia'; difU.textContent = ' €';
      difTxt.textContent = 'Con estos números, lo típico te sale igual o más barato. Lo que cambia es lo demás: míralo abajo, punto por punto.';
      rueda('dif', dif, 0);
    }
  }

  [ini, cuota, anos].forEach((el) => el.addEventListener('input', calcular));
  anos.addEventListener('blur', () => { const v = num(anos.value); if (v != null && !Number.isNaN(v)) { anos.value = Math.min(MAX, Math.max(1, Math.round(v))); calcular(); } });
  anos.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); paso(e.key === 'ArrowUp' ? 1 : -1); } });
  function paso(k) {
    const v = num(anos.value);
    const base = v == null || Number.isNaN(v) ? (k > 0 ? 0 : 2) : Math.round(v);
    anos.value = Math.min(MAX, Math.max(1, base + k)); calcular();
  }
  calc.querySelectorAll('[data-paso]').forEach((b) => b.addEventListener('click', () => paso(Number(b.dataset.paso))));
  medir(); calcular();
  addEventListener('resize', () => { medir(); calcular(); });

  // la pieza de LPPS flota sobre su base y mira hacia el ratón (solo cuando se ve)
  if (anim) {
    const f = { y: 0 }, t = { x: 0, y: 0 };
    const tw = gsap.to(f, { y: -12, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true, onUpdate: () => { flota = f.y; pintar(); } });
    ScrollTrigger.create({ trigger: caja, start: 'top bottom', end: 'bottom top', onToggle: (st) => (st.isActive ? tw.play() : tw.pause()) });
    if (L.fino) calc.addEventListener('pointermove', (e) => {
      const r = caja.getBoundingClientRect();
      gsap.to(t, { x: ((e.clientX - r.left - xL) / r.width) * 26, y: -((e.clientY - r.top - r.height / 2) / r.height) * 12, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: () => (tilt = [Math.max(-26, Math.min(16, t.x)).toFixed(2), Math.max(-10, Math.min(10, t.y)).toFixed(2)]) });
    });
  }
})();
