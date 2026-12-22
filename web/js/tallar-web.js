/* LPPS · «Pega el link de tu web»: la ventana enseña una web vieja y gris; al escribir tu link, cada letra la talla:
   las facetas se dan la vuelta y aparece la nueva, con tu dominio de titular. Sin tocar nada, hace una demostración. */
(() => {
  const d = document, L = window.LPPS || {}, F = '"Mona Sans", sans-serif';
  d.querySelectorAll('[data-tallar]').forEach((caja) => {
    const cv = caja.querySelector('canvas'), cx = cv.getContext('2d'), f = caja.closest('form'), inp = f && f.querySelector('[name="link"]'), barra = caja.querySelector('[data-tallar-url]'), W = 900, H = 580;
    const vieja = d.createElement('canvas'), nueva = d.createElement('canvas'); [vieja, nueva, cv].forEach((c) => { c.width = W; c.height = H; });
    const caras = [...d.querySelectorAll('#lobo path')].map((p) => [p.getAttribute('fill') === '#20508e' ? '#2F74CF' : p.getAttribute('fill'), new Path2D(p.getAttribute('d'))]);
    const limpia = (v) => v.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
    function dibujaVieja(u) {
      const c = vieja.getContext('2d'), g = (x, y, w, h, s) => { c.fillStyle = s; c.fillRect(x, y, w, h); };
      g(0, 0, W, H, '#8f99a8'); g(70, 0, 760, H, '#a7b0bd'); g(70, 0, 760, 92, '#6f7a8b'); c.fillStyle = '#c3cad4'; c.font = 'italic 700 34px Georgia, serif'; c.fillText(u.slice(0, 30), 96, 58);
      for (let i = 0; i < 6; i++) { g(70 + i * 126.6, 92, 124, 38, i ? '#828da0' : '#5f6a7b'); g(92 + i * 126.6, 107, 78, 8, '#b9c1cc'); }
      g(96, 156, 500, 210, '#7a8597'); g(122, 190, 330, 18, '#b2bbc7'); g(122, 220, 270, 18, '#b2bbc7'); for (let i = 0; i < 3; i++) g(122, 262 + i * 16, 390 - i * 60, 7, '#98a3b2'); g(122, 322, 130, 28, '#5f6a7b');
      g(622, 156, 184, 390, '#98a2b0'); for (let i = 0; i < 9; i++) g(640, 180 + i * 34, 90 + (i * 37) % 60, 8, '#7d8899'); for (let i = 0; i < 3; i++) { g(96 + i * 170, 392, 156, 154, '#97a1af'); g(108 + i * 170, 404, 132, 74, '#7d8899'); g(108 + i * 170, 494, 104, 8, '#7d8899'); g(108 + i * 170, 512, 124, 7, '#8b95a4'); }
    }
    function dibujaNueva(u) {
      const c = nueva.getContext('2d'), g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B2450'); g.addColorStop(0.6, '#071733'); g.addColorStop(1, '#05122a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const r = c.createRadialGradient(690, 250, 10, 690, 250, 420); r.addColorStop(0, 'rgba(47,116,207,.75)'); r.addColorStop(1, 'rgba(47,116,207,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
      c.save(); c.translate(540, 60); c.scale(1.86, 1.86); c.translate(-107, -79); caras.forEach(([s, p]) => { c.fillStyle = s; c.fill(p); }); c.restore();
      c.fillStyle = '#EDF2FA'; c.font = `800 20px ${F}`; c.fillText(u.split('.')[0].slice(0, 16).toUpperCase(), 48, 56); c.fillStyle = 'rgba(237,242,250,.5)'; for (let i = 0; i < 3; i++) c.fillRect(300 + i * 80, 47, 52, 6);
      let t = 104; const pal = u.length > 11 && u.includes('.') ? [u.slice(0, u.lastIndexOf('.')).slice(0, 18), u.slice(u.lastIndexOf('.'))] : [u]; c.fillStyle = '#EDF2FA';
      do { c.font = `900 ${t}px ${F}`; t -= 3; } while (Math.max(...pal.map((p) => c.measureText(p).width)) > 500 && t > 30); t += 3;
      const y0 = 300 - (pal.length - 1) * t * 0.46; pal.forEach((p, i) => { c.fillStyle = i ? '#5BC4E2' : '#EDF2FA'; c.fillText(p, 44, y0 + i * t * 0.94); });
      const yb = y0 + (pal.length - 1) * t * 0.94 + 42; c.fillStyle = 'rgba(237,242,250,.55)'; c.fillRect(48, yb, 330, 9); c.fillRect(48, yb + 22, 250, 9); c.fillStyle = '#5BC4E2'; c.beginPath(); c.roundRect(48, yb + 58, 190, 54, 27); c.fill(); c.fillStyle = '#040B1A'; c.fillRect(82, yb + 81, 122, 9);
    }
    // malla de triángulos irregulares
    let s = 7; const az = () => ((s = (s * 16807) % 2147483647) / 2147483647), NX = 10, NY = 6, P = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) P.push([(i + (i % NX ? (az() - 0.5) * 0.62 : 0)) * W / NX, (j + (j % NY ? (az() - 0.5) * 0.62 : 0)) * H / NY]);
    const T = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, q = [a, a + 1, a + NX + 2, a + NX + 1]; (az() > 0.5 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]).forEach((t) => { const p = t.map((k) => P[k]), x = (p[0][0] + p[1][0] + p[2][0]) / 3, y = (p[0][1] + p[1][1] + p[2][1]) / 3; T.push({ p, x, y, d: Math.hypot(x - 60, y - 40) / 1050 + az() * 0.16, k: 0, v: az() }); }); }
    T.sort((a, b) => a.d - b.d).forEach((t, i) => (t.o = i / T.length));
    let url = 'tuweb.es', meta = 0, mano = false;
    const pon = (u) => { url = u || 'tuweb.es'; if (inp) { inp.style.fontSize = ''; const n = inp.value.length; if (n > 9) { inp.style.fontSize = `${Math.max(20, parseFloat(getComputedStyle(inp).fontSize) * Math.min(1, inp.clientWidth / Math.max(1, inp.scrollWidth + 6)))}px`; } } dibujaVieja(url); dibujaNueva(url); if (barra) barra.textContent = url; };
    const cuadro = (dt) => {
      cx.clearRect(0, 0, W, H); cx.drawImage(vieja, 0, 0);
      for (const t of T) {
        const ob = t.o < meta ? 1 : 0; t.k += Math.max(-dt * 2.6, Math.min(dt * 2.6, ob - t.k)); if (t.k <= 0) continue;
        const e = t.k, giro = Math.abs(Math.cos(e * Math.PI)), esc = e < 1 ? Math.max(0.04, giro) : 1, sale = Math.sin(e * Math.PI) * 26 * (0.4 + t.v);
        cx.save(); cx.translate(t.x, t.y - sale); cx.scale(esc, 1); cx.translate(-t.x, -t.y); cx.beginPath(); t.p.forEach(([x, y], i) => cx[i ? 'lineTo' : 'moveTo'](x, y)); cx.closePath(); cx.save(); cx.clip(); cx.drawImage(e > 0.5 ? nueva : vieja, 0, 0); if (e < 1) { cx.fillStyle = `rgba(91,196,226,${Math.sin(e * Math.PI) * 0.8})`; cx.fillRect(0, 0, W, H); } cx.restore();
        if (e >= 1) { cx.lineWidth = 1; cx.strokeStyle = 'rgba(237,242,250,.07)'; cx.stroke(); } else { cx.lineWidth = 2; cx.strokeStyle = 'rgba(237,242,250,.9)'; cx.stroke(); }
        cx.restore();
      }
    };
    const arranca = () => { pon(inp && limpia(inp.value)); if (L.reducido || !L.mientrasSeVe) { meta = 1.1; for (const t of T) t.k = 1; cuadro(0); return; }
      if (inp && inp.value) { mano = true; meta = 1.1; }
      let reloj = 0; L.mientrasSeVe(caja, (t, dt) => { if (!mano) { reloj = (reloj + dt) % 9; meta = reloj < 1.2 ? 0 : reloj < 3.6 ? (reloj - 1.2) / 2.3 : reloj < 7.6 ? 1.1 : 0; } cuadro(dt); }, '0px'); };
    (d.fonts ? d.fonts.load(`900 90px ${F}`).catch(() => 0) : Promise.resolve()).then(arranca);
    inp && inp.addEventListener('input', () => { const u = limpia(inp.value); mano = !!u; pon(u); meta = /\.[a-z]{2,}$/i.test(u) ? 1.1 : Math.min(0.86, u.length / 13); });
    if (L.fino && !L.reducido) { caja.addEventListener('pointermove', (e) => { const r = caja.getBoundingClientRect(); caja.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`); caja.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 8}deg`); }); caja.addEventListener('pointerleave', () => { caja.style.setProperty('--ry', '-7deg'); caja.style.setProperty('--rx', '3deg'); }); }
  });
})();
