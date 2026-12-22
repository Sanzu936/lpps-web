/* LPPS v4 · DUELO: un escenario fijo que cambia de asalto con el scroll.
   En cada asalto primero se ve lo típico, en marcha; después el corte de cristal avanza, lo típico se apaga y la escena de LPPS actúa.
   Los bucles solo corren en el asalto que se ve y con el escenario en pantalla. */
(() => {
  const d = document, L = window.LPPS || {};
  const duelos = [...d.querySelectorAll('[data-duelo]')];
  if (!duelos.length || typeof gsap === 'undefined' || !window.ScrollTrigger || L.reducido) return;

  // golpe de esquirlas: salen despedidas del dibujo y se apagan
  const golpe = (tl, s, t) => tl.fromTo(s('.esq'), { x: (i, e) => -e.dataset.dx * 0.8, y: (i, e) => -e.dataset.dy * 0.8, scale: 0.4, opacity: 0, rotation: 0, transformOrigin: '50% 50%' },
    { x: (i, e) => +e.dataset.dx, y: (i, e) => +e.dataset.dy, scale: 1, rotation: (i) => (i % 2 ? 160 : -140), duration: 0.9, ease: 'expo.out' }, t).set(s('.esq'), { opacity: 1 }, t).to(s('.esq'), { opacity: 0, duration: 0.5, ease: 'power1.in' }, t + 0.35);

  // ---------- LO TÍPICO: bucles sin final ----------
  const TIPICO = {
    cuota(s) {
      let n = 1; const h = s('.j-hoja text')[0], h2 = s('.j-hoja-2 text')[0];
      const pon = () => { h.textContent = n; h2.textContent = n + 1; }; pon();
      return gsap.timeline({ repeat: -1, repeatDelay: 0.25, onRepeat: () => { n = n >= 99 ? 1 : n + 1; pon(); } })
        .fromTo(s('.j-moneda'), { y: -120, opacity: 0 }, { y: -120, opacity: 0, duration: 0.01 }, 0)
        .fromTo(s('.j-hoja'), { scaleY: 1, skewX: 0, svgOrigin: '300 74' }, { scaleY: 0, skewX: -10, duration: 0.42, ease: 'power2.in' }, 0.1)
        .to(s('.j-moneda'), { opacity: 1, duration: 0.05 }, 0.3)
        .to(s('.j-moneda'), { y: 0, duration: 0.4, ease: 'power2.in' }, 0.3)
        .to(s('.j-moneda, .j-pila'), { y: 23, duration: 0.3, ease: 'power3.out' }, 0.7);
    },
    ciegas(s) {
      const tl = gsap.timeline({ repeat: -1 });
      s('.j-m1, .j-m2').forEach((m, i) => tl.fromTo(m, { y: -260, opacity: 0, rotation: i ? 14 : -12, transformOrigin: '50% 50%' }, { y: -40, opacity: 1, rotation: 0, duration: 0.5, ease: 'power2.in' }, i * 1.1).to(m, { y: 110, duration: 0.3, ease: 'none' }, i * 1.1 + 0.5));
      [0.78, 1.88].forEach((t) => tl.fromTo(s('.j-caja'), { scaleY: 1, svgOrigin: '300 466' }, { scaleY: 0.975, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.out' }, t));
      return tl.to({}, { duration: 0.2 });
    },
    plantilla(s) {
      return gsap.timeline({ repeat: -1, repeatDelay: 0.3 })
        .set(s('.j-sello'), { opacity: 0 }, 0)
        .fromTo(s('.j-cinta'), { x: 0 }, { x: -190, duration: 0.75, ease: 'power2.inOut' }, 0.02)
        .to(s('.j-rodillo'), { rotation: '-=360', transformOrigin: '50% 50%', duration: 0.75, ease: 'power2.inOut' }, 0.02)
        .fromTo(s('.j-prensa'), { y: 0 }, { y: 66, duration: 0.2, ease: 'power3.in' }, 0.86)
        .set(s('.j-sello'), { opacity: 1 }, 1.06)
        .to(s('.j-prensa'), { y: 0, duration: 0.45, ease: 'power2.out' }, 1.12);
    },
    semanas(s) {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.2 }).set(s('.j-mes'), { y: 0, rotation: 0, opacity: 1 }, 0);
      tl.fromTo(s('.j-tacha'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, ease: 'power1.inOut', stagger: 0.62 }, 0.2);
      return tl.to(s('.j-mes'), { y: 170, x: -40, rotation: -13, opacity: 0, transformOrigin: '0% 0%', duration: 0.65, ease: 'power2.in' }, '+=0.25').set(s('.j-mes'), { x: 0 });
    },
    dueno(s) {
      return gsap.timeline({ repeat: -1 })
        .fromTo(s('.j-gancho'), { rotation: -4, svgOrigin: '513 -260' }, { rotation: 4, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
        .fromTo(s('.j-llave'), { rotation: 9, svgOrigin: '513 92' }, { rotation: -9, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0.12)
        .to(s('.j-presa'), { keyframes: { x: [0, 10, -3, 8, 0], rotation: [0, 0.9, -0.4, 0.6, 0] }, duration: 0.6, ease: 'power1.inOut', transformOrigin: '30% 100%' }, 0.9);
    },
    mantenimiento(s) {
      let n = 12; const c = s('.j-cont')[0];
      const tl = gsap.timeline({ repeat: -1 });
      // tres gotas seguidas: siempre hay una cayendo
      s('.j-gota').forEach((g, i) => tl.fromTo(g, { y: -34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power1.out' }, i * 0.6).to(g, { y: 200, duration: 0.62, ease: 'power2.in' }, i * 0.6 + 0.35)
        .add(() => { n = n >= 9999 ? 1 : n + 1; c.textContent = String(n).padStart(4, '0'); }, i * 0.6 + 0.4));
      tl.fromTo(s('.j-aguja-m'), { rotation: -60, svgOrigin: '210 182' }, { rotation: 60, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
      return tl;
    },
  };

  // ---------- CON LPPS: una actuación (paused) que acaba en reposo encendido ----------
  const LPPS = {
    cuota(s) {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(s('.j-pieza'), { y: -620, rotation: -34, transformOrigin: '50% 50%' }, { y: 0, rotation: 0, duration: 0.7, ease: 'power3.in' }, 0)
        .to(s('.j-base'), { y: 12, duration: 0.09, yoyo: true, repeat: 1 }, 0.68)
        .fromTo(s('.j-pieza'), { scaleY: 1 }, { scaleY: 0.955, svgOrigin: '300 364', duration: 0.1, yoyo: true, repeat: 1, immediateRender: false }, 0.7);
      golpe(tl, s, 0.68);
      return tl.fromTo(s('.j-destello'), { x: 0 }, { x: 460, duration: 1.1, ease: 'power2.inOut' }, 1.0);
    },
    ciegas(s) {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(s('.j-web'), { y: 128, scale: 0.66, transformOrigin: '50% 100%' }, { y: 0, scale: 1, duration: 1.2, ease: 'expo.out' }, 0.4)
        .fromTo(s('.j-web .w-b'), { opacity: 0.12 }, { opacity: 1, duration: 0.3, stagger: { each: 0.09, ease: 'power1.in' } }, 0.6)
        .fromTo(s('.j-tapa'), { x: 0, y: 0, rotation: 0, transformOrigin: '50% 50%' }, { x: 120, y: -262, rotation: 14, duration: 1.0, ease: 'expo.out' }, 0.15)
        .to(s('.j-tapa'), { opacity: 0.0, duration: 0.4 }, 0.8)
        .fromTo(s('.j-rayos polygon'), { opacity: 0 }, { opacity: 0.16, duration: 0.7, stagger: 0.12 }, 0.35);
      golpe(tl, s, 0.25); return tl;
    },
    plantilla(s) {
      const tl = gsap.timeline({ paused: true }), l = s('.j-lasca');
      const orden = [...l].sort((a, b) => (+b.dataset.dx - +b.dataset.dy) - (+a.dataset.dx - +a.dataset.dy));
      tl.fromTo(s('.j-filo'), { x: 560, y: 60, opacity: 1, rotation: 45 }, { x: 60, y: 420, duration: 1.7, ease: 'power1.inOut' }, 0).to(s('.j-filo'), { opacity: 0, duration: 0.2 }, 1.6)
        .fromTo(orden, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, transformOrigin: '50% 50%' }, { x: (i, e) => +e.dataset.dx, y: (i, e) => +e.dataset.dy + 60, rotation: (i) => (i % 2 ? 80 : -95), scale: 0.5, duration: 0.95, ease: 'power2.out', stagger: 0.065 }, 0.12)
        .to(orden, { opacity: 0, duration: 0.4, stagger: 0.065 }, 0.55);
      return tl;
    },
    semanas(s) {
      const tl = gsap.timeline({ paused: true }), o = { h: 0 }, t = s('.j-horas')[0];
      tl.fromTo(s('.j-webr .w-b, .j-webr .w-cara'), { opacity: (i, e) => (e.classList.contains('w-cara') ? 0.9 : 0.12) }, { opacity: 1, duration: 0.35, ease: 'power2.out', stagger: 0.05 }, 2.05)
        .fromTo(s('.j-aguja'), { rotation: 0, svgOrigin: '424 348' }, { rotation: 720, duration: 2.2, ease: 'power2.inOut' }, 0)
        .fromTo(s('.j-v1'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.in' }, 0)
        .fromTo(s('.j-v2'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.out' }, 1.1)
        .fromTo(o, { h: 0 }, { h: 48, duration: 2.2, ease: 'power2.inOut', onUpdate: () => (t.textContent = Math.round(o.h)) }, 0);
      golpe(tl, s, 2.1); return tl;
    },
    dueno(s) {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(s('.j-p1'), { x: -46, y: -20, rotation: -10, transformOrigin: '50% 50%' }, { x: 0, y: 0, rotation: 0, duration: 0.8, ease: 'expo.inOut' }, 0.55)
        .fromTo(s('.j-p2'), { x: 46, y: -20, rotation: 10, transformOrigin: '50% 50%' }, { x: 0, y: 0, rotation: 0, duration: 0.8, ease: 'expo.inOut' }, 0.62)
        .fromTo(s('.j-p3'), { y: 44, rotation: 8, transformOrigin: '50% 50%' }, { y: 0, rotation: 0, duration: 0.8, ease: 'expo.inOut' }, 0.7)
        .fromTo(s('.j-bar'), { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.09 }, 1.05)
        .fromTo(s('.j-llaveb'), { y: -420, rotation: -30, svgOrigin: '300 220' }, { y: 0, rotation: 0, duration: 0.9, ease: 'expo.out' }, 0)
        .to(s('.j-llaveb'), { rotation: 90, duration: 0.5, ease: 'back.out(1.6)' }, 1.15).to(s('.j-llaveb'), { rotation: 0, duration: 0.6, ease: 'power2.inOut' }, 1.9);
      golpe(tl, s, 1.2); return tl;
    },
    mantenimiento(s) {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(s('.j-cuerpo'), { y: 0 }, { y: 8, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.12)
        .fromTo(s('.j-arco'), { y: 0, rotation: 0, svgOrigin: '384 260' }, { y: -46, duration: 0.35, ease: 'back.out(2)' }, 0.2)
        .to(s('.j-arco'), { rotation: 24, duration: 0.7, ease: 'elastic.out(1, .55)' }, 0.42)
        .fromTo(s('.j-resto'), { x: (i) => (i ? -90 : 90), y: -190, rotation: (i) => (i ? -40 : 40), opacity: 0, transformOrigin: '50% 50%' }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.75, ease: 'bounce.out' }, 0.35);
      golpe(tl, s, 0.36); return tl;
    },
  };

  duelos.forEach((el) => {
    const asaltos = [...el.querySelectorAll('.du-asalto')], esc = el.querySelector('.du-escenario'), n = asaltos.length;
    const bisel = el.querySelector('.du-bisel'), filo = el.querySelector('.du-filo'), marcas = [...el.querySelectorAll('.du-marca')];
    const corta = matchMedia('(max-height: 519px)');     // móvil tumbado: bandas quietas
    const estrecho = matchMedia('(max-width: 820px)');
    if (corta.matches) return;
    el.classList.add('vivo');
    const A = asaltos.map((li) => {
      const a = li.querySelector('.du-a'), b = li.querySelector('.du-b'), q = (r) => (s) => r.querySelectorAll(s);
      const tip = TIPICO[li.dataset.escena](q(a)), lp = LPPS[li.dataset.escena](q(b));
      tip.pause(0.001); lp.progress(1).progress(0);
      const vive = gsap.to(b.querySelector('.du-svg'), { y: -12, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
      const brillo = b.querySelector('.j-destello') ? gsap.fromTo(b.querySelector('.j-destello'), { x: 0 }, { x: 460, duration: 1.2, ease: 'power2.inOut', repeat: -1, repeatDelay: 3.2, paused: true, immediateRender: false }) : null;
      lp.eventCallback('onComplete', () => { if (li.classList.contains('activo') && visible) { vive.play(); brillo && brillo.restart(true); } });
      return { li, a, b, da: a.querySelector('.du-dib'), db: b.querySelector('.du-dib'), ta: a.querySelector('.du-frase'), tb: b.querySelector('.du-frase'), tip, lp, vive, brillo };
    });

    let act = -1, visible = false, u = 0, meta = 0.56, c = 0.56, W = 0, H = 0, S = 0, vertical = false, sucio = true, sale = null, mx = 0, my = 0, px = 0, py = 0;
    const medir = () => { W = esc.clientWidth; H = esc.clientHeight; vertical = estrecho.matches; S = vertical ? H * 0.045 : W * 0.075; sucio = true;
      [bisel, filo].forEach((e) => (e.style.transform = '')); A.forEach((x) => { x.da.style.transform = x.db.style.transform = ''; }); };

    function cambiar(i) {
      if (i === act) return;
      const dir = i > act ? 1 : -1, viejo = A[act], x = A[i]; act = i;
      if (viejo) { viejo.tip.pause(); viejo.vive.pause(); viejo.brillo && viejo.brillo.pause(); viejo.lp.pause(); }
      A.forEach((y) => { y.li.style.zIndex = y === x ? 2 : y === viejo ? 1 : 0; if (y !== viejo && y !== x) { gsap.killTweensOf(y.li); y.li.classList.remove('activo'); gsap.set(y.li, { clearProps: 'opacity' }); } });
      x.li.classList.add('activo'); x.li.classList.remove('ganado');
      x.lp.pause(0); x.vive.pause(0); x.tip.timeScale(1); if (visible) x.tip.play(); sucio = true;
      marcas.forEach((m, k) => { m.toggleAttribute('aria-current', k === i); if (k === i) m.setAttribute('aria-current', 'step'); m.classList.toggle('hecha', k < i); });
      if (viejo) {
        gsap.fromTo(x.li, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out', overwrite: true, onComplete: () => { viejo !== A[act] && viejo.li.classList.remove('activo'); gsap.set(viejo.li, { clearProps: 'opacity' }); } });
        gsap.fromTo([x.ta, x.tb], { yPercent: 40 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.09, overwrite: true });
        gsap.fromTo(x.a.querySelector('.du-svg'), { y: 90 * dir }, { y: 0, duration: 0.8, ease: 'expo.out', overwrite: true });
      }
    }
    function estado() {
      const x = A[act]; if (!x) return;
      const gana = u > 0.26;
      if (gana && !x.li.classList.contains('ganado')) { x.li.classList.add('ganado'); if (visible) x.lp.play(); gsap.to(x.tip, { timeScale: 0.45, duration: 0.8 }); }
      else if (!gana && u < 0.12 && x.li.classList.contains('ganado')) { x.li.classList.remove('ganado'); x.vive.pause(); x.brillo && x.brillo.pause(); x.lp.pause(0); gsap.to(x.tip, { timeScale: 1, duration: 0.4 }); }
      const k = gsap.utils.clamp(0, 1, (u - 0.16) / 0.42), e = k * k * (3 - 2 * k);
      meta = vertical ? 0.545 - 0.1 * e : 0.56 - 0.135 * e;
    }
    function pintar() {
      if (!visible) return;
      const dc = meta - c, dx = mx - px, dy = my - py;
      if (!sucio && Math.abs(dc) < 0.0004 && Math.abs(dx) < 0.002 && Math.abs(dy) < 0.002) return;
      sucio = false; c += dc * 0.13; px += dx * 0.08; py += dy * 0.08;
      const av = vertical ? (0.545 - c) / 0.1 : (0.56 - c) / 0.135;
      let clip;
      if (vertical) {
        const y = c * H; clip = `polygon(0 ${y + S}px, 100% ${y - S}px, 100% 100%, 0 100%)`;
        const g = Math.atan2(-2 * S, W); bisel.style.transform = filo.style.transform = `translate3d(0, ${y + S}px, 0) skewY(${g}rad)`;
      } else {
        const p = c * W; clip = `polygon(${p + S}px 0, 100% 0, 100% 100%, ${p - S}px 100%)`;
        const g = Math.atan2(2 * S, H); bisel.style.transform = filo.style.transform = `translate3d(${p + S}px, 0, 0) skewX(${-g}rad)`;
      }
      A.forEach((x) => {
        if (!x.li.classList.contains('activo')) return;
        x.b.style.clipPath = clip;
        if (vertical) {
          x.da.style.transform = `translate(-50%, calc(-50% - ${av * 1.5}svh)) scale(${1 - av * 0.1})`;
          x.db.style.transform = `translate(-50%, calc(-50% - ${av * 1.5}svh)) scale(${0.92 + av * 0.12})`;
        } else {
          x.da.style.transform = `translate(calc(-50% - ${av * 3}vw + ${px * -8}px), calc(-62% + ${py * -6}px)) scale(${1 - av * 0.12})`;
          x.db.style.transform = `translate(calc(-50% - ${av * 4.5}vw + ${px * 14}px), calc(-62% + ${py * 10}px)) scale(${0.92 + av * 0.14})`;
        }
      });
    }

    medir(); cambiar(0);
    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onRefresh: medir,
      onUpdate: (t) => { const f = t.progress * n, i = Math.min(n - 1, Math.floor(f)); u = f - i; cambiar(i); estado(); } });
    ScrollTrigger.create({ trigger: el, start: 'top 80%', end: 'bottom 20%', onToggle: (t) => {
      visible = t.isActive; const x = A[act];
      if (visible) { sucio = true; x.tip.play(); if (x.li.classList.contains('ganado')) { x.lp.play(); if (x.lp.progress() === 1) { x.vive.play(); x.brillo && x.brillo.play(); } } }
      else { x.tip.pause(); x.vive.pause(); x.brillo && x.brillo.pause(); x.lp.pause(); }
    } });
    gsap.ticker.add(pintar);
    marcas.forEach((m, i) => m.addEventListener('click', () => L.irA ? L.irA(st.start + (st.end - st.start) * ((i + 0.62) / n)) : scrollTo(0, st.start + (st.end - st.start) * ((i + 0.62) / n))));
    if (L.fino) {
      esc.addEventListener('pointermove', (e) => { mx = (e.clientX / W) * 2 - 1; my = (e.clientY / H) * 2 - 1; });
      esc.addEventListener('pointerleave', () => { mx = my = 0; });
    }
  });
  ScrollTrigger.refresh();
})();
