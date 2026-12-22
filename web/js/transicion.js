/* LPPS · transición entre páginas, con el mismo cristal que las escenas 3D (WebGL directo, sin Three.js: va en todas las páginas).
   Al salir: desde donde has pulsado, cientos de esquirlas entran volando y encajan en un muro; en el centro se arma el lobo.
   El último fotograma se guarda y la página nueva arranca con él puesto, así que el cambio no se ve.
   Al llegar: el lobo se lanza hacia ti, se rompe en facetas y el muro estalla desde el centro con la página detrás.
   Sin WebGL 2 o con movimiento reducido, comun.js hace un fundido. */
(() => {
  const L = (window.LPPS = window.LPPS || {}), d = document, html = d.documentElement, raiz = L.raiz || html.dataset.raiz || '';
  const tr = d.querySelector('.transicion'), lz = tr && tr.querySelector('canvas'); if (!lz || html.classList.contains('reducido')) return;
  const RUTA = new URL('../modelos/lobo-facetas.z', d.currentScript.src).href;
  const LUZ = `float az1(float n){return fract(sin(n*127.1)*43758.5453);}
  vec3 estudio(vec3 r){ vec3 c=mix(vec3(.012,.035,.10),vec3(.07,.20,.44),smoothstep(-.7,.9,r.y)); float t1=smoothstep(.16,.02,abs(r.x*.8+r.y*.6-.62)),t2=smoothstep(.10,.01,abs(r.x*.85-r.y*.3+.70)),t3=smoothstep(.09,.01,abs(r.y+.62)); return c+vec3(.93,.97,1.)*t1*.95+vec3(.36,.77,.89)*t2*.8+vec3(.18,.45,.81)*t3*.8; }
  mat3 giro(vec3 e,float a){ e=normalize(e); float s=sin(a),c=cos(a),o=1.-c; return mat3(o*e.x*e.x+c,o*e.x*e.y+e.z*s,o*e.z*e.x-e.y*s,o*e.x*e.y-e.z*s,o*e.y*e.y+c,o*e.y*e.z+e.x*s,o*e.z*e.x+e.y*s,o*e.y*e.z-e.x*s,o*e.z*e.z+c); }
  float sv(float k){ k=clamp(k,0.,1.); return k*k*(3.-2.*k); } float sale(float k){ k=1.-clamp(k,0.,1.); return 1.-k*k*k; }`;
  const CAB = '#version 300 es\nprecision highp float;\n', PROY = `uniform float uAsp,uT,uK,uF; const float FOC=2.7475; vec4 proy(vec3 p){ float z=5.-p.z; return vec4(p.x*FOC/uAsp,p.y*FOC,(z*20.1-4.)/19.9,z); }`; // cámara a 5, campo de 40°
  const MURO_V = `${CAB}in vec3 aP; in vec2 aC; in vec4 aR; in vec3 aB; in float aL; ${PROY} uniform vec2 uO; uniform float uMax,uMaxO; out vec3 vV,vB; flat out float vL,vTo; out float vM,vR; ${LUZ}
  void main(){ float d0=distance(aC,uO)/uMaxO, d1=length(aC)/uMax; vec3 eje=vec3(aR.x-.5,aR.y-.5,(aR.z-.5)*.6)+1e-3;
    float k=clamp((uK*1.62-d0*.95-aR.w*.16)/.5,0.,1.), v=1.-sale(k); vec2 fu=normalize(aC-uO+(aR.xy-.5)*.8+1e-3);
    vec3 p=vec3(aC,0.)+vec3(fu*v*(1.1+aR.x*1.8),v*(1.4+aR.y*2.6)); mat3 R=giro(eje,v*(3.+aR.z*4.)); float e=smoothstep(0.,.22,k);
    float g=clamp((uF*1.75-d1*.78-aR.w*.20)/.75,0.,1.), h=g*g; vec2 f2=normalize(aC+(aR.xy-.5)*.5+1e-3); p+=vec3(f2*h*(1.6+aR.x*2.4),g*(.5-.2*aR.y)*.6+h*(2.2+aR.y*3.4)); R=giro(eje,g*(2.4+aR.z*4.5))*R; e*=1.-smoothstep(.62,1.,g);
    p.z+=sin(aC.x*2.2+aC.y*1.6+uT*1.7)*.02*step(.999,k); vM=clamp(sin(3.14159*k)+pow(k,8.)*(1.-smoothstep(.86,1.,uK))*.5+sin(3.14159*min(g*1.4,1.)),0.,1.);
    vec3 q=p+R*(aP*e); vV=vec3(-q.xy,5.-q.z); vB=aB; vL=aL; vTo=aR.z; vR=length(aC); gl_Position=proy(q); }`;
  const MURO_F = `${CAB}in vec3 vV,vB; flat in float vL,vTo; in float vM,vR; uniform float uT; out vec4 o; ${LUZ}
  void main(){ vec3 v=normalize(vV), n=normalize(cross(dFdx(vV),dFdy(vV))); if(dot(n,v)<0.) n=-n; n=normalize(n+vec3(vTo-.5,az1(vTo*71.)-.5,0.)*.5); float la=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.), fr=pow(1.-clamp(dot(n,v),0.,1.),2.6); vec3 re=estudio(reflect(-v,n)), K=vec3(.357,.769,.886);
    vec3 b=vTo<.62?vec3(.03,.085,.19):(vTo<.88?vec3(.07,.19,.38):vec3(.12,.32,.60)); vec3 viva=vTo<.55?vec3(.125,.314,.557):(vTo<.85?vec3(.184,.455,.812):K); float hu=exp(-vR*vR*.55);
    vec3 c=mix(b,viva,vM*.75)*(.5+.8*la)+re*(.20+.5*fr+.4*vM)+vec3(.05,.16,.36)*hu; float m=min(vB.x,min(vB.y,vB.z)), l=1.-smoothstep(0.,1.5*fwidth(m)+1e-4,m); c+=K*l*(.20+.75*vM); if(vL<.5) c=mix(viva,K,.35)*(.5+.7*la)+re*.4;
    o=vec4(c,1.); }`;
  const LOBO_V = `${CAB}in vec3 aP,aC; in vec4 aD; ${PROY} uniform vec4 uL; uniform float uY,uA,uQ; out vec3 vV,vB; flat out vec3 vF; flat out float vCo,vTo; out float vM; ${LUZ}
  void main(){ float r=aD.y, r2=az1(r*37.+1.), r3=az1(r*91.+2.), r4=az1(r*53.+5.); vec3 eje=vec3(r2-.5,r3-.5,r4-.5)+1e-3;
    float k=1.-sale((uA*1.55-r*.55)); vec3 p=aC+normalize(vec3(aC.xy+vec2(r2-.5,r3-.5)*1.6,(r4-.2)*1.6))*k*(2.+r3*3.); mat3 R=giro(eje,k*(3.+r2*4.)); float e=smoothstep(0.,.25,1.-k);
    float q=clamp((uQ*1.5-r*.5),0.,1.), h=q*q; p+=vec3(normalize(aC.xy+vec2(r2-.5,r3-.5)*.7+1e-3)*h*(1.+r3*2.4),h*(r4*2.6)); R=giro(eje,q*(2.+r2*5.))*R; e*=1.-smoothstep(.7,1.,q);
    mat3 G=giro(vec3(0.,1.,0.),uY); vec3 w=uL.xyz+G*(p+R*(aP*e))*uL.w; vV=vec3(-w.xy,5.-w.z); float i=aD.w; vB=vec3(i<.5?1.:0.,(i>.5&&i<1.5)?1.:0.,i>1.5?1.:0.); float b=aD.z+.5; vF=vec3(mod(b,2.)>=1.?1.:0.,mod(floor(b/2.),2.)>=1.?1.:0.,b>=4.?1.:0.); vCo=aD.x; vTo=r2; vM=clamp(k*.9+sin(3.14159*q)+pow(uA,6.)*(1.-uA)*4.,0.,1.); gl_Position=proy(w); }`;
  const LOBO_F = `${CAB}in vec3 vV,vB; flat in vec3 vF; flat in float vCo,vTo; in float vM; out vec4 o; ${LUZ}
  void main(){ vec3 v=normalize(vV), n=normalize(cross(dFdx(vV),dFdy(vV))); if(dot(n,v)<0.) n=-n; n=normalize(n+vec3(vTo-.5,az1(vTo*71.)-.5,0.)*.34); float la=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.), fr=pow(1.-clamp(dot(n,v),0.,1.),2.6);
    vec3 A=vCo<.5?vec3(.09,.25,.49):(vCo<1.5?vec3(.72,.82,.95):vec3(.18,.56,.76)), B=vCo<.5?vec3(.23,.53,.90):(vCo<1.5?vec3(.90,.95,1.):vec3(.58,.90,.98)); vec3 c=mix(A,B,clamp(vTo*.5+la*.62-.1,0.,1.))*(.44+.74*la)+estudio(reflect(-v,n))*(.26+.85*fr)*(vCo>.5&&vCo<1.5?.3:1.);
    vec3 g=max(fwidth(vB),vec3(1e-4)), l=(1.-smoothstep(vec3(0.),g*1.5,vB))*vF; vec3 K=vec3(.357,.769,.886); c+=mix(K,vec3(.93,.97,1.),.45)*max(l.x,max(l.y,l.z))*(.34+.7*vM)+K*vM*.2; o=vec4(c,1.); }`;

  let gl, pM, pL, vM, vL, nM = 0, nL = 0, asp = 1, max = 1, listo = false, raf = 0, falla = false;
  const est = { k: 0, f: 0, a: 0, q: 0, z: 0, y: 0.32, o: [0, 0], t0: performance.now() / 1000 };
  function prog(v, f) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + [...gl.getAttachedShaders(p)].map((h) => gl.getShaderInfoLog(h)).join()); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  const atr = (p, n, t, tipo, paso, o) => { const l = gl.getAttribLocation(p, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, tipo, false, paso, o); };
  // muro: rejilla de triángulos irregulares con canto; cubre la pantalla con margen
  function muro() {
    let s = 7; const az = () => ((s = (s * 16807) % 2147483647) / 2147483647); const hh = 1.82 * 1.2, ww = 1.82 * asp * 1.2, c = Math.max(0.3, Math.min(0.46, ww / 6)), nx = Math.ceil((ww * 2) / c), ny = Math.ceil((hh * 2) / c), P = [], D = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([-ww + (i / nx) * ww * 2 + (az() - 0.5) * c * 0.75 * (i && i < nx), -hh + (j / ny) * hh * 2 + (az() - 0.5) * c * 0.75 * (j && j < ny)]);
    const tri = (a, b, q) => { const x = (a[0] + b[0] + q[0]) / 3, y = (a[1] + b[1] + q[1]) / 3, r = [az(), az(), az(), az()], g = 0.05 + az() * 0.05, V = [a, b, q].map((v) => [(v[0] - x) * 1.012, (v[1] - y) * 1.012]); const pon = (v, z, ba, l) => D.push(v[0], v[1], z, x, y, ...r, ...ba, l); V.forEach((v, i) => pon(v, 0, [+(i === 0), +(i === 1), +(i === 2)], 1)); for (let i = 0; i < 3; i++) { const m = V[i], n = V[(i + 1) % 3]; [[m, 0], [n, 0], [n, -g], [m, 0], [n, -g], [m, -g]].forEach(([v, z]) => pon(v, z, [1, 1, 1], 0)); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], q = P[(j + 1) * (nx + 1) + i], e = P[(j + 1) * (nx + 1) + i + 1]; if (az() > 0.5) { tri(a, b, e); tri(a, e, q); } else { tri(a, b, q); tri(b, e, q); } }
    nM = D.length / 13; max = Math.hypot(ww, hh); vM = vM || gl.createVertexArray(); gl.bindVertexArray(vM); gl.bindBuffer(gl.ARRAY_BUFFER, muro.b = muro.b || gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW); const F = gl.FLOAT; atr(pM.p, 'aP', 3, F, 52, 0); atr(pM.p, 'aC', 2, F, 52, 12); atr(pM.p, 'aR', 4, F, 52, 20); atr(pM.p, 'aB', 3, F, 52, 36); atr(pM.p, 'aL', 1, F, 52, 48);
  }
  async function lobo() {
    const r = await fetch(RUTA); if (!r.ok) return; let b = await r.arrayBuffer(); const c = new Uint8Array(b, 0, 2); if (c[0] === 0x1f && c[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = b.byteLength / 16, i16 = new Int16Array(b), u8 = new Uint8Array(b), F = new Float32Array(n * 10), k = 1.6 / 20000; for (let i = 0; i < n; i++) { const o = i * 10; for (let j = 0; j < 6; j++) F[o + j] = i16[i * 8 + j] * k; F[o + 6] = u8[i * 16 + 12]; F[o + 7] = u8[i * 16 + 13] / 255; F[o + 8] = u8[i * 16 + 14]; F[o + 9] = u8[i * 16 + 15]; }
    vL = gl.createVertexArray(); gl.bindVertexArray(vL); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW); atr(pL.p, 'aP', 3, gl.FLOAT, 40, 0); atr(pL.p, 'aC', 3, gl.FLOAT, 40, 12); atr(pL.p, 'aD', 4, gl.FLOAT, 40, 24); nL = n;
  }
  function tam() { const dpr = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight, W = Math.round(w * dpr), H = Math.round(h * dpr); if (lz.width === W && lz.height === H && nM) return; lz.width = W; lz.height = H; asp = w / h; muro(); }
  let pl; const prepara = () => (pl = pl || (async () => {
    gl = lz.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('sin webgl2');
    pM = prog(MURO_V, MURO_F); pL = prog(LOBO_V, LOBO_F); gl.enable(gl.DEPTH_TEST); tam(); est.k = est.a = 0; pinta(true); listo = true; await lobo().catch(() => {});
  })().catch((e) => { falla = true; console.warn('transición', e); }));
  function pinta(vacio) {
    const t = performance.now() / 1000 - est.t0; gl.viewport(0, 0, lz.width, lz.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const com = (p) => { gl.useProgram(p.p); gl.uniform1f(p.u.uAsp, asp); gl.uniform1f(p.u.uT, t); };
    com(pM); gl.uniform1f(pM.u.uK, est.k); gl.uniform1f(pM.u.uF, est.f); gl.uniform2f(pM.u.uO, est.o[0], est.o[1]); gl.uniform1f(pM.u.uMax, max); gl.uniform1f(pM.u.uMaxO, Math.hypot(Math.abs(est.o[0]) + 2.2 * asp, Math.abs(est.o[1]) + 2.2)); gl.bindVertexArray(vM); gl.drawArrays(gl.TRIANGLES, 0, vacio ? 3 : nM);
    if (nL && est.a > 0 && est.q < 1) { com(pL); const e = Math.min(0.78, asp * 1.05); gl.uniform4f(pL.u.uL, 0, 0.02, 0.75 + est.z, e); gl.uniform1f(pL.u.uY, est.y); gl.uniform1f(pL.u.uA, est.a); gl.uniform1f(pL.u.uQ, est.q); gl.bindVertexArray(vL); gl.drawArrays(gl.TRIANGLES, 0, nL); }
  }
  const gira = () => { cancelAnimationFrame(raf); const b = () => { pinta(); raf = requestAnimationFrame(b); }; b(); }, para = () => cancelAnimationFrame(raf);
  function guarda() { try { pinta(); const c = d.createElement('canvas'), e = Math.min(1, 1600 / lz.width); c.width = lz.width * e; c.height = lz.height * e; const x = c.getContext('2d'); x.fillStyle = '#040B1A'; x.fillRect(0, 0, c.width, c.height); x.drawImage(lz, 0, 0, c.width, c.height); sessionStorage.setItem('salto-foto', c.toDataURL('image/jpeg', 0.86)); sessionStorage.setItem('salto-t', String(performance.now() / 1000 - est.t0)); } catch (_) {} }

  L.transicion = {
    lista: () => listo && !falla, est, prepara, pinta: () => pinta(),
    cerrar(x, y, ir) {
      tam(); est.o = [(x / innerWidth * 2 - 1) * 1.82 * asp, (1 - y / innerHeight * 2) * 1.82]; Object.assign(est, { k: 0, f: 0, a: 0, q: 0, z: 0, y: 1.3 }); tr.style.visibility = 'visible'; lz.style.opacity = 1; gira();
      addEventListener('pagehide', guarda, { once: true });
      return gsap.timeline({ onComplete: () => { guarda(); ir(); } }).to(est, { k: 1, duration: 0.85, ease: 'power1.inOut' }, 0).to(est, { a: 1, duration: 0.72, ease: 'power1.inOut' }, 0.24).to(est, { y: 0.32, duration: 0.8, ease: 'power3.out' }, 0.24);
    },
    async abrir(alAcabar) {
      const limite = new Promise((s) => setTimeout(s, 1500)); await Promise.race([prepara(), limite]);
      const fin = () => { para(); tr.style.visibility = 'hidden'; tr.style.backgroundImage = 'none'; html.classList.remove('entrando'); alAcabar && alAcabar(); };
      if (falla || !listo) { gsap.to(tr, { autoAlpha: 0, duration: 0.4, onComplete: () => { fin(); tr.style.opacity = ''; } }); return; }
      try { est.t0 = performance.now() / 1000 - (+sessionStorage.getItem('salto-t') || 0); } catch (_) {}
      Object.assign(est, { k: 1, f: 0, a: nL ? 1 : 0, q: 0, z: 0, y: 0.32 }); tam(); pinta(); tr.style.backgroundImage = 'none'; tr.style.backgroundColor = 'transparent'; lz.style.opacity = 1; gira();
      gsap.timeline({ onComplete: fin }).to(est, { y: -0.42, duration: 0.42, ease: 'power2.inOut' }, 0).to(est, { z: 2.5, duration: 0.8, ease: 'power3.in' }, 0).to(est, { q: 1, duration: 0.72, ease: 'power1.in' }, 0.34).to(est, { f: 1, duration: 1.02, ease: 'power1.inOut' }, 0.3);
    },
    oculta() { para(); tr.style.visibility = 'hidden'; },
  };
  // se prepara en un rato libre, para que el primer clic ya la encuentre lista
  if (!html.classList.contains('entrando')) addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || ((f) => f()))(prepara, { timeout: 2500 }), 1200));
  d.addEventListener('pointerover', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || a.pathname === location.pathname || a._pre) return; a._pre = 1; prepara(); const l = d.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; d.head.append(l); }, { passive: true });
})();
