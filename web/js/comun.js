/* LPPS v4 · comportamiento común: scroll suave, barra, menú en capas, transición, cápsula de carga,
   cursor de cristal, titulares que se encienden, H1 que sube, «LPPS» del pie y formulario de la versión gratis. */
(() => {
  const d = document, html = d.documentElement;
  const reducido = html.classList.contains('reducido');
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const raiz = html.dataset.raiz || './';
  const L = (window.LPPS = window.LPPS || {});
  L.reducido = reducido; L.fino = fino; L.raiz = raiz;
  const hayGsap = typeof window.gsap !== 'undefined';
  if (hayGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
  }

  // ---------- scroll suave (Lenis + ScrollTrigger) ----------
  if (hayGsap && window.Lenis && !reducido) {
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true });
    L.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  L.irA = (y) => (L.lenis ? L.lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reducido ? 'auto' : 'smooth' }));

  // ---------- barra: se encoge al bajar, se esconde y vuelve al subir; rombo bajo el activo ----------
  const barra = d.querySelector('[data-barra]');
  if (barra) {
    let ultimo = scrollY;
    const alScroll = () => {
      const y = scrollY;
      barra.classList.toggle('encogida', y > 80);
      if (!html.classList.contains('menu-abierto')) barra.classList.toggle('escondida', y > 260 && y > ultimo + 2);
      if (y < ultimo - 2) barra.classList.remove('escondida');
      ultimo = y;
    };
    addEventListener('scroll', alScroll, { passive: true }); alScroll();
    const pastilla = barra.querySelector('.barra-pastilla');
    pastilla.addEventListener('pointermove', (e) => { const r = pastilla.getBoundingClientRect(); pastilla.style.setProperty('--mx', `${e.clientX - r.left}px`); });
    barra.addEventListener('focusin', () => barra.classList.remove('escondida'));
    const lista = barra.querySelector('.barra-enlaces'), rombo = barra.querySelector('.barra-rombo');
    const activo = lista && lista.querySelector('[aria-current="page"]');
    const ponRombo = (a) => {
      if (!a || !rombo) { rombo && rombo.classList.remove('visible'); return; }
      const rl = lista.getBoundingClientRect(), ra = a.getBoundingClientRect();
      rombo.style.setProperty('--rx', `${ra.left - rl.left + ra.width / 2 - 3.5}px`);
      rombo.classList.add('visible');
    };
    if (lista) {
      const volver = () => ponRombo(activo);
      lista.querySelectorAll('.barra-enlace').forEach((a) => { a.addEventListener('pointerenter', () => setTimeout(() => ponRombo(a), 60)); a.addEventListener('focus', () => ponRombo(a)); });
      lista.addEventListener('pointerleave', volver);
      d.fonts && d.fonts.ready.then(volver); addEventListener('resize', volver); setTimeout(volver, 300);
    }
  }

  // ---------- menú: la página se aparta a la izquierda en tres capas (am-menu-17) ----------
  const menu = d.getElementById('menu');
  const capa = d.querySelector('[data-pagina-capa]');
  const abrir = d.querySelector('[data-menu-abrir]');
  if (menu && abrir && capa) {
    const cerrarBtn = menu.querySelector('[data-menu-cerrar]');
    const capas = menu.querySelectorAll('.menu-capa');
    const items = menu.querySelectorAll('.menu-enlaces li, .menu-pie > *');
    let tl = null, abierto = false;
    const estrecho = () => innerWidth <= 820;
    const destinoPagina = () => estrecho() ? { x: -innerWidth * 0.52, scale: 0.84 } : { x: -innerWidth * 0.06, scale: 0.6 };
    function abrirMenu() {
      if (abierto) return; abierto = true;
      L.lenis && L.lenis.stop();
      menu.hidden = false; abrir.setAttribute('aria-expanded', 'true');
      html.classList.add('menu-abierto'); barra && barra.classList.remove('escondida');
      const origenY = scrollY + innerHeight / 2;
      capa.style.transformOrigin = `0 ${origenY}px`;
      if (!hayGsap || reducido) { gsap && gsap.set(menu, { autoAlpha: 1 }); cerrarBtn.focus(); return; }
      tl && tl.kill();
      const t = destinoPagina();
      tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } })
        .fromTo(menu, { autoAlpha: 1 }, { autoAlpha: 1, duration: 0.01 })
        .to(capa, { x: t.x, scale: t.scale, duration: 0.9 }, 0)
        .fromTo(capas[1], { x: innerWidth * 0.5, scale: 1.25, autoAlpha: 0 }, { x: 0, scale: 1, autoAlpha: 1, duration: 0.95 }, 0.05)
        .fromTo(capas[0], { x: innerWidth * 0.5, scale: 1.25, autoAlpha: 0 }, { x: 28, scale: 1, autoAlpha: 1, duration: 1.0 }, 0.12)
        .fromTo(items, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: { each: 0.055, ease: 'power1.in' } }, 0.35);
      setTimeout(() => cerrarBtn.focus(), 60);
    }
    function cerrarMenu(rapido) {
      if (!abierto) return; abierto = false;
      abrir.setAttribute('aria-expanded', 'false');
      const fin = () => { menu.hidden = true; html.classList.remove('menu-abierto'); gsap && gsap.set(capa, { clearProps: 'transform' }); L.lenis && L.lenis.start(); };
      if (!hayGsap || reducido || rapido) { fin(); abrir.focus(); return; }
      tl && tl.kill();
      tl = gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: fin })
        .to(items, { autoAlpha: 0, duration: 0.25, ease: 'power2.in' }, 0)
        .to(capas, { x: innerWidth * 0.5, autoAlpha: 0, duration: 0.6, stagger: 0.04 }, 0)
        .to(capa, { x: 0, scale: 1, duration: 0.75 }, 0.05);
      abrir.focus();
    }
    L.cerrarMenu = cerrarMenu;
    abrir.addEventListener('click', abrirMenu);
    cerrarBtn.addEventListener('click', () => cerrarMenu());
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') cerrarMenu();
      if (e.key === 'Tab') {
        const f = [...menu.querySelectorAll('a, button')]; const i = f.indexOf(d.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    menu.querySelector('.menu-capas').addEventListener('click', () => cerrarMenu());
  }

  // ---------- transición entre páginas: el muro de cristal y el lobo (js/transicion.js) ----------
  const tr = d.querySelector('.transicion');
  function interno(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return false;
    if (u.pathname === location.pathname && u.hash) return false;
    return true;
  }
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || !interno(a)) return;
    e.preventDefault();
    const destino = a.href;
    try { sessionStorage.setItem('salto', '1'); } catch (_) {}
    if (!hayGsap || !tr) { location.href = destino; return; }
    if (reducido) { gsap.to('.pagina', { autoAlpha: 0, duration: 0.25, onComplete: () => (location.href = destino) }); return; }
    const ir = () => { if (ir.ya) return; ir.ya = true; location.href = destino; };
    setTimeout(ir, 1700); // por si algo se cuelga
    const T = L.transicion;
    if (!T || !T.lista()) { tr.style.visibility = 'visible'; gsap.fromTo(tr, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out', onComplete: ir }); return; }
    const r = a.getBoundingClientRect(), raton = e.clientX || e.clientY;
    T.cerrar(raton ? e.clientX : r.left + r.width / 2, raton ? e.clientY : r.top + r.height / 2, ir);
  });
  addEventListener('pageshow', (e) => { if (e.persisted && tr) { tr.style.visibility = 'hidden'; tr.style.opacity = ''; L.transicion && L.transicion.oculta(); } });
  // al llegar: el muro ya está puesto (foto del último fotograma) y estalla hacia la página nueva
  if (html.classList.contains('entrando') && tr) {
    if (!hayGsap || reducido) html.classList.remove('entrando');
    else if (L.transicion) L.transicion.abrir();
    else gsap.to(tr, { autoAlpha: 0, duration: 0.4, onComplete: () => html.classList.remove('entrando') });
  }

  // ---------- cápsula de carga (am-hero-7): solo la primera visita de la sesión ----------
  L.cargaLista = Promise.resolve();
  if (html.classList.contains('cargando')) {
    const c = d.querySelector('.carga');
    try { sessionStorage.setItem('cargado', '1'); } catch (_) {}
    L.cargaLista = new Promise((resolver) => {
      if (!hayGsap || !c) { html.classList.remove('cargando'); resolver(); return; }
      L.lenis && L.lenis.stop(); scrollTo(0, 0);
      const cap = c.querySelector('.carga-capsula'), rel = c.querySelector('.carga-relleno'), osc = c.querySelector('.carga-txt-osc'), txt = c.querySelectorAll('.carga-txt');
      const fin = () => { html.classList.remove('cargando'); L.lenis && L.lenis.start(); };
      const tl = gsap.timeline({ onComplete: fin });
      tl.fromTo(cap, { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.28, ease: 'power3.out' })
        .to(rel, { scaleX: 1, duration: 0.62, ease: 'power2.inOut' }, 0.12)
        .to(osc, { clipPath: 'inset(0 0% 0 0)', duration: 0.62, ease: 'power2.inOut' }, 0.12)
        .to(txt, { autoAlpha: 0, duration: 0.14 }, 0.8)
        .add(() => resolver(), 0.86)
        .to(cap, { width: () => innerWidth, height: () => innerHeight, borderRadius: 0, duration: 0.55, ease: 'expo.inOut' }, 0.84)
        .to(rel, { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 1.0)
        .to(c, { backgroundColor: 'rgba(10,10,13,0)', duration: 0.35 }, 1.0)
        .to(cap, { boxShadow: 'none', background: 'transparent', duration: 0.3 }, 1.05);
      setTimeout(fin, 2500);
    });
  }

  // ---------- cursor de cristal (glass-cursor) ----------
  const cur = d.querySelector('.cursor');
  if (cur && fino && !reducido) {
    // mapa de lente: el centro empuja hacia fuera (aumenta) y el canto comprime
    const fe = d.querySelector('[data-lente-mapa]');
    if (fe) {
      const s = 64, cv = d.createElement('canvas'); cv.width = cv.height = s; const cx = cv.getContext('2d'); const img = cx.createImageData(s, s);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const nx = (x / (s - 1)) * 2 - 1, ny = (y / (s - 1)) * 2 - 1, r = Math.min(1, Math.hypot(nx, ny));
        const k = r < 1 ? Math.sin(r * Math.PI) * 0.9 : 0; const i = (y * s + x) * 4;
        img.data[i] = 128 - nx * k * 127; img.data[i + 1] = 128 - ny * k * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
      }
      cx.putImageData(img, 0, 0); fe.setAttribute('href', cv.toDataURL());
    }
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, vivo = false;
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; if (!vivo) { x = tx; y = ty; vivo = true; } cur.classList.add('activo'); }, { passive: true });
    d.addEventListener('pointerleave', () => cur.classList.remove('activo'));
    const paso = () => { x += (tx - x) * 0.32; y += (ty - y) * 0.32; cur.style.transform = `translate3d(${x}px, ${y}px, 0)`; requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    d.addEventListener('pointerover', (e) => {
      const t = e.target;
      const campo = t.closest('input, textarea, select, [contenteditable]');
      cur.classList.toggle('oculto', !!campo || !!t.closest('[data-sin-cursor]'));
      cur.classList.toggle('grande', !campo && !!t.closest('a, button, label, [data-cursor="grande"], summary'));
    });
  }

  // ---------- H2: las palabras se encienden al llegar al centro (luminous-type) ----------
  function encender(el) {
    if (el.dataset.luzHecho) return; el.dataset.luzHecho = '1';
    const texto = el.textContent.trim();
    // envuelve cada palabra conservando etiquetas internas
    const recorrer = (n) => {
      [...n.childNodes].forEach((h) => {
        if (h.nodeType === 3) {
          const partes = h.textContent.split(/(\s+)/);
          const frag = d.createDocumentFragment();
          partes.forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) frag.append(p); else { const s = d.createElement('span'); s.className = 'luz-p'; s.textContent = p; frag.append(s); } });
          h.replaceWith(frag);
        } else if (h.nodeType === 1) recorrer(h);
      });
    };
    recorrer(el);
    if (!el.getAttribute('aria-label') && el.tagName !== 'H2' && el.tagName !== 'P') el.setAttribute('aria-label', texto);
    const ps = [...el.querySelectorAll('.luz-p')];
    if (reducido || !hayGsap) { ps.forEach((p) => p.classList.add('encendida')); return; }
    let max = 0;
    ScrollTrigger.create({
      trigger: el, start: 'top 82%', end: 'bottom 48%',
      onUpdate: (st) => {
        if (st.progress <= max) return; max = st.progress;
        const n = Math.round(max * ps.length * 1.05);
        ps.forEach((p, i) => { if (i < n && !p.classList.contains('encendida')) { p.classList.add('encendida', 'recien'); setTimeout(() => p.classList.remove('recien'), 900); } });
      },
    });
  }
  d.querySelectorAll('[data-luz]').forEach(encender);
  L.encender = encender;

  // ---------- H1 de las páginas: sube por palabras desde detrás de una línea ----------
  L.subirH1 = (h1, retraso = 0) => {
    if (!h1 || !hayGsap || !window.SplitText || h1.dataset.subido) return null;
    h1.dataset.subido = '1';
    const split = SplitText.create(h1, { type: 'lines,words', linesClass: 'h1-linea', aria: 'auto' });
    if (reducido) return null;
    return gsap.from(split.words, { yPercent: 105, duration: 1.0, ease: 'expo.out', stagger: { each: 0.06 }, delay: retraso, onComplete: () => split.revert() });
  };
  d.fonts && d.fonts.ready.then(() => {
    d.querySelectorAll('[data-h1]:not([data-h1-propio])').forEach((h) => L.cargaLista.then(() => L.subirH1(h, html.classList.contains('entrando') ? 0.35 : 0.05)));
    hayGsap && ScrollTrigger.refresh();
  });

  // ---------- «LPPS» del pie: cada letra se ensancha con el ratón (ancho 75-125) ----------
  const lpps = d.querySelector('.pie-lpps');
  if (lpps) {
    const letras = [...lpps.children];
    if (fino && !reducido) {
      let raf = 0, mx = -9999;
      const pinta = () => { raf = 0; letras.forEach((l) => { const r = l.getBoundingClientRect(); const dx = Math.abs(mx - (r.left + r.width / 2)); const k = Math.max(0, 1 - dx / (innerWidth * 0.32)); l.style.setProperty('--w', `${75 + 50 * k}%`); }); };
      lpps.parentElement.addEventListener('pointermove', (e) => { mx = e.clientX; if (!raf) raf = requestAnimationFrame(pinta); });
      lpps.parentElement.addEventListener('pointerleave', () => letras.forEach((l) => l.style.setProperty('--w', '100%')));
    } else if (hayGsap && !reducido) {
      ScrollTrigger.create({ trigger: lpps, start: 'top bottom', end: 'bottom top', onUpdate: (st) => letras.forEach((l, i) => l.style.setProperty('--w', `${75 + 50 * Math.abs(Math.sin(st.progress * Math.PI * 1.4 + i * 0.7))}%`)) });
    }
  }

  // ---------- el lobo del pie mira hacia el ratón (sus tres caras se separan un poco) ----------
  const pieLobo = d.querySelector('.pie-lobo');
  if (pieLobo && fino && !reducido) pieLobo.closest('.pie').addEventListener('pointermove', (e) => {
    const r = pieLobo.getBoundingClientRect();
    pieLobo.style.setProperty('--lx', `${Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth)) * 26}px`);
    pieLobo.style.setProperty('--ly', `${Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight)) * 18}px`);
  });

  // ---------- formulario de la versión gratis ----------
  const limpia = (v) => v.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
  d.querySelectorAll('.gratis-form').forEach((f) => {
    const link = f.querySelector('[name="link"]'), url = f.querySelector('.ml-url'), linea = f.querySelector('.gratis-linea');
    const err = f.querySelector('.form-error');
    let urlTw = null;
    const grabar = () => {
      const v = limpia(link.value) || 'tuweb.es';
      linea.classList.toggle('lleno', !!link.value);
      if (!url) return;
      url.textContent = v.length > 34 ? v.slice(0, 33) + '…' : v;
      if (hayGsap && !reducido) { urlTw && urlTw.kill(); urlTw = gsap.fromTo(url, { strokeDasharray: '0 400' }, { strokeDasharray: '400 0', duration: 0.9, ease: 'power2.out' }); }
    };
    let t = 0; link.addEventListener('input', () => { clearTimeout(t); t = setTimeout(grabar, 120); });
    // datos que llegan de la home: el link por la URL, nombre y teléfono por sessionStorage
    if (f.hasAttribute('data-form')) {
      const q = new URLSearchParams(location.search).get('web');
      if (q) { link.value = q; grabar(); }
      try { const g = JSON.parse(sessionStorage.getItem('gratis') || 'null'); if (g) { f.nombre.value = g.nombre || ''; f.telefono.value = g.telefono || ''; sessionStorage.removeItem('gratis'); } } catch (_) {}
    }
    f.addEventListener('submit', (e) => {
      const faltan = [...f.querySelectorAll('[required]')].filter((c) => (c.type === 'checkbox' ? !c.checked : !c.value.trim()));
      f.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
      if (faltan.length) {
        e.preventDefault();
        faltan.forEach((c) => c.setAttribute('aria-invalid', 'true'));
        const n = faltan[0];
        err.textContent = n.name === 'link' ? 'Pega el link de tu web para que podamos verla.' : n.name === 'nombre' ? 'Dinos cómo te llamas.' : n.name === 'telefono' ? 'Necesitamos un teléfono para llamarte.' : 'Marca la casilla de privacidad para enviarlo.';
        n.focus(); return;
      }
      err.textContent = '';
      if (f.dataset.lleva) {
        e.preventDefault();
        try { sessionStorage.setItem('gratis', JSON.stringify({ nombre: f.nombre.value, telefono: f.telefono.value })); sessionStorage.setItem('salto', '1'); } catch (_) {}
        location.href = `${f.dataset.lleva}?web=${encodeURIComponent(limpia(link.value))}`;
        return;
      }
      if (f.getAttribute('action').startsWith('mailto:')) {
        e.preventDefault();
        const cuerpo = `Link de mi web: ${link.value}\nNombre: ${f.nombre.value}\nTeléfono: ${f.telefono.value}`;
        location.href = `${f.getAttribute('action')}?subject=${encodeURIComponent('Quiero mi versión gratis')}&body=${encodeURIComponent(cuerpo)}`;
        f.classList.add('enviado');
        f.querySelector('.form-ok').textContent = 'Se ha abierto tu correo con los datos. Envíalo y te llamamos cuando esté hecha.';
      }
    });
  });

  // ---------- recalcular al cargar imágenes y fuentes ----------
  addEventListener('load', () => hayGsap && ScrollTrigger.refresh());
})();
