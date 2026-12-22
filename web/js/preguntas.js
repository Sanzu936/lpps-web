/* LPPS v4 · /preguntas/: una pieza de diez caras y un acordeón accesible.
   Al abrir una pregunta la pieza gira hasta su cara y la enciende; las ya leídas se quedan en azul y el lobo del centro gana luz.
   Sin JS se leen todas abiertas. */
(() => {
  const d = document, L = window.LPPS || {};
  const mundo = d.querySelector('[data-preg]'); if (!mundo) return;
  const items = [...mundo.querySelectorAll('.preg')], btns = items.map((i) => i.querySelector('.preg-btn'));
  const gema = mundo.querySelector('[data-gema]'), rueda = gema.querySelector('.gp-rueda'), caras = [...gema.querySelectorAll('.gp-cara')], nums = caras.map((c) => c.querySelector('.gp-n'));
  const anim = typeof gsap !== 'undefined' && !L.reducido, N = items.length;
  const vistas = new Set(), giro = { g: 0 };
  const pinta = () => { rueda.setAttribute('transform', `rotate(${giro.g} 300 300)`); nums.forEach((n) => n.setAttribute('transform', `rotate(${-giro.g})`)); };
  // la cara abierta mira hacia la lista (a la izquierda); en estrecho, hacia abajo, donde está la lista
  const mira = () => (innerWidth <= 900 ? 180 : 270);
  function girar(k) {
    let g = mira() - (k / N) * 360; g += Math.round((giro.g - g) / 360) * 360;   // por el camino corto
    if (!anim) { giro.g = g; pinta(); return; }
    gsap.to(giro, { g, duration: 1.1, ease: 'expo.out', overwrite: true, onUpdate: pinta });
  }
  let abierta = -1;
  function poner(k, mover = true) {
    const antes = mover && anim ? items.map((i) => i.offsetTop) : null;
    abierta = k;
    items.forEach((it, i) => { const si = i === k; it.classList.toggle('abierta', si); btns[i].setAttribute('aria-expanded', String(si)); caras[i].classList.toggle('ahora', si); });
    if (k >= 0) { vistas.add(k); items[k].classList.add('vista'); caras[k].classList.add('vista'); girar(k); }
    gema.style.setProperty('--luz', (vistas.size / N).toFixed(2));
    if (antes) {
      // las demás se deslizan a su sitio (solo transform) y la respuesta aparece con ellas
      items.forEach((it, i) => { const dy = antes[i] - it.offsetTop; if (Math.abs(dy) > 1) gsap.fromTo(it, { y: dy }, { y: 0, duration: 0.5, ease: 'expo.out', overwrite: true, clearProps: 'transform' }); });
      if (k >= 0) gsap.fromTo(items[k].querySelector('.preg-r p'), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.45, delay: 0.06, ease: 'power2.out', overwrite: true });
    }
  }
  function abrir(k) {
    const b = btns[k], y0 = b.getBoundingClientRect().top;
    poner(abierta === k ? -1 : k);
    // al cerrarse una de arriba, la pregunta pulsada no se mueve del sitio
    const dy = b.getBoundingClientRect().top - (anim ? gsap.getProperty(items[k], 'y') : 0) - y0;
    if (dy < -1) { const y = scrollY + dy; items.forEach((it) => { if (anim) { gsap.killTweensOf(it); gsap.set(it, { clearProps: 'transform' }); } }); L.lenis ? L.lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }
    window.ScrollTrigger && ScrollTrigger.refresh();
  }
  btns.forEach((b, i) => {
    b.addEventListener('click', () => abrir(i));
    b.addEventListener('keydown', (e) => {
      const k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: N - 1 }[e.key];
      if (k === undefined || !btns[k]) return; e.preventDefault(); btns[k].focus();
    });
  });
  caras.forEach((c, i) => c.addEventListener('click', () => { if (abierta !== i) abrir(i); const r = btns[i].getBoundingClientRect(); if (r.top < 100 || r.bottom > innerHeight * 0.8) L.irA && L.irA(scrollY + r.top - innerHeight * 0.3); }));

  // al llegar: la pieza entra girando y se para en la primera; si la URL trae #pq-3, en esa
  const h = location.hash.match(/^#pq-(\d+)$/), ini = h && items[+h[1]] ? +h[1] : 0;
  giro.g = mira() - (ini / N) * 360 - (anim ? 150 : 0); pinta(); poner(ini, false);
  addEventListener('resize', () => abierta >= 0 && girar(abierta));
  if (anim) {
    gsap.from(gema.querySelector('svg'), { scale: 0.86, opacity: 0, duration: 1.2, ease: 'expo.out' });
    // sigue viva: respira y se inclina hacia el ratón
    const svg = gema.querySelector('svg'), resp = gsap.to(gema, { y: -14, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    ScrollTrigger.create({ trigger: gema.parentElement, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? resp.play() : resp.pause()) });
    if (L.fino) {
      gsap.set(svg, { transformPerspective: 1100 });
      const rx = gsap.quickTo(svg, 'rotationX', { duration: 0.8, ease: 'power2.out' }), ry = gsap.quickTo(svg, 'rotationY', { duration: 0.8, ease: 'power2.out' });
      mundo.addEventListener('pointermove', (e) => { const r = gema.getBoundingClientRect(); ry(Math.max(-14, Math.min(14, ((e.clientX - r.left - r.width / 2) / innerWidth) * 26))); rx(Math.max(-10, Math.min(10, -((e.clientY - r.top - r.height / 2) / innerHeight) * 18))); });
    }
  }
})();
