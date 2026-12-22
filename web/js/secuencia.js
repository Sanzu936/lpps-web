/* LPPS · reproductor de fotogramas en canvas, compartido (hero, pagos, sello, «somos dos»).
   new LPPS.Secuencia(canvas, { ruta: (i) => url, n, ajuste: 'cover'|'contain', foco: [x, y] }) · cargar() · ver(f) admite decimales (funde dos fotogramas) */
(() => {
  const L = (window.LPPS = window.LPPS || {});
  L.Secuencia = class {
    constructor(cv, o) {
      this.cv = cv; this.cx = cv.getContext('2d'); this.o = Object.assign({ ajuste: 'contain', foco: [0.5, 0.5], funde: true }, o);
      this.im = new Array(o.n); this.ok = new Array(o.n).fill(false); this.f = 0; this.ultimo = '';
      new ResizeObserver(() => { this.medir(); this.ver(this.f, true); }).observe(cv); this.medir();
    }
    medir() { const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 1.75); this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d)); }
    una(i, baja) {
      if (this.im[i]) return this.im[i].p;
      const im = new Image(); im.decoding = 'async'; if (baja) im.fetchPriority = 'low'; const e = { im };
      e.p = new Promise((res) => { im.onload = () => { this.ok[i] = true; if (Math.abs(this.f - i) < 6) this.ver(this.f, true); res(true); }; im.onerror = () => res(false); });
      im.src = this.o.ruta(i); this.im[i] = e; return e.p;
    }
    // primero 1 de cada `paso`; después el resto
    async cargar(paso = 5) {
      const a = [], b = []; const salto = this.o.salto || 1; for (let i = 0; i < this.o.n; i += salto) (i % paso === 0 || i === this.o.n - 1 ? a : b).push(i);
      await this.una(a[Math.floor(a.length / 2)]); for (let k = 0; k < a.length; k += 4) await Promise.all(a.slice(k, k + 4).map((i) => this.una(i, true)));
      for (let k = 0; k < b.length; k += 4) await Promise.all(b.slice(k, k + 4).map((i) => this.una(i, true)));
      this.completa = true; return this;
    }
    cerca(i) { for (let k = 0; k < this.o.n; k++) { if (this.ok[i - k]) return i - k; if (this.ok[i + k]) return i + k; } return -1; }
    pinta(i, a) {
      const { cv, cx } = this, im = this.im[i].im, s = Math[this.o.ajuste === 'cover' ? 'max' : 'min'](cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      cx.globalAlpha = a; cx.drawImage(im, (cv.width - w) * this.o.foco[0], (cv.height - h) * this.o.foco[1], w, h);
    }
    ver(f, fuerza) {
      this.f = f = Math.max(0, Math.min(this.o.n - 1, f)); const i = Math.floor(f), t = f - i, a = this.cerca(i); if (a < 0) return false;
      const funde = this.o.funde && t > 0.04 && a === i && this.ok[i + 1]; const clave = `${a}|${funde ? t.toFixed(2) : 0}`; if (clave === this.ultimo && !fuerza) return true; this.ultimo = clave;
      this.cx.globalAlpha = 1; this.cx.clearRect(0, 0, this.cv.width, this.cv.height); this.pinta(a, 1); if (funde) this.pinta(i + 1, t); this.cx.globalAlpha = 1; if (!this.pintada) { this.pintada = true; this.cv.parentElement.classList.add('pintada'); } return true;
    }
  };
  // bucle que solo corre mientras se ve
  L.mientrasSeVe = (el, fn, margen = '100px') => { let v = false, c = false, u = 0; const b = (t) => { if (!v) { c = false; return; } fn(t, Math.min(0.05, (t - u) / 1000)); u = t; requestAnimationFrame(b); }; new IntersectionObserver(([e]) => { v = e.isIntersecting; if (v && !c) { c = true; u = performance.now(); requestAnimationFrame(b); } }, { rootMargin: margen }).observe(el); };
  L.alAcercarse = (el, fn, margen = '900px') => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: `${margen} 0px` }); io.observe(el); };
})();
