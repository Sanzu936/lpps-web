/* LPPS · home: el hero y los cuatro pasos en una sola escena 3D en vivo, con el mismo cristal de /como-funciona/ y /nosotros/.
   El lobo (354 facetas reales, talladas en Blender) se deshace al bajar; de sus esquirlas nace tu web vieja; el aro la cruza y la deja nueva,
   vuelve para las dos rondas y se tumba para ser su base; el lobo asoma detrás en «48 h» y todo se va antes de la sección siguiente.
   q = pantallas bajadas desde el principio de la sección. */
import { THREE, C, webgl, raiz, crearRenderer, textura, cristal, geoBloque, geoForma, poli, malla, halo, haz, geoEsquirlas, objDominio, bucle, clamp, mezcla, tramo, sale, rebote, azar, GLSL_LUZ } from './cf-cristal.js';

const d = document, html = d.documentElement, L = window.LPPS || {}, reducido = !!L.reducido;
const sec = d.querySelector('[data-viaje-inicio]'), $ = (s) => sec.querySelector(s), $$ = (s) => [...sec.querySelectorAll(s)];
const h1 = $('.hero-h1'), txt = $('.hero-txt');

// ---------- H1: sube por palabras desde detrás de una línea ----------
const partir = (n) => [...n.childNodes].forEach((h) => { if (h.nodeType === 3) { const f = d.createDocumentFragment(); h.textContent.split(/(\s+)/).forEach((p) => { if (!p.trim()) { f.append(p); return; } const o = d.createElement('span'), i = d.createElement('span'); o.className = 'h1-corte'; i.className = 'h1-pal'; i.textContent = p; o.append(i); f.append(o); }); h.replaceWith(f); } else partir(h); });
if (!reducido && window.gsap) {
  h1.setAttribute('aria-label', h1.textContent.trim()); partir(h1); [...h1.children].forEach((e) => e.setAttribute('aria-hidden', 'true'));
  const pal = h1.querySelectorAll('.h1-pal'); gsap.set(pal, { yPercent: 112 });
  Promise.all([L.cargaLista || 0, d.fonts ? d.fonts.ready : 0]).then(() => gsap.timeline({ delay: html.classList.contains('entrando') ? 0.35 : 0.05 })
    .to(pal, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: 0.07 }, 0)
    .from('.hero-lead, .hero-txt .botones, .hero-txt .tel-linea', { autoAlpha: 0, y: 18, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.4));
}
if (!reducido && webgl() && window.ScrollTrigger) iniciar().catch((e) => { console.warn('escena del inicio', e); sec.classList.add('sin3d'); ScrollTrigger.refresh(); });
else sec.classList.add('sin3d');

async function cargaLobo() {
  const r = await fetch(`${raiz}modelos/lobo-facetas.z`); if (!r.ok) throw new Error('lobo'); let b = await r.arrayBuffer();
  const cab = new Uint8Array(b, 0, 2); if (cab[0] === 0x1f && cab[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = b.byteLength / 16, i16 = new Int16Array(b), u8 = new Uint8Array(b), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), D = new Float32Array(n * 4), k = 1.6 / 20000;
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = i16[i * 8 + j] * k; Q[i * 3 + j] = i16[i * 8 + 3 + j] * k; } D[i * 4] = u8[i * 16 + 12]; D[i * 4 + 1] = u8[i * 16 + 13] / 255; D[i * 4 + 2] = u8[i * 16 + 14]; D[i * 4 + 3] = u8[i * 16 + 15]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(Q, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 4)); return g;
}
const GIRO = /* glsl */`
mat3 giro(vec3 e,float a){ e=normalize(e); float s=sin(a),c=cos(a),o=1.-c; return mat3(o*e.x*e.x+c,o*e.x*e.y+e.z*s,o*e.z*e.x-e.y*s,o*e.x*e.y-e.z*s,o*e.y*e.y+c,o*e.y*e.z+e.x*s,o*e.z*e.x+e.y*s,o*e.y*e.z-e.x*s,o*e.z*e.z+c); }
float suave(float k){ k=clamp(k,0.,1.); return k*k*(3.-2.*k); }`;

async function iniciar() {
  const escena = $('.viaje-escena'), lienzo = $('.viaje-lienzo'), mqV = matchMedia('(max-aspect-ratio: 1/1)');
  const renderer = crearRenderer(lienzo, mqV.matches ? 1.5 : 1.75);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60); cam.position.z = 8; const MEDIO = 8 * Math.tan(THREE.MathUtils.degToRad(16));
  const tablas = [textura('halo-vieja-1600.webp'), textura('cf-halo-0.webp'), textura('cf-halo-1.webp'), textura('cf-halo-7.webp')];
  const geoL = await cargaLobo();

  // ================= el lobo =================
  const uL = { uT: { value: 0 }, uArma: { value: 0 }, uRompe: { value: 0 }, uFuga: { value: 0 }, uDest: { value: new THREE.Vector3() }, uRaton: { value: new THREE.Vector3(9, 9, 0) }, uChoque: { value: new THREE.Vector4(0, 0, 9, 0) }, uBarre: { value: -3 } };
  const lob = new THREE.Mesh(geoL, new THREE.ShaderMaterial({ uniforms: uL, side: THREE.DoubleSide, vertexShader: /* glsl */`
    attribute vec3 aC; attribute vec4 aD; uniform float uT,uArma,uRompe,uFuga; uniform vec3 uDest,uRaton; uniform vec4 uChoque;
    varying vec3 vV,vBar,vP; flat varying vec3 vF; flat varying float vCol,vTono; varying float vVivo;
    ${GLSL_LUZ} ${GIRO}
    void main(){
      float r=aD.y, r2=az1(r*37.+1.), r3=az1(r*91.+2.), r4=az1(r*53.+5.); vec3 loc=position, c=aC; vec3 eje=vec3(r2-.5,r3-.5,r4-.5)+1e-3;
      // llega desde todas partes y encaja
      float k=1.-suave(uArma*1.7-r*.7); vec3 de=normalize(vec3(c.xy*vec2(1.,.8)+vec2(r2-.5,r3-.5)*1.4,(r4-.3)*1.2))*(1.8+r3*3.2);
      vec3 p=c+de*k*k; mat3 R=giro(eje,k*(3.+r2*5.)); float e=1.-.4*k;
      // respira, y las facetas se apartan del ratón
      p+=normalize(c+vec3(0.,0.,.4))*sin(uT*.9+r*6.28)*.010;
      vec2 dm=c.xy-uRaton.xy; float w=uRaton.z*exp(-dot(dm,dm)*7.5); p+=vec3(dm*.6,.40+r2*.30)*w; R=giro(vec3(-dm.y,dm.x,.2)+1e-3,w*(.7+r3*.7))*R;
      float on=exp(-pow((distance(c.xy,uChoque.xy)-uChoque.z)*3.6,2.))*uChoque.w; p.z+=on*.45; R=giro(eje,on*1.2)*R;
      // se deshace y viaja hasta donde nace la web
      float q=suave(uRompe*1.75-r*.45-(1.-clamp(c.y*.4+.5,0.,1.))*.3); vec3 ds=uDest+vec3((r2-.5)*2.6,(r3-.5)*1.7,(r4-.5)*.5);
      p=mix(p,ds,q*q)+vec3(sin(q*3.14)*(r2-.35)*1.9,sin(q*3.14)*(r3-.25)*1.7,sin(q*3.14)*(.3+r4*1.7)); R=giro(eje,q*9.*(r3-.3))*R; e*=1.-suave((q-.62)/.38);
      // despedida: polvo de facetas que se lleva la luz
      float f=suave(uFuga*1.9-r*.35-clamp(.5-c.x*.35,0.,1.)*.55); p+=vec3(2.6*f*f+sin(c.y*5.+uT)*.3*f,f*(.5+r2*1.9),f*r3*1.8); R=giro(eje,f*7.)*R; e*=1.-suave((f-.25)/.75);
      vec4 mv=modelViewMatrix*vec4(p+R*(loc*e),1.); vV=-mv.xyz; vP=c+loc; float i=aD.w; vBar=vec3(i<.5?1.:0.,(i>.5&&i<1.5)?1.:0.,i>1.5?1.:0.);
      float b=aD.z+.5; vF=vec3(mod(b,2.)>=1.?1.:0.,mod(floor(b/2.),2.)>=1.?1.:0.,b>=4.?1.:0.); vCol=aD.x; vTono=r2; vVivo=clamp(w*1.5+on+k*.7+sin(q*3.14)*.8+f,0.,1.); gl_Position=projectionMatrix*mv;
    }`, fragmentShader: /* glsl */`
    uniform float uBarre; varying vec3 vV,vBar,vP; flat varying vec3 vF; flat varying float vCol,vTono; varying float vVivo; ${GLSL_LUZ}
    void main(){
      vec3 v=normalize(vV), n=normalize(cross(dFdx(vV),dFdy(vV))); if(dot(n,v)<0.) n=-n;
      n=normalize(n+vec3(vTono-.5,az1(vTono*71.)-.5,0.)*.34);
      float lamb=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.), fr=pow(1.-clamp(dot(n,v),0.,1.),2.6);
      vec3 A=vCol<.5?vec3(.09,.25,.49):(vCol<1.5?vec3(.72,.82,.95):vec3(.18,.56,.76)), B=vCol<.5?vec3(.23,.53,.90):(vCol<1.5?vec3(.90,.95,1.):vec3(.58,.90,.98));
      vec3 re=estudio(reflect(-v,n)); vec3 col=mix(A,B,clamp(vTono*.5+lamb*.62-.1,0.,1.))*(.44+.74*lamb)+re*(.26+.85*fr)*(vCol>.5&&vCol<1.5?.30:1.);
      vec3 g=max(fwidth(vBar),vec3(1e-4)); vec3 l=(1.-smoothstep(vec3(0.),g*1.5,vBar))*vF; float ln=max(l.x,max(l.y,l.z));
      vec3 K=vec3(.357,.769,.886); col+=mix(K,vec3(.93,.97,1.),.45)*ln*(.34+.7*vVivo); if(vCol>1.5) col+=K*.16;
      col+=K*vVivo*.20; float s=exp(-pow((vP.x+vP.y*.35-uBarre)*3.4,2.)); col+=(K*.35+re*.7)*s*.5;
      gl_FragColor=vec4(col,1.);
    }` })); lob.frustumCulled = false;
  const lobo = new THREE.Group(); lobo.add(lob); const luzL = halo(C.vivo, 6, 0); luzL.position.z = -1; scene.add(luzL, lobo);

  // dos hilos de luz que rodean al lobo
  const espira = (f, r, a) => new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const k = i / 25, t = f + k * Math.PI * 2.35; return new THREE.Vector3(Math.cos(t) * r, -Math.sin(t) * a + (k - 0.5) * 0.35 - 0.12, Math.sin(t) * r); }));
  const hilos = [haz(espira(2.5, 1.2, 0.62), 0.013, C.cian), haz(espira(5.6, 1.1, 0.8), 0.011, C.blanco)]; hilos.forEach((h) => lobo.add(h));

  // ================= la web en esquirlas =================
  const uW = { uT: uL.uT, uNace: { value: 0 }, uAro: { value: 3 }, uR1: { value: 3 }, uR2: { value: -3 }, uFuga: { value: 0 }, uRaton: { value: new THREE.Vector3(9, 9, 0) }, uChoque: { value: new THREE.Vector4(0, 0, 9, 0) }, t0: { value: null }, t1: { value: null }, t2: { value: null }, t3: { value: null }, uLlega: { value: 0 } };
  const web = new THREE.Mesh(geoEsquirlas({ semilla: 11, anillos: 9 }), new THREE.ShaderMaterial({ uniforms: uW, side: THREE.DoubleSide, vertexShader: /* glsl */`
    attribute vec2 aC; attribute vec4 aR; attribute vec3 aBar; attribute float aCara; uniform float uT,uNace,uAro,uR1,uR2,uFuga; uniform vec3 uRaton; uniform vec4 uChoque;
    varying vec2 vP; varying vec3 vN,vV,vBar; flat varying float vCara,vTono,vF0,vF1,vF2; varying float vMov,vVieja,vCorte; ${GIRO}
    void main(){
      vec3 loc=position, cen=vec3(aC,0.); vBar=aBar; vCara=aCara; vTono=aR.z; vP=aC+position.xy; vec3 eje=vec3(aR.y-.5,aR.z-.5,.3*(aR.w-.5))+1e-3; mat3 R=mat3(1.); float e=1.;
      float k=1.-suave(uNace*1.8-aR.w*.8); cen+=vec3((aR.y-.35)*2.6,(aR.z-.3)*2.,aR.x*2.6)*k; R=giro(eje,k*6.); e*=1.-k;
      // el aro pasa: cada esquirla se da la vuelta y cae nueva
      float f0=clamp((aC.x-uAro)/.62-aR.w*.12,0.,1.), f1=clamp((aC.y-uR1)/.5-aR.w*.12,0.,1.), f2=clamp((uR2-aC.x)/.6-aR.w*.12,0.,1.);
      float s0=sin(3.1416*suave(f0)), s1=sin(3.1416*suave(f1)), s2=sin(3.1416*suave(f2));
      cen.z+=s0*(.22+aR.z*.75)+(s1+s2)*(.12+aR.z*.4); cen.xy+=(aR.yz-.5)*vec2(.55,.7)*s0;
      R=giro(vec3(aR.y-.5,1.,0.),suave(f0)*6.28318)*giro(vec3(1.,aR.y-.5,0.),suave(f1)*6.28318)*giro(vec3(aR.z-.5,1.,0.),suave(f2)*6.28318)*R;
      float vie=1.-step(.5,f0); cen.z+=vie*(aR.y-.5)*.085; R=giro(eje,vie*.10*sin(uT*.8+aR.x*30.))*R; e*=mix(1.,.965,vie);
      vec2 dm=aC-uRaton.xy; float w=uRaton.z*exp(-dot(dm,dm)*5.); cen.z+=w*.34; R=giro(vec3(-dm.y,dm.x,0.)+1e-3,w*.6)*R;
      float on=exp(-pow((distance(aC,uChoque.xy)-uChoque.z)*3.6,2.))*uChoque.w; cen.z+=on*.32; R=giro(eje,on*.8)*R;
      float f=suave(uFuga*1.9-aR.w*.35-clamp(.5-aC.x*.3,0.,1.)*.55); cen+=vec3(2.4*f*f+sin(aC.y*4.+uT)*.3*f,f*(.35+aR.y*2.),f*aR.z*2.); R=giro(eje,f*7.)*R; e*=1.-suave((f-.25)/.75);
      vN=normalize(normalMatrix*(R*normal)); vF0=f0; vF1=f1; vF2=f2; vVieja=vie; vMov=clamp(s0+s1+s2+k+f+w*1.3+on,0.,1.); vCorte=max(exp(-pow((aC.x-uAro)*3.2,2.)),max(exp(-pow((aC.y-uR1)*3.2,2.)),exp(-pow((aC.x-uR2)*3.2,2.))));
      vec4 mv=modelViewMatrix*vec4(cen+R*(loc*e),1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv;
    }`, fragmentShader: /* glsl */`
    uniform sampler2D t0,t1,t2,t3; uniform float uLlega; varying vec2 vP; varying vec3 vN,vV,vBar; flat varying float vCara,vTono,vF0,vF1,vF2; varying float vMov,vVieja,vCorte; ${GLSL_LUZ}
    void main(){
      vec3 v=normalize(vV), n=normalize(vN); if(dot(n,v)<0.) n=-n; float lamb=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.), fr=pow(1.-clamp(dot(n,v),0.,1.),2.6); vec3 re=estudio(reflect(-v,n)), K=vec3(.357,.769,.886);
      vec3 base=vTono<.6?vec3(.125,.314,.557):(vTono<.86?vec3(.184,.455,.812):K); vec3 cr=base*(.45+.8*lamb)+re*(.28+.9*fr); vec2 uv=vP/vec2(3.2,2.)+.5;
      vec3 vi=texture2D(t0,uv).rgb; vi=mix(vec3(dot(vi,vec3(.3,.59,.11))),vi,.22)*vec3(.62,.70,.86)*.78;
      vec3 nu=vF2>.5?texture2D(t3,uv).rgb:(vF1>.5?texture2D(t2,uv).rgb:texture2D(t1,uv).rgb); vec3 tx=mix(nu,vi,vVieja);
      float mb=min(vBar.x,min(vBar.y,vBar.z)), ln=1.-smoothstep(0.,1.7*fwidth(mb)+1e-4,mb); vec3 col;
      if(vCara>.5){ col=tx+re*(.03+.8*vMov)*(.4+fr*2.); col=mix(col,cr,vMov*.45); col+=K*ln*(vMov*.6+vCorte*.55)+vec3(.45,.56,.75)*ln*vVieja*.42; col+=K*vCorte*.22+vec3(.3,.6,.9)*uLlega*.5; }
      else if(vCara>-.5){ float bo=min(step(1.596,abs(vP.x))+step(.996,abs(vP.y)),1.); col=mix(tx,mix(K*(.55+.6*lamb)+re*.5,vec3(.30,.38,.52)*(.5+.6*lamb),vVieja),max(bo,smoothstep(0.,.06,vMov+vVieja*.5))); }
      else col=cr;
      gl_FragColor=vec4(col,1.);
    }` })); web.frustumCulled = false;
  const mundo = new THREE.Group(), pieza = new THREE.Group(); scene.add(mundo); mundo.add(pieza); pieza.add(web); const luzW = halo(C.vivo, 6, 0); luzW.scale.set(7.4, 5.4, 1); luzW.position.z = -1.1; mundo.add(luzW);
  Promise.all(tablas).then((t) => t.forEach((x, i) => { uW[`t${i}`].value = x; renderer.initTexture(x); }));

  // ================= el aro =================
  const aro = new THREE.Group(); mundo.add(aro); const cAro = cristal(0x143a74, 0x46a0dc, { celda: 0.34, talla: 0.55, filo: 0.9 });
  const oct = (r) => poli(8, r, Math.PI / 8); aro.add(malla(geoForma(oct(1.78), 0.42, 0.06, [oct(1.5)]), cAro));
  const filoA = malla(geoForma(oct(1.515), 0.12, 0.01, [oct(1.47)]), new THREE.MeshBasicMaterial({ color: C.blanco, transparent: true })); aro.add(filoA);
  const uM = { uT: uL.uT, uK: { value: 0 } }; const memb = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(oct(1.48).map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.ShaderMaterial({ uniforms: uM, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT,uK;varying vec2 p;void main(){float r=length(p);float o=.5+.5*sin(r*15.-uT*5.+sin(p.x*4.+uT)*1.5);float a=(.10+.30*pow(o,4.)+.55*smoothstep(1.,1.48,r))*uK;gl_FragColor=vec4(vec3(.30,.70,.95)*a,a);}' })); aro.add(memb);
  const luzA = halo(C.cian, 5, 0); aro.add(luzA);
  // dentro del aro tumbado sube la base; delante, tu dominio
  const base = malla(geoForma(oct(1.44), 0.34, 0.06), cristal(0x123a78, 0x3a86e4, { celda: 0.4, talla: 0.4, filo: 0.8 })); base.rotation.x = -Math.PI / 2; const ran = malla(geoBloque(2.66, 0.03, 0.15, 0.01, 0.005), new THREE.MeshBasicMaterial({ color: C.cian, transparent: true })); const pie = new THREE.Group(); pie.add(base, ran); ran.position.y = 0.18; mundo.add(pie);
  const placa = objDominio(); mundo.add(placa);
  const haces = [1, -1].map((s) => { const h = haz(new THREE.CatmullRomCurve3([[0, -1.1, 0.4], [s * 1.6, -1.25, 0.9], [s * 2.6, -0.5, -0.2], [s * 2.1, 0.9, -1.2], [s * 0.9, 2.0, -1.3], [0, 2.3, -1.2]].map((p) => new THREE.Vector3(...p))), 0.018, s > 0 ? C.cian : C.blanco); mundo.add(h); return h; });

  // polvo del ambiente
  const N = mqV.matches ? 40 : 90, r0 = azar(3), polvo = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.036), new THREE.MeshBasicMaterial({ color: 0x3a7bd0, transparent: true, opacity: 0.55 }), N), PP = Array.from({ length: N }, () => [(r0() - 0.5) * 11, r0() * 7, -4 + r0() * 6, 0.4 + r0() * 1.3, r0() * 6]), o3 = new THREE.Object3D(); polvo.frustumCulled = false; scene.add(polvo);

  // ================= medidas =================
  let W = 1, H = 1, hw = 1, v = false, s = 1, cx = 0, cy = 0, lx = 0, ly = 0, ls = 1;
  function tam() {
    W = escena.clientWidth; H = escena.clientHeight; v = mqV.matches; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); hw = MEDIO * cam.aspect;
    if (v) { s = Math.min(0.74, (hw * 2 * 0.8) / 3.2); cx = 0; cy = MEDIO * (hw > 1.3 ? 0.40 : 0.36); ls = Math.min(0.88, hw * 0.8); lx = 0; ly = MEDIO * (hw > 1.3 ? 0.40 : 0.48); }
    else { s = Math.min(1.06, (hw * 2 * 0.47) / 3.2); cx = hw * 0.36; cy = 0.42; ls = Math.min(1.5, hw * 0.44); lx = hw * 0.43; ly = -0.02; }
  }
  tam(); new ResizeObserver(tam).observe(escena);
  const pista = (q, P) => { if (q <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (q <= P[i][0]) return mezcla(P[i - 1][1], P[i][1], tramo(P[i - 1][0], P[i][0], q)); return P[P.length - 1][1]; };
  const recta = (q, a, b, x, y) => mezcla(x, y, clamp((q - a) / (b - a)));

  // ================= lecturas en HTML =================
  const pasos = $$('.talla-paso'), marcas = $$('.carril li'), carril = $('.carril-luz'), est = $('[data-estado]'), capa = $('.talla-capa'), rondas = $$('.ronda'), horas = $('[data-horas]'), eng = $('[data-engastar]');
  $$('[data-palabras]').forEach((t) => { t.innerHTML = t.textContent.trim().split(/\s+/).map((p, i) => `<span class="tp"><span style="--i:${i}">${p}</span></span>`).join(' '); });
  const CORTES = [1.0, 2.15, 3.95, 5.95, 7.1, 8.15], ESTADOS = [[0, 'TU WEB DE AHORA'], [3.1, 'TU WEB NUEVA'], [5.8, 'CON TUS CAMBIOS'], [6.8, 'LISTA'], [7.35, 'PUBLICADA · <span class="min">tu hosting · tu dominio</span>']]; let uEst = '';
  function lecturas(q) {
    let p = 0; CORTES.forEach((c, i) => { if (q >= c) p = i + 1; }); if (p > 5) p = 0; pasos.forEach((e) => e.classList.toggle('activo', +e.dataset.paso === p)); capa.classList.toggle('activa', p > 0);
    escena.style.setProperty('--avance', p ? clamp((q - CORTES[p - 1]) / (CORTES[p] - CORTES[p - 1])).toFixed(3) : 0);
    let n = 0; ESTADOS.forEach(([c], i) => { if (q >= c) n = i; }); if (ESTADOS[n][1] !== uEst) { uEst = ESTADOS[n][1]; est.innerHTML = uEst; }
    marcas.forEach((m, i) => { m.classList.toggle('hecha', i <= n); m.classList.toggle('actual', i === n); }); carril.style.setProperty('--p', (n / 4).toFixed(3));
    rondas[0].classList.toggle('hecha', q >= 4.45); rondas[1].classList.toggle('hecha', q >= 5.82); eng.classList.toggle('hecho', q >= 6.8); horas.textContent = Math.round(48 * clamp((q - 7.15) / 0.45));
    const h = clamp((q - 0.12) / 0.5); txt.style.transform = `translate3d(0, ${-h * 90}px, 0)`; txt.style.opacity = 1 - h; txt.style.visibility = h > 0.98 ? 'hidden' : '';
  }
  const aQ = (q) => { const y = sec.getBoundingClientRect().top + scrollY + q * innerHeight; L.irA ? L.irA(y) : scrollTo(0, y); }; eng.addEventListener('click', () => aQ(6.88));

  // ================= ratón =================
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(), pt = new THREE.Vector3(), nr = new THREE.Vector3(), po = new THREE.Vector3(); let mx = 0, my = 0, rx = 0, ry = 0, hayR = 0, dentro = false; const ch = { q: null, t: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mx = (e.clientX / innerWidth) * 2 - 1; my = -((e.clientY / innerHeight) * 2 - 1); dentro = true; }, { passive: true }); d.addEventListener('pointerleave', () => { dentro = false; });
  escena.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button')) return; mx = (e.clientX / innerWidth) * 2 - 1; my = -((e.clientY / innerHeight) * 2 - 1); const u = q < 0.6 ? [lob, uL] : [web, uW]; const p = toca(u[0]); ch.u = u[1]; ch.t = 0; ch.v = 1; u[1].uChoque.value.set(p.x, p.y, 0, 1); });
  const toca = (obj) => { obj.updateWorldMatrix(true, false); obj.getWorldPosition(po); nr.set(0, 0, 1).transformDirection(obj.matrixWorld); pl.setFromNormalAndCoplanarPoint(nr, po); ray.setFromCamera({ x: mx, y: my }, cam); return ray.ray.intersectPlane(pl, pt) ? obj.worldToLocal(pt) : pt.set(9, 9, 0); };

  // ================= bucle =================
  let q = 0, arr = 0, listo = false, pideIntro = false; (L.cargaLista || Promise.resolve()).then(() => { pideIntro = true; });
  const leerQ = () => (L.pruebaQ !== undefined ? L.pruebaQ : Math.max(0, -sec.getBoundingClientRect().top / innerHeight)); q = leerQ();
  function pinta(t, dt) {
    const qq = leerQ(); q += (qq - q) * Math.min(1, dt * 7.5); if (Math.abs(qq - q) > 3 || L.pruebaQ !== undefined) q = qq; lecturas(q);
    if (pideIntro) arr = q > 0.7 ? 1 : Math.min(1, arr + dt / 1.9);
    rx += (mx - rx) * Math.min(1, dt * 4); ry += (my - ry) * Math.min(1, dt * 4); hayR += ((dentro ? 1 : 0) - hayR) * Math.min(1, dt * 4); uL.uT.value = t;
    if (ch.v) { ch.t += dt; ch.u.uChoque.value.z = ch.t * 2.6; ch.u.uChoque.value.w = Math.max(0, 1 - ch.t / 1.1); if (ch.t > 1.1) ch.v = 0; }
    const fuga = recta(q, 8.15, 8.78, 0, 1), resto = 1 - tramo(8.2, 8.7, q);

    // al final se abre el plano: base, web y lobo caben enteros
    const ab = tramo(5.9, 6.4, q), ab2 = tramo(6.95, 7.5, q), S = s * (1 - (v ? 0.10 : 0.17) * ab - (v ? 0.08 : 0.07) * ab2), CX = cx + (v ? 0 : hw * 0.15 * ab), CY = cy - (v ? 0.12 : 0.32) * pista(q, [[3.2, 0], [3.6, 1], [4.3, 1], [4.8, 0]]) + (v ? 0.12 * ab - 0.30 * ab2 : -0.02 * ab - 0.42 * ab2);
    // el lobo: en el hero y, al final, asomando detrás de la web
    const fin = q > 3; uL.uArma.value = fin ? 1 : sale(arr) * 1.0; uL.uRompe.value = fin ? 1 - recta(q, 6.95, 7.55, 0, 1) : recta(q, 0.12, 1.12, 0, 1); uL.uFuga.value = fuga; lobo.visible = (q < 1.2 || q > 6.9) && fuga < 1;
    const flota = Math.sin(t * 0.7) * 0.04;
    if (fin) { lobo.position.set(CX + 0.1 * S, CY + 1.5 * S, -1.3); lobo.scale.setScalar(S * 1.02); lobo.rotation.set(-ry * 0.08, rx * 0.22, 0); uL.uDest.value.set(0, -1.3, 1.2); }
    else { lobo.position.set(lx, ly + flota, 0); lobo.scale.setScalar(ls); lobo.rotation.set(-ry * 0.16 * hayR, mezcla(Math.sin(t * 0.5) * 0.36, rx * 0.5 - 0.06, L.fino ? hayR : 0) + (1 - sale(arr)) * -1.2, 0); uL.uDest.value.set((cx - lx) / ls, (cy - ly) / ls, 0); }
    uL.uBarre.value = -2.2 + ((t * 0.55) % 6.5); if (lobo.visible) { const p = toca(lob); uL.uRaton.value.set(p.x, p.y, L.fino && !fin ? hayR * (1 - tramo(0.05, 0.3, q)) : 0); }
    hilos.forEach((h, i) => { h.visible = !fin; h.u.uDib.value = clamp(sale((arr - 0.25) / 0.75) * (1 - tramo(0.05, 0.45, q))); h.u.uT.value = t; h.rotation.y = Math.sin(t * 0.25 + i) * 0.2; });
    luzL.position.set(lobo.position.x, lobo.position.y, -1.6); luzL.scale.setScalar((fin ? S : ls) * 5.4); luzL.material.opacity = (fin ? 0.75 * tramo(7.05, 7.6, q) : sale(arr) * 0.7 * (1 - tramo(0.4, 1.1, q))) * resto;

    // la web
    const gira = pista(q, [[1.0, -0.5], [2.0, -0.32], [2.5, -0.52], [3.4, -0.52], [3.9, -0.32], [4.5, -0.32], [5.2, -0.48], [5.9, -0.46], [6.4, -0.26], [7.4, 0]]);
    mundo.visible = q > 0.7 && fuga < 1; mundo.position.set(CX, CY, 0); mundo.scale.setScalar(S); mundo.rotation.set(pista(q, [[3.4, 0.02], [3.9, 0.24], [4.5, 0.24], [5.1, 0.03], [5.9, 0.03], [6.4, 0.2], [7.4, 0.1]]) - ry * 0.06, gira + rx * 0.09, 0);
    uW.uNace.value = recta(q, 0.72, 1.45, 0, 1); uW.uFuga.value = fuga; const encaje = rebote((q - 6.62) / 0.22) * (q > 6.62 ? 1 : 0);
    pieza.position.set(0, mezcla(pista(q, [[1, 0], [5.95, 0], [6.3, 0.34]]), 0.02, encaje) + Math.sin(t * 0.8) * 0.03 * (1 - encaje), 0); pieza.rotation.z = Math.sin(t * 0.6) * 0.03 * (1 - tramo(2.4, 3.3, q)); uW.uLlega.value = Math.exp(-Math.pow((q - 6.8) * 9, 2));
    const x0 = recta(q, 2.38, 3.2, 2.5, -2.6), y1 = recta(q, 3.97, 4.47, 1.5, -1.6), x2 = recta(q, 5.2, 5.84, -2.6, 2.7); uW.uAro.value = q < 2.38 ? 3 : q > 3.2 ? -3 : x0; uW.uR1.value = q < 3.97 ? 3 : q > 4.47 ? -3 : y1; uW.uR2.value = q < 5.2 ? -3 : q > 5.84 ? 3 : x2;
    if (mundo.visible) { const p = toca(web); uW.uRaton.value.set(p.x, p.y, L.fino ? hayR * tramo(1.3, 1.6, q) * resto : 0); }
    luzW.material.opacity = 0.62 * tramo(0.9, 1.6, q) * mezcla(0.45, 1, tramo(2.4, 3.4, q)) * resto;

    // el aro: puerta → baja → vuelve → se tumba y es la base
    aro.visible = q > 1.75 && fuga < 1; const nac = rebote((q - 1.8) / 0.45);
    // 02 de derecha a izquierda; rodea la esquina por fuera y se tumba encima; ronda 1 de arriba abajo; sale por debajo, se pone de pie a la izquierda; ronda 2 de izquierda a derecha; baja por fuera y entra como base
    // (al tumbarse está siempre a más de 3,3 del centro o por encima y por debajo de la web: nunca la toca, solo la deja pasar por dentro)
    const px = q < 3.2 ? x0 : q < 5.2 ? pista(q, [[3.2, -2.6], [3.42, -3.6], [3.58, -3.6], [3.95, 0], [4.49, 0], [4.84, -3.6], [4.98, -3.6], [5.2, -2.6]]) : q < 6.08 ? x2 : pista(q, [[6.08, 2.7], [6.4, 0]]);
    const py = q < 3.97 ? pista(q, [[3.3, 0], [3.66, 1.5]]) : q < 4.47 ? y1 : pista(q, [[4.76, -1.6], [5.12, 0], [5.88, 0], [6.12, -2.5], [6.32, -2.5], [6.56, -1.28]]);
    const tumba = pista(q, [[3.3, 0], [3.62, 1], [4.8, 1], [5.08, 0], [5.98, 0], [6.2, 1]]), gr = mezcla(1, 1.36, pista(q, [[3.62, 0], [3.95, 1], [4.49, 1], [4.8, 0]])) * (1 + 0.08 * Math.exp(-Math.pow((q - 6.8) * 8, 2)));
    const cae = 5.5 * Math.pow(clamp((q - 8.18) / 0.5), 2); aro.position.set(px, py - cae, 0); aro.scale.setScalar(Math.max(0.001, (q < 2.3 ? nac : 1) * gr)); aro.rotation.set(tumba * Math.PI / 2 + cae * 0.12, (1 - tumba) * Math.PI / 2, 0); aro.children[0].rotation.z = filoA.rotation.z = (pista(q, [[2.38, 0], [3.2, 1]]) + pista(q, [[3.97, 0], [4.47, 1]]) + pista(q, [[5.2, 0], [5.84, 1]])) * Math.PI / 4; const trab = Math.max(tramo(2.2, 2.4, q) * (1 - tramo(3.15, 3.35, q)), tramo(3.8, 3.97, q) * (1 - tramo(4.45, 4.6, q)), tramo(5.05, 5.2, q) * (1 - tramo(5.8, 5.95, q)));
    uM.uK.value = trab; filoA.material.opacity = (0.35 + 0.65 * trab) * resto; luzA.material.opacity = 0.42 * trab + 0.7 * Math.exp(-Math.pow((q - 6.82) * 7, 2)); cAro.uniforms.uEmis.value = trab * 0.12 + 0.4 * Math.exp(-Math.pow((q - 6.82) * 7, 2));
    const sb = rebote((q - 6.46) / 0.24) * (q > 6.46 ? 1 : 0) ; pie.visible = sb > 0.01; pie.scale.setScalar(Math.max(0.001, sb)); pie.position.set(0, -1.28 - cae * 1.1, 0); ran.material.opacity = mezcla(0.35, 1, encaje);
    const pq = rebote((q - 6.5) / 0.26) * (q > 6.5 ? 1 : 0) ; placa.visible = pq > 0.01; placa.scale.setScalar(Math.max(0.001, pq * 0.95)); placa.position.set(0, -1.34 - cae * 1.25, 1.86); placa.rotation.x = -0.12;
    haces.forEach((h) => { h.visible = q > 6.75; h.u.uDib.value = clamp(tramo(6.8, 7.6, q)) * (1 - tramo(8.05, 8.35, q)); h.u.uT.value = t; });

    PP.forEach((p, i) => { o3.position.set(p[0], ((p[1] + t * 0.05 * p[3] + q * 0.9 * p[3]) % 7) - 3.5, p[2]); o3.rotation.set(t * 0.3 + p[4], t * 0.2 + p[4], 0); o3.scale.setScalar(p[3]); o3.updateMatrix(); polvo.setMatrixAt(i, o3.matrix); }); polvo.instanceMatrix.needsUpdate = true; polvo.material.opacity = 0.55 * resto; polvo.visible = resto > 0.01;
    renderer.render(scene, cam); if (!listo) { listo = true; sec.classList.add('con3d'); }
  }
  scene.traverse((o) => { o.visible = true; }); renderer.compile(scene, cam); // sin tirones la primera vez que sale cada pieza
  L.viajeInicio = { aro, web }; // para las comprobaciones
  bucle(escena, pinta);
}
