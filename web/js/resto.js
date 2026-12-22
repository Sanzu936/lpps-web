/* LPPS v4 · detalles de /tu-web-gratis/ y /agendar/:
   - «Qué pasa después»: un hilo cian baja por los tres pasos con el scroll y enciende cada rombo al pasar.
   - La esfera de 20 minutos: el arco se dibuja y la aguja recorre su tercio al llegar; después, quieta. */
(() => {
  const d = document, L = window.LPPS || {};
  const anim = typeof gsap !== 'undefined' && window.ScrollTrigger && !L.reducido;

  const lista = d.querySelector('[data-despues]');
  if (lista) {
    const hilo = lista.querySelector('.despues-hilo'), pasos = [...lista.querySelectorAll('.despues-paso')];
    if (!anim) pasos.forEach((p) => p.classList.add('encendido'));
    else {
      ScrollTrigger.create({
        trigger: lista, start: 'top 70%', end: 'bottom 60%',
        onUpdate: (st) => {
          gsap.to(hilo, { scaleY: st.progress, duration: 0.25, ease: 'none', overwrite: true });
          const lr = lista.getBoundingClientRect();
          pasos.forEach((p) => { const k = (p.offsetTop + 14) / lr.height; p.classList.toggle('encendido', st.progress >= k - 0.02); });
        },
      });
    }
  }

  const esf = d.querySelector('.esfera');
  if (esf) {
    const arco = esf.querySelector('.esf-arco'), aguja = esf.querySelector('.esf-aguja'), sector = esf.querySelector('.esf-sector'), cifra = esf.querySelector('.cifra');
    if (anim && window.DrawSVGPlugin) {
      gsap.set(arco, { drawSVG: '0%' }); gsap.set(sector, { opacity: 0 }); gsap.set(aguja, { rotation: 0, svgOrigin: '120 120' });
      const n = { v: 0 };
      cifra.textContent = '0';
      const tl = gsap.timeline({ delay: d.documentElement.classList.contains('entrando') ? 0.7 : 0.35 });
      tl.to(arco, { drawSVG: '100%', duration: 1.3, ease: 'power2.inOut' }, 0)
        .to(aguja, { rotation: 120, svgOrigin: '120 120', duration: 1.3, ease: 'power2.inOut' }, 0)
        .to(n, { v: 20, duration: 1.3, ease: 'power2.inOut', onUpdate: () => (cifra.textContent = Math.round(n.v)) }, 0)
        .to(sector, { opacity: 1, duration: 0.6, ease: 'power1.out' }, 1.0);
    } else {
      aguja.setAttribute('transform', 'rotate(120 120 120)');
    }
  }
})();
