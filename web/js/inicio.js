/* LPPS v4 · inicio: (el hero y los pasos están en viaje-inicio.js) las cuatro piezas tras cristal acanalado
   (am-webgl-15), el certificado, las dos maneras de pagar, el haz de las objeciones y los dos nombres. */
(() => {
  const d = document, html = d.documentElement;
  const L = window.LPPS || {};
  const reducido = html.classList.contains('reducido');
  const raiz = html.dataset.raiz || './';
  const hayGsap = typeof window.gsap !== 'undefined';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // =====================================================================
  // CUATRO PIEZAS: cristal acanalado que ondula y se aclara al centrarse o al pasar el ratón (am-webgl-15)
  // =====================================================================
  const piezas = [...d.querySelectorAll('[data-acanalado]')];
  piezas.forEach((p) => {
    const activar = () => piezas.forEach((o) => o.classList.toggle('activa', o === p));
    if (L.fino) p.addEventListener('pointerenter', activar);
    p.addEventListener('focus', activar);
  });
  // en móvil es un carrusel: se abre la que queda en el centro
  const gal = d.querySelector('[data-galeria]');
  if (gal) {
    let r = 0; const centro = () => { r = 0; if (gal.scrollWidth <= gal.clientWidth + 4) return; const g = gal.getBoundingClientRect(), c = g.left + g.width / 2; let m = piezas[0], md = 1e9; piezas.forEach((p) => { const b = p.getBoundingClientRect(), x = Math.abs(b.left + b.width / 2 - c); if (x < md) { md = x; m = p; } }); piezas.forEach((o) => o.classList.toggle('activa', o === m)); };
    gal.addEventListener('scroll', () => { if (!r) r = requestAnimationFrame(centro); }, { passive: true });
  }
  if (!reducido) piezas.forEach((p) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); acanalar(p); } }, { rootMargin: '600px 0px' });
    io.observe(p);
  });

  function acanalar(p) {
    const cv = p.querySelector('.pieza-lienzo'), img = p.querySelector('.pieza-img');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;
    const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
    const FS = `precision mediump float;varying vec2 v;uniform sampler2D im;uniform float k;uniform float t;uniform float n;uniform vec2 m;
    void main(){
      vec2 uv=vec2(v.x,1.-v.y);
      float s=uv.x*n+sin(uv.y*3.+t*.6)*.18*k; float f=fract(s);
      float lente=(f-.5);
      float onda=sin(uv.y*9.+t*1.1+m.x*3.)*.004*k;
      vec2 off=vec2(lente*(1./n)*1.9*k+onda,(m.y-.5)*.01*k);
      vec3 c=vec3(texture2D(im,uv+off*1.06).r,texture2D(im,uv+off).g,texture2D(im,uv+off*.94).b);
      float borde=smoothstep(0.,.08,f)*smoothstep(1.,.9,f);
      c*=mix(1.,.62+.38*borde,k);
      c+=vec3(1.)*pow(max(0.,1.-abs(f-.2)*10.),3.)*.12*k;
      c=mix(c,c*vec3(.78,.82,.92),.35*k);
      gl_FragColor=vec4(c,1.);}`;
    const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    const uK = gl.getUniformLocation(pr, 'k'), uT = gl.getUniformLocation(pr, 't'), uN = gl.getUniformLocation(pr, 'n'), uM = gl.getUniformLocation(pr, 'm');
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const recorte = d.createElement('canvas'), rc = recorte.getContext('2d');
    function textura() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 1.5);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      // la parte de arriba de la captura larga, encuadrada como object-fit: cover; object-position: top
      const iw = img.naturalWidth, ih = img.naturalHeight; const esc = Math.max(r.width / iw, r.height / ih);
      const sw = r.width / esc, sh2 = r.height / esc; const sx = (iw - sw) / 2;
      recorte.width = Math.min(1400, Math.round(sw)); recorte.height = Math.round(recorte.width * sh2 / sw);
      rc.drawImage(img, sx, 0, sw, sh2, 0, 0, recorte.width, recorte.height);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, recorte);
      gl.uniform1f(uN, Math.max(10, Math.min(30, r.width / 46)));
    }
    const listo = () => { textura(); p.classList.add('webgl'); bucle(); };
    let visible = false, k = 1, mx = 0.5, my = 0.5, t0 = performance.now(), corriendo = false;
    p.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
    function bucle() {
      if (!visible) { corriendo = false; return; } corriendo = true;
      const objetivo = p.classList.contains('activa') ? 0 : 1;
      k += (objetivo - k) * 0.09;
      gl.uniform1f(uK, k); gl.uniform1f(uT, (performance.now() - t0) / 1000); gl.uniform2f(uM, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(bucle);
    }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !corriendo && p.classList.contains('webgl')) bucle(); }).observe(p);
    new ResizeObserver(() => p.classList.contains('webgl') && textura()).observe(cv);
    if (img.complete && img.naturalWidth) listo(); else img.addEventListener('load', listo, { once: true });
  }

  // =====================================================================
  // CERTIFICADO: las filas se imprimen y el lobo estampa su sello
  // =====================================================================
  const cert = d.querySelector('[data-certificado]');
  if (cert) {
    const filas = [...cert.querySelectorAll('.cert-fila')], cv = cert.querySelector('[data-sello]');
    let med = null, sellado = 0, gx = 0;
    const llenar = (n) => filas.forEach((f, i) => i < n && f.classList.add('llena'));
    if (reducido || !hayGsap || !L.Secuencia) { llenar(5); cert.classList.add('sellado'); }
    else {
      L.alAcercarse(cert, () => { med = new L.Secuencia(cv, { n: 60, salto: innerWidth < 800 ? 2 : 1, ruta: (i) => `${raiz}medalla/m${String(i + 1).padStart(2, '0')}.webp` }); med.cargar(4); });
      gsap.from(cert.querySelectorAll('.cert-orla path'), { drawSVG: '0%', duration: 2.2, ease: 'power2.inOut', stagger: 0.12, scrollTrigger: { trigger: cert, start: 'top 78%' } });
      ScrollTrigger.create({ trigger: cert, start: 'top 68%', end: 'bottom 88%', onUpdate: (s) => { llenar(Math.floor(s.progress * 6)); if (s.progress > 0.9) estampar(); }, onLeave: () => { llenar(5); estampar(); } });
      const estampar = () => { if (sellado) return; sellado = performance.now(); cert.classList.add('sellado'); };
      if (L.fino) { cert.addEventListener('pointermove', (e) => { const r = cert.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; gx = x - 0.5; cert.style.setProperty('--ry', `${(x - 0.5) * 7}deg`); cert.style.setProperty('--rx', `${(0.5 - y) * 5}deg`); cert.style.setProperty('--bx', `${x * 100}%`); cert.style.setProperty('--by', `${y * 100}%`); }); cert.addEventListener('pointerleave', () => { gx = 0; cert.style.setProperty('--ry', '0deg'); cert.style.setProperty('--rx', '0deg'); }); }
      let ang = 0;
      L.mientrasSeVe(cert, (t, dt) => { if (!med) return; const u = sellado ? Math.min(1, (t - sellado) / 900) : 0, giro = sellado ? (1 - Math.pow(1 - u, 3)) * 60 : 0; const obj = gx * 16 + Math.sin(t * 0.0007) * 3; ang += (obj - ang) * Math.min(1, dt * 5); med.ver((((giro + ang) % 60) + 60) % 59.99); });
    }
  }

  // =====================================================================
  // DOS MANERAS DE PAGAR: cada año, otra torre de cuotas; enfrente, una sola pieza
  // =====================================================================
  const comp = d.querySelector('[data-comparativa]');
  if (comp) {
    const rango = comp.querySelector('[data-anos]'), out = comp.querySelector('[data-anos-out]'), n = comp.querySelector('[data-cuotas]');
    let torre = null, med = null, meta = 12, va = 12, dentro = reducido || !hayGsap;
    const pon = () => { const a = +rango.value; out.textContent = `${a} ${a === 1 ? 'año' : 'años'}`; rango.setAttribute('aria-valuetext', out.textContent); rango.style.setProperty('--v', `${((a - 1) / 4) * 100}%`); comp.style.setProperty('--peso', (a - 1) / 4); meta = a * 12; if (reducido || !hayGsap) { n.textContent = meta; torre && torre.una(meta).then(() => torre.ver(meta)); } };
    rango.addEventListener('input', pon); pon();
    if (L.Secuencia) {
      L.alAcercarse(comp, () => {
        torre = new L.Secuencia(comp.querySelector('[data-pila]'), { n: 61, funde: false, salto: innerWidth < 800 ? 2 : 1, ruta: (i) => `${raiz}cuotas/c${String(i + 1).padStart(2, '0')}.webp` });
        med = new L.Secuencia(comp.querySelector('[data-medalla]'), { n: 60, salto: innerWidth < 800 ? 2 : 1, ruta: (i) => `${raiz}medalla/m${String(i + 1).padStart(2, '0')}.webp` });
        if (reducido) { torre.una(12).then(() => torre.ver(12)); med.una(0).then(() => med.ver(0)); } else { torre.una(0).then(() => torre.cargar(4)); med.cargar(4); }
      });
      if (!reducido && hayGsap) {
        ScrollTrigger.create({ trigger: comp, start: 'top 62%', once: true, onEnter: () => { va = 0; dentro = true; } });
        let giro = 60; rango.addEventListener('input', () => (giro += 30));
        L.mientrasSeVe(comp, (t, dt) => { if (!torre) return; if (dentro) { const paso = dt * Math.max(14, Math.abs(meta - va) * 2.4); va += Math.max(-paso, Math.min(paso, meta - va)); n.textContent = Math.round(va); } torre.ver(dentro ? va : 0); giro *= Math.exp(-dt * 2.2); med.ver((((Math.sin(t * 0.0009) * 6.5 - giro) % 60) + 60) % 59.99); });
      }
    }
  }

  // =====================================================================
  // OBJECIONES: al abrir una, un haz sale de la pieza pequeña, se refracta y se posa en la respuesta
  // =====================================================================
  const obj = d.querySelector('[data-objeciones]');
  if (obj) {
    const btns = [...obj.querySelectorAll('.obj-btn')];
    const svg = obj.querySelector('.obj-haz'), entra = svg.querySelector('.haz-entra'), sale = svg.querySelector('.haz-sale'), prisma = svg.querySelector('.obj-prisma');
    const lista = obj.querySelector('.obj-lista');
    function haz(btn, animar) {
      const ro = obj.getBoundingClientRect(), rl = lista.getBoundingClientRect();
      const reg = d.getElementById(btn.getAttribute('aria-controls'));
      const rr = (reg.hidden ? btn : reg).getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${ro.width} ${ro.height}`);
      const col = rl.left - ro.left; const px = col * 0.46, py = Math.min(ro.height * 0.5, 260);
      const s = Math.max(22, col * 0.16);
      prisma.setAttribute('d', `M${px} ${py - s} L${px + s * 0.9} ${py + s * 0.6} L${px - s * 0.9} ${py + s * 0.6} Z`);
      entra.setAttribute('d', `M0 ${py - s * 2.6} L${px - s * 0.3} ${py}`);
      const ty = rr.top - ro.top + Math.min(rr.height / 2, 40);
      sale.setAttribute('d', `M${px + s * 0.3} ${py} C${px + col * 0.4} ${py}, ${col - 30} ${ty}, ${col - 8} ${ty}`);
      if (animar && hayGsap && !reducido && window.DrawSVGPlugin) {
        gsap.fromTo(entra, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.35, ease: 'power2.in' });
        gsap.fromTo(sale, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.55, ease: 'power2.out', delay: 0.3 });
      }
    }
    function abrir(btn, animar = true) {
      btns.forEach((b) => { if (b !== btn) { b.setAttribute('aria-expanded', 'false'); d.getElementById(b.getAttribute('aria-controls')).hidden = true; } });
      const ab = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!ab)); d.getElementById(btn.getAttribute('aria-controls')).hidden = ab;
      if (!ab) requestAnimationFrame(() => haz(btn, animar)); else { entra.setAttribute('d', ''); sale.setAttribute('d', ''); }
      hayGsap && ScrollTrigger.refresh();
    }
    btns.forEach((b) => b.addEventListener('click', () => abrir(b)));
    addEventListener('resize', () => { const a = btns.find((b) => b.getAttribute('aria-expanded') === 'true'); a && haz(a, false); });
    // la primera, abierta al llegar
    if (hayGsap) ScrollTrigger.create({ trigger: obj, start: 'top 65%', once: true, onEnter: () => btns[0].getAttribute('aria-expanded') !== 'true' && abrir(btns[0]) });
    else abrir(btns[0], false);
  }

  // =====================================================================
  // SOMOS DOS: las dos mitades del lobo se buscan con el scroll y encajan; los nombres cambian de ancho
  // =====================================================================
  const dos = d.querySelector('[data-dos]');
  if (dos && !reducido && hayGsap && L.Secuencia) {
    const [pablo, lorien] = dos.querySelectorAll('.dos-nombre'), cv = dos.querySelector('.dos-lienzo'), v = matchMedia('(max-aspect-ratio: 1/1)').matches; let sec = null, p = 0, k = 0, mx = 0, vx = 0;
    dos.classList.add('viva');
    L.alAcercarse(dos, () => { sec = new L.Secuencia(cv, { n: 40, funde: false, ruta: (i) => `${raiz}${v ? 'union-sm' : 'union'}/u${String(i + 1).padStart(2, '0')}.webp` }); sec.cargar(4); });
    ScrollTrigger.create({ trigger: dos, start: 'top 30%', end: 'bottom bottom', onUpdate: (s) => { p = s.progress; } });
    if (L.fino) dos.addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; });
    L.mientrasSeVe(dos, (t, dt) => {
      k += (p - k) * Math.min(1, dt * 8); vx += (mx - vx) * Math.min(1, dt * 5); const u = clamp(k / 0.74, 0, 1), e = u * u * (3 - 2 * u);
      sec && sec.ver(e * 39); const a = 75 + 50 * e;
      pablo.style.fontStretch = `${clamp(a - vx * 22, 75, 125)}%`; lorien.style.fontStretch = `${clamp(a + vx * 22, 75, 125)}%`;
      pablo.style.transform = `translate3d(${(1 - e) * (v ? -12 : -7)}vw, 0, 0)`; lorien.style.transform = `translate3d(${(1 - e) * (v ? 12 : 7)}vw, 0, 0)`;
      cv.style.transform = `translate3d(${vx * 14}px, 0, 0)`; dos.classList.toggle('juntos', u > 0.96);
    }, '0px');
  }

})();
