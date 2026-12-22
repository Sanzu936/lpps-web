/* LPPS v4 · fichas de /ejemplos/<demo>/:
   1) antes y después con lente (glass-reveal): el antes en gris con una onda y un grano muy suaves;
      la lente de cristal deja ver la web nueva en color, con aumento y aberración en el canto.
      WebGL; reserva CSS con clip-path circle. Escritorio: sigue al ratón; táctil: se arrastra.
   2) recorrido: la captura larga baja dentro de un marco de facetas y sus tres notas se dibujan (DrawSVG).
   3) ordenador y móvil lado a lado, cada uno se desplaza un poco con el scroll. */
(() => {
  const d = document, html = d.documentElement;
  const L = window.LPPS || {};
  const reducido = html.classList.contains('reducido');
  const hayGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  // =========================================================
  // 1 · lente
  // =========================================================
  const caja = d.querySelector('[data-lente]');
  if (caja) lente(caja);

  function lente(caja) {
    const aro = caja.querySelector('.fl-aro');
    const lienzo = caja.querySelector('.fl-lienzo');
    const movil = matchMedia('(max-width: 700px)').matches;
    let W = 1, H = 1, R = 110;
    // posición (px dentro de la caja), objetivo y actual
    let x = 0, y = 0, tx = 0, ty = 0, dentro = false, arrastrando = false;

    const medir = () => {
      const r = caja.getBoundingClientRect(); W = r.width; H = r.height;
      R = parseFloat(getComputedStyle(caja).getPropertyValue('--r')) || 110;
    };
    const centro = () => { tx = W / 2; ty = H / 2; };
    medir(); centro(); x = tx; y = ty;
    const aplicar = () => {
      caja.style.setProperty('--x', `${x}px`); caja.style.setProperty('--y', `${y}px`);
      aro.setAttribute('aria-valuenow', String(Math.round((x / W) * 100)));
    };
    aplicar();

    // ---- ratón: la lente ES el cursor ----
    const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fino) {
      caja.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = caja.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; dentro = true; pedir(); });
      caja.addEventListener('pointerleave', () => { dentro = false; centro(); pedir(); });
    }
    // ---- dedo: se arrastra la lente (empieza en el centro) ----
    let ox = 0, oy = 0;
    aro.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      arrastrando = true; aro.setPointerCapture(e.pointerId);
      const r = caja.getBoundingClientRect(); ox = e.clientX - r.left - x; oy = e.clientY - r.top - y;
      aro.style.cursor = 'grabbing';
    });
    aro.addEventListener('pointermove', (e) => {
      if (!arrastrando) return;
      const r = caja.getBoundingClientRect();
      tx = Math.min(W - 10, Math.max(10, e.clientX - r.left - ox)); ty = Math.min(H - 10, Math.max(10, e.clientY - r.top - oy));
      x = tx; y = ty; pedir();
    });
    const soltar = () => { arrastrando = false; aro.style.cursor = ''; };
    aro.addEventListener('pointerup', soltar); aro.addEventListener('pointercancel', soltar);
    // ---- teclado ----
    aro.addEventListener('keydown', (e) => {
      const p = e.shiftKey ? 80 : 30;
      const m = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[e.key];
      if (e.key === 'Home') { centro(); pedir(); e.preventDefault(); return; }
      if (!m) return;
      e.preventDefault();
      tx = Math.min(W - 10, Math.max(10, tx + m[0])); ty = Math.min(H - 10, Math.max(10, ty + m[1]));
      aro.setAttribute('aria-valuetext', `Lente al ${Math.round((tx / W) * 100)} % de ancho y ${Math.round((ty / H) * 100)} % de alto`);
      pedir();
    });

    // ---- WebGL ----
    const gl = crearGL(); // con movimiento reducido, sin onda ni grano
    let visible = false, raf = 0, t0 = performance.now(), cambio = true;
    function pedir() { cambio = true; if (!raf && visible) raf = requestAnimationFrame(paso); }
    function paso(n) {
      raf = 0;
      const k = arrastrando || reducido ? 1 : 0.16; // amortiguado (follow ≈ 0,85)
      x += (tx - x) * k; y += (ty - y) * k;
      aplicar();
      const quieto = Math.abs(tx - x) < 0.3 && Math.abs(ty - y) < 0.3;
      if (gl) gl.pintar(x, y, (n - t0) / 1000);
      // la onda y el grano siguen vivos mientras se ve (salvo movimiento reducido)
      if (visible && (!quieto || (gl && !reducido))) raf = requestAnimationFrame(paso);
    }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }).observe(caja);
    addEventListener('resize', () => { const px = x / W, py = y / H; medir(); if (gl) gl.medir(); tx = x = px * W; ty = y = py * H; if (!dentro) centro(); pedir(); });

    function crearGL() {
      let c;
      try { c = lienzo.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false }); } catch (_) { c = null; }
      if (!c) return null;
      const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
      const fs = `precision highp float;
varying vec2 v;
uniform sampler2D uA, uD;
uniform vec2 uRes, uL, uFA, uFD;
uniform float uR, uT, uMov, uDpr;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 antes(vec2 uv){
  vec2 q = uv;
  q.x += sin(q.y * 18.0 + uT) * 0.0035 * uMov;           // onda suave
  q += (vec2(h(floor(uv * uRes / (2.0 * uDpr)) + floor(uT * 10.0)), h(floor(uv * uRes / (2.0 * uDpr)) + 3.1 + floor(uT * 10.0))) - .5) * 0.0012 * uMov; // grano
  vec3 c = texture2D(uA, clamp(q, 0.0, 1.0) * uFA).rgb;
  float g = dot(c, vec3(.299, .587, .114));
  return vec3(g) * .8 + .02;
}
vec3 despues(vec2 uv){ return texture2D(uD, clamp(uv, 0.0, 1.0) * uFD).rgb; }
void main(){
  vec2 px = v * uRes;
  vec2 dv = px - uL;
  float r = length(dv) / uR;
  vec3 fuera = antes(v);
  // sombra de la lente sobre el antes
  fuera *= 1.0 - 0.35 * (1.0 - smoothstep(1.0, 1.22, r)) * step(1.0, r);
  float aa = 1.5 * uDpr / uR;
  float m = 1.0 - smoothstep(1.0 - aa, 1.0, r);
  vec3 col = fuera;
  if (r < 1.02) {
    float k = 1.0 - 0.22 * (1.0 - r * r);                 // aumento de lente
    vec2 o = dv * k;
    float ab = 0.045 * pow(r, 3.0);                        // aberración que crece hacia el canto
    vec2 uvR = (uL + o * (1.0 + ab)) / uRes;
    vec2 uvG = (uL + o) / uRes;
    vec2 uvB = (uL + o * (1.0 - ab)) / uRes;
    vec3 dentro = vec3(despues(uvR).r, despues(uvG).g, despues(uvB).b);
    // canto de cristal: filo cian abajo, luz blanca arriba a la izquierda
    float canto = smoothstep(.86, .995, r) * (1.0 - smoothstep(.995, 1.0, r));
    vec2 dir = dv / max(length(dv), 1e-3);
    float arriba = clamp(dot(dir, normalize(vec2(-.6, -.8))), 0., 1.);
    dentro += canto * (vec3(.36, .77, .89) * .55 * (1. - arriba) + vec3(1.) * .5 * arriba);
    dentro += (1.0 - smoothstep(0.0, 0.5, length(dv / uR - vec2(-.38, -.45)))) * .07;  // reflejo
    col = mix(fuera, dentro, m);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
      const sh = (t, s) => { const o = c.createShader(t); c.shaderSource(o, s); c.compileShader(o); if (!c.getShaderParameter(o, c.COMPILE_STATUS)) throw new Error(c.getShaderInfoLog(o)); return o; };
      let pr;
      try {
        pr = c.createProgram(); c.attachShader(pr, sh(c.VERTEX_SHADER, vs)); c.attachShader(pr, sh(c.FRAGMENT_SHADER, fs)); c.linkProgram(pr);
        if (!c.getProgramParameter(pr, c.LINK_STATUS)) throw new Error('link');
      } catch (e) { console.warn('lente:', e); return null; }
      c.useProgram(pr);
      const b = c.createBuffer(); c.bindBuffer(c.ARRAY_BUFFER, b); c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), c.STATIC_DRAW);
      const ap = c.getAttribLocation(pr, 'p'); c.enableVertexAttribArray(ap); c.vertexAttribPointer(ap, 2, c.FLOAT, false, 0, 0);
      const U = {}; ['uA', 'uD', 'uRes', 'uL', 'uFA', 'uFD', 'uR', 'uT', 'uMov', 'uDpr'].forEach((n) => (U[n] = c.getUniformLocation(pr, n)));
      c.uniform1i(U.uA, 0); c.uniform1i(U.uD, 1); c.uniform1f(U.uMov, reducido ? 0 : 1);
      // texturas: la parte de arriba de cada captura (ancho completo), sin pasar de 2048 px de alto
      const tex = [null, null], alto = [1, 1], anchoImg = [1, 1];
      let listas = 0, dpr = 1;
      const cargar = (src, i) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => {
          const w = Math.min(im.naturalWidth, 1000), esc = w / im.naturalWidth;
          const h = Math.min(2048, Math.round(im.naturalHeight * esc));
          const cv = d.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(im, 0, 0, w, im.naturalHeight * esc);
          const t = c.createTexture(); c.activeTexture(c.TEXTURE0 + i); c.bindTexture(c.TEXTURE_2D, t);
          c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL, false);
          c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, c.RGBA, c.UNSIGNED_BYTE, cv);
          c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, c.LINEAR); c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, c.LINEAR);
          c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE); c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE);
          tex[i] = t; alto[i] = h; anchoImg[i] = w;
          if (++listas === 2) { caja.classList.add('gl'); fracs(); pedir(); }
        };
        im.onerror = () => {};
        im.src = src;
      };
      cargar(movil ? caja.dataset.antesMov : caja.dataset.antes, 0);
      cargar(movil ? caja.dataset.despuesMov : caja.dataset.despues, 1);
      // la parte visible: mismo encuadre para el antes y el después (ancho completo, desde arriba)
      function fracs() {
        const f = (i) => Math.min(1, (anchoImg[i] * (H / W)) / alto[i]);
        c.uniform2f(U.uFA, 1, f(0)); c.uniform2f(U.uFD, 1, f(1));
      }
      function medirGL() {
        dpr = Math.min(devicePixelRatio || 1, 1.5);
        lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
        c.viewport(0, 0, lienzo.width, lienzo.height);
        c.uniform2f(U.uRes, lienzo.width, lienzo.height); c.uniform1f(U.uDpr, dpr);
        if (listas === 2) fracs();
      }
      medirGL();
      lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); caja.classList.remove('gl'); listas = -9; });
      return {
        medir: medirGL,
        pintar(px, py, t) {
          if (listas !== 2) return;
          c.uniform2f(U.uL, px * dpr, py * dpr); c.uniform1f(U.uR, R * dpr); c.uniform1f(U.uT, t);
          c.drawArrays(c.TRIANGLE_STRIP, 0, 4);
        },
      };
    }
  }

  // =========================================================
  // 2 · recorrido de la captura larga con sus notas
  // =========================================================
  const rec = d.querySelector('[data-recorrido]');
  if (rec) recorrido(rec);

  function recorrido(sec) {
    const pista = sec.querySelector('.fr-pista'), escena = sec.querySelector('.fr-escena');
    const marco = sec.querySelector('.fr-marco'), img = sec.querySelector('.fr-img'), notasCapa = sec.querySelector('.fr-notas');
    const notas = [...sec.querySelectorAll('.fr-nota')];
    let Wm = 0, Hm = 0, Him = 0;
    function maquetar() {
      const rm = marco.getBoundingClientRect(), re = escena.getBoundingClientRect();
      Wm = rm.width; Hm = rm.height; Him = Wm * 5.2;
      const izq = rm.left - re.left, der = re.right - rm.right;
      notas.forEach((n) => {
        const nx = parseFloat(n.dataset.x);
        const px = izq + nx * Wm; // el punto, en coordenadas de la escena
        const aLaDer = nx >= 0.5;
        const hueco = aLaDer ? der : izq;
        const fuera = hueco >= 200;
        n.classList.toggle('dentro', !fuera);
        const t = n.querySelector('.fr-nota-t'), path = n.querySelector('path'), punto = n.querySelector('circle');
        let fin;
        if (fuera) {
          fin = aLaDer ? izq + Wm + 28 : izq - 28;
          t.style.left = aLaDer ? `${fin + 12}px` : ''; t.style.right = aLaDer ? '' : `${re.width - fin + 12}px`;
          t.style.setProperty('--dx', aLaDer ? '8px' : '-8px');
        } else {
          // dentro del marco: la etiqueta se pone hacia el centro, sobre la captura
          const ancho = Math.min(200, Wm * 0.62);
          fin = aLaDer ? Math.max(izq + 12 + ancho, px - 46) : Math.min(izq + Wm - 12 - ancho, px + 46);
          t.style.left = aLaDer ? `${fin - ancho - 8}px` : `${fin + 8}px`; t.style.right = ''; t.style.maxWidth = `${ancho}px`;
          t.style.setProperty('--dx', '0px');
        }
        const yv = 40 + (fuera ? 0 : 0);
        path.setAttribute('d', `M${px} 40 L${(px + fin) / 2} ${yv} L${fin} ${yv}`);
        punto.setAttribute('cx', px); punto.setAttribute('cy', 40);
      });
    }
    maquetar();
    addEventListener('resize', maquetar);
    d.fonts && d.fonts.ready.then(maquetar);
    if (reducido || !hayGsap) { notas.forEach((n) => n.classList.add('vista')); return; }
    const lineas = notas.map((n) => n.querySelector('path'));
    gsap.set(lineas, { drawSVG: '0%' });
    const vistas = notas.map(() => false);
    ScrollTrigger.create({
      trigger: pista, start: 'top top', end: 'bottom bottom',
      onUpdate: (st) => {
        const mover = Math.max(0, Him - Hm) * st.progress;
        img.style.transform = `translate3d(0, ${-mover}px, 0)`;
        notasCapa.style.transform = `translate3d(0, ${-mover}px, 0)`;
        // una nota se dibuja cuando su punto entra en la mitad de arriba del marco
        notas.forEach((n, i) => {
          const y = parseFloat(n.dataset.y) * Him - mover;
          const ve = y < Hm * 0.72 && y > Hm * 0.06;
          if (ve === vistas[i]) return;
          vistas[i] = ve; n.classList.toggle('vista', ve);
          gsap.to(lineas[i], ve ? { drawSVG: '100%', duration: 0.8, ease: 'power2.out', overwrite: true } : { drawSVG: '0%', duration: 0.3, ease: 'power2.in', overwrite: true });
        });
      },
      onRefresh: maquetar,
    });
  }

  // =========================================================
  // 3 · ordenador y móvil, lado a lado: cada captura se desplaza dentro de su ventana
  // =========================================================
  const lados = d.querySelector('[data-lados]');
  if (lados && hayGsap && !reducido) {
    lados.querySelectorAll('.fd-ventana').forEach((v, i) => {
      const im = v.querySelector('img');
      gsap.fromTo(im, { y: 0 }, {
        y: () => -Math.min(im.offsetHeight - v.offsetHeight, v.offsetHeight * (i ? 0.7 : 0.45)), ease: 'none',
        scrollTrigger: { trigger: lados, start: 'top 85%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true },
      });
    });
  }
})();
