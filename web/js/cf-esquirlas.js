/* LPPS v4 · piezas de la escena de /como-funciona/: la lámina de esquirlas (voz, losas, web vieja y nueva),
   las letras talladas con volumen y la despedida en polvo de facetas. Todo se apoya en cf-cristal.js. */
import { THREE, C, GLSL_LUZ, GOLPE, azar } from './cf-cristal.js';

const sh = (() => {
  const VS = /* glsl */`
  attribute vec2 aC; attribute vec4 aR; attribute vec3 aBar; attribute float aCara; attribute float aTam;
  uniform float uT,uVoz,uK1,uK2,uGrieta,uRoto,uBar,uFuga; uniform vec2 uGolpe,uOnda; uniform vec3 uRaton; uniform vec4 uChoque; uniform float uTope;
  varying vec2 vP; varying vec3 vN,vV,vBar; flat varying float vCara,vTono,vFlip,vBarr; varying float vGr,vMov,vLosa,vAlto;
  mat3 giro(vec3 e,float a){ e=normalize(e); float s=sin(a),c=cos(a),o=1.-c; return mat3(o*e.x*e.x+c,o*e.x*e.y+e.z*s,o*e.z*e.x-e.y*s,o*e.x*e.y-e.z*s,o*e.y*e.y+c,o*e.y*e.z+e.x*s,o*e.z*e.x+e.y*s,o*e.y*e.z-e.x*s,o*e.z*e.z+c); }
  float esc(float k,float r,float cola){ return smoothstep(0.,1.,clamp(k*(1.+cola)-r*cola,0.,1.)); }
  void main(){
    vec3 loc=position; vBar=aBar; vCara=aCara; vTono=aR.z; vP=aC+position.xy;
    // 1 · la voz: cada esquirla es una punta de cristal
    float xw=mix(uOnda.x,uOnda.y,aR.x); float env=smoothstep(uOnda.x-.1,uOnda.x+1.3,xw);
    float a=abs(sin(xw*1.9+uT*1.6)*.62+sin(xw*4.7-uT*2.7)*.38); float silaba=.55+.45*sin(uT*3.1+xw*.8)*sin(uT*1.3);
    float alto=(.05+env*uVoz*(.10+.95*a*silaba))*(.45+.75*aR.w);
    vec3 pO=vec3(xw,(aR.y-.5)*.10,(aR.z-.5)*.9);
    // 2 · tres losas: las tres respuestas
    float b=clamp(floor((aC.y+1.)*1.5),0.,2.);
    vec3 pL=vec3(aC.x+(b-1.)*.06,aC.y+(b-1.)*.25+sin(uT*.9+b*1.7)*.025,(1.-abs(b-1.))*-.12+(b-1.)*.12);
    float k1=esc(uK1,1.-aR.x,.9), k2=esc(uK2,aR.y*.4+abs(aC.x)*.3,.5);
    vec3 cen=mix(mix(pO,pL,k1),vec3(aC,0.),k2);
    vec3 eO=vec3(.055/aTam,alto/aTam,1.);
    vec3 e=mix(eO,vec3(1.),k1);
    float vuelo=sin(3.14159*k1); cen.z+=vuelo*(.4+aR.w*1.1); cen.y+=vuelo*(aR.w-.5)*1.3;
    vec3 eje=normalize(vec3(aR.y-.5,aR.z-.5,.25*(aR.w-.5))+1e-3);
    mat3 R=giro(vec3(0.,1.,0.),(1.-k1)*(sin(uT*.7+aR.w*9.)*.5+(aR.y-.5)*1.6))*giro(eje,vuelo*(2.+aR.w*3.));
    // 3 · el golpe: se agrieta, salta y cae ya nueva
    vec2 dg=aC-uGolpe; float dist=length(dg);
    float g=clamp((uGrieta*3.-dist)/.5,0.,1.); float f=clamp((uRoto*3.5-dist)/.95-aR.w*.22,0.,1.); float fe=f*f*(3.-2.*f);
    float salto=sin(3.14159*fe);
    e*=mix(1.,.955,g*(1.-step(.999,f)));
    float fr=1.-.6*smoothstep(.2,1.3,aC.x); vec2 dir=dg/(dist+1e-3); cen.xy+=dir*(salto*fr*(.12+aR.w*.26)+g*(1.-f)*.02); cen.z+=salto*fr*(.35+aR.z*.95)+g*(1.-fe)*(aR.y-.4)*.09;
    R=giro(eje,fe*6.28318)*R;
    // 4 · barrido de luz de los cambios
    float s=clamp((uBar*3.9-(aC.x+1.6)-(aC.y+1.)*.35)/.55,0.,1.); float se=s*s*(3.-2.*s); float ss=sin(3.14159*se);
    cen.z+=ss*.24; R=giro(vec3(.35,1.,0.),se*6.28318*step(.0001,uBar))*R;
    // ratón y golpes del visitante
    float rm=uRaton.z*exp(-dot(aC-uRaton.xy,aC-uRaton.xy)*5.)*k2; cen.z+=rm*.30; R=giro(vec3(-(aC.y-uRaton.y),aC.x-uRaton.x,0.)+1e-3,rm*.55)*R;
    float an=exp(-pow((distance(aC,uChoque.xy)-uChoque.z)*4.,2.))*uChoque.w*k2; cen.z+=an*.35; R=giro(eje,an*.9)*R;
    // despedida: se dispersa hacia quien mira
    float fu=esc(uFuga,aR.w,.6); cen+=vec3((aC.x+aR.y-.5)*2.4,aC.y*1.6+aR.z*2.-.4,2.+aR.w*4.)*fu*fu; e*=1.-fu; R=giro(eje,fu*5.)*R;
    vec3 p=cen+R*(loc*e);
    vN=normalize(normalMatrix*(R*normal)); vFlip=f; vBarr=s; vGr=g*(1.-smoothstep(.8,1.,f)); vMov=clamp(salto+ss+rm*1.4+an+fu,0.,1.); vLosa=k1*(1.-k2); vAlto=abs(loc.y*e.y);
    vec4 mv=modelViewMatrix*vec4(p,1.); vec4 mc=modelViewMatrix*vec4(cen,1.); float rad=aTam*1.75*length(modelViewMatrix[0].xyz); mv.x-=max(0.,mc.x+rad-uTope*(-mc.z-rad))*step(.001,salto); vV=-mv.xyz; gl_Position=projectionMatrix*mv;
  }`;
  const FS = /* glsl */`
  uniform sampler2D tO,tA,tB; uniform float uTex; uniform float uK1;
  varying vec2 vP; varying vec3 vN,vV,vBar; flat varying float vCara,vTono,vFlip,vBarr; varying float vGr,vMov,vLosa,vAlto;
  ${GLSL_LUZ}
  void main(){
    vec3 t=vec3(az1(vTono*91.)-.5,az1(vTono*37.)-.5,0.); vec3 v=normalize(vV);
    vec3 n=normalize(normalize(vN)+t*.55*(1.-uTex*step(.5,vCara))); if(dot(n,v)<0.) n=-n;
    float lamb=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.); float fr=pow(1.-clamp(dot(n,v),0.,1.),2.6);
    vec3 re=estudio(reflect(-v,n));
    float tono=vTono; vec3 A=vec3(.125,.314,.557),B=vec3(.184,.455,.812),K=vec3(.357,.769,.886);
    vec3 base=tono<.5?mix(A*.8,A,tono*2.):(tono<.86?B:mix(B,K,.75));
    vec3 cr=base*(.45+.8*lamb)+re*(.28+.9*fr);
    cr+=K*(1.-uK1)*smoothstep(.15,1.1,vAlto)*.35;
    cr=mix(cr,mix(A,base,.28)*(.34+.30*lamb)+re*(.05+.35*fr),vLosa*step(.5,vCara));
    float mb=min(vBar.x,min(vBar.y,vBar.z)); float ln=1.-smoothstep(0.,1.6*fwidth(mb)+1e-4,mb);
    vec3 col=cr;
    if(vCara>.5){
      vec2 uv=vP/vec2(3.2,2.)+.5;
      vec3 vi=texture2D(tO,uv).rgb; vi=mix(vec3(dot(vi,vec3(.3,.59,.11))),vi,.35)*vec3(.70,.78,.92)*.86;
      vec3 nu=vBarr<.5?texture2D(tA,uv).rgb:texture2D(tB,uv).rgb;
      vec3 tx=vFlip<.5?vi:nu; tx+=re*(.03+.75*vMov)*(.4+fr*2.);
      col=mix(cr,tx,uTex);
      col+=K*ln*(vGr*.95+vMov*.45+vLosa*.09);
    } else if(vCara>-.5){ col=mix(cr,K*(.55+.6*lamb)+re*.5,.55*uTex); float bo=step(1.596,abs(vP.x))+step(.996,abs(vP.y)); vec2 uv=vP/vec2(3.2,2.)+.5; col=mix(col,(vFlip<.5?texture2D(tO,uv).rgb*.75:(vBarr<.5?texture2D(tA,uv).rgb:texture2D(tB,uv).rgb)),uTex*(1.-min(bo,1.))*(1.-smoothstep(.0,.06,vMov+vGr))); }
    gl_FragColor=vec4(col,1.);
  }`;
  return { VS, FS };
})();
export function crearEsquirlas(geo, { tO, tA, tB = tA }) {
  const u = {
    uT: { value: 0 }, uVoz: { value: 1 }, uK1: { value: 0 }, uK2: { value: 0 }, uTex: { value: 0 }, uGrieta: { value: 0 }, uRoto: { value: 0 }, uBar: { value: 0 }, uFuga: { value: 0 }, uTope: { value: 99 },
    uGolpe: { value: new THREE.Vector2(...GOLPE) }, uRaton: { value: new THREE.Vector3(9, 9, 0) }, uChoque: { value: new THREE.Vector4(0, 0, 9, 0) },
    tO: { value: tO }, tA: { value: tA }, tB: { value: tB }, uOnda: { value: new THREE.Vector2(-1.7, 3.2) },
  };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: sh.VS, fragmentShader: sh.FS, side: THREE.DoubleSide })); m.frustumCulled = false;
  return { malla: m, u };
}

// ---------- letras con volumen: capas apiladas con canto de cristal y cara de hielo biselada; se encienden de izquierda a derecha ----------
export function relieve(txt, { alto = 0.34, max = 2.9, fondo = 0.13, peso = 900, ancho = 'expanded', cara = C.blanco, canto = C.vivo, brillo = 0.5, capas = 12 } = {}) {
  const PX = 330, m = 0.12, x0 = document.createElement('canvas').getContext('2d');
  const fuente = (x, t) => { x.font = `${peso} ${t}px "Mona Sans", sans-serif`; try { x.fontStretch = ancho; x.letterSpacing = `${-0.02 * t}px`; } catch (_) {} };
  fuente(x0, 100); const w100 = x0.measureText(txt).width / 100, tam = Math.min(alto, max / w100), w = w100 * tam + m * 2, h = tam * 1.25 + m * 2;
  const cw = Math.ceil(w * PX), ch = Math.ceil(h * PX);
  const capa = (des) => { const k = document.createElement('canvas'); k.width = cw; k.height = ch; const x = k.getContext('2d'); fuente(x, tam * PX); x.fillStyle = '#fff'; const X = m * PX, Y = (m + tam * 0.95) * PX; if (des) { x.shadowColor = '#fff'; x.shadowBlur = des * PX * 2; x.shadowOffsetX = cw * 2; x.fillText(txt, X - cw * 2, Y); } else x.fillText(txt, X, Y); return x.getImageData(0, 0, cw, ch).data; };
  const a = capa(0), b = capa(tam * 0.045), c = capa(tam * 0.2), dat = new Uint8Array(cw * ch * 4);
  for (let y = 0; y < ch; y++) for (let i = 0; i < cw; i++) { const o = (y * cw + i) * 4, q = ((ch - 1 - y) * cw + i) * 4; dat[q] = a[o + 3]; dat[q + 1] = b[o + 3]; dat[q + 2] = c[o + 3]; dat[q + 3] = 255; }
  const t = new THREE.DataTexture(dat, cw, ch); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  const pos = [], uv = [], cap = []; for (let i = 0; i < capas; i++) { const k = i / (capas - 1); [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([p, q]) => { pos.push(p * w - m, q * h, 0); uv.push(p, q); cap.push(k); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aCapa', new THREE.Float32BufferAttribute(cap, 1));
  const u = { t: { value: t }, uL: { value: 0 }, uT: { value: 0 }, uF: { value: fondo }, uPx: { value: new THREE.Vector2(1 / cw, 1 / ch) }, uCara: { value: new THREE.Color(cara) }, uCanto: { value: new THREE.Color(canto) }, uBr: { value: brillo } };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aCapa;uniform float uF,uL;varying vec2 vU;varying float vK;varying vec3 vV;void main(){vU=uv;vK=aCapa;float s=smoothstep(0.,.35,uL*1.35-uv.x);vec4 m=modelViewMatrix*vec4(position.xy,position.z+aCapa*uF*s,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform sampler2D t;uniform float uL,uT,uBr;uniform vec2 uPx;uniform vec3 uCara,uCanto;varying vec2 vU;varying float vK;varying vec3 vV;
    ${GLSL_LUZ}
    void main(){
      vec3 q=texture2D(t,vU).rgb; float on=smoothstep(0.,.10,uL*1.35-vU.x); if(on<=0.) discard; float fr=smoothstep(.22,.0,uL*1.35-vU.x)*step(uL,.995);
      float ms=smoothstep(.40,.60,q.r); vec3 K=vec3(.357,.769,.886); vec3 col; float a=ms;
      if(vK<.01){ col=mix(vec3(.02,.06,.15),K,.42); a=max(ms,q.b*uBr); if(ms<.5) col=mix(vec3(.20,.50,.86),K,q.b); }
      else if(vK<.995) col=mix(uCanto*.55,mix(uCanto,K,.75),vK);
      else { vec2 e=uPx*2.; vec2 d=vec2(texture2D(t,vU+vec2(e.x,0.)).g-texture2D(t,vU-vec2(e.x,0.)).g,texture2D(t,vU+vec2(0.,e.y)).g-texture2D(t,vU-vec2(0.,e.y)).g);
        vec3 n=normalize(vec3(-d*5.5,1.)); float l=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.); col=uCara*(.80+.27*l)+estudio(reflect(-vV,n))*.16*(1.-n.z);
        float pasa=fract(uT*.13)*2.2-.4; col+=vec3(.5,.8,1.)*smoothstep(.07,0.,abs(vU.x+(vU.y-.5)*.12-pasa))*.35; }
      col+=K*fr*1.6; gl_FragColor=vec4(col,a*on); }` }));
  o.renderOrder = 4; o.u = u; o.ancho = w - m * 2; o.tam = tam; return o;
}

// ---------- la despedida: cada pieza se deshace por facetas, de abajo arriba, y su polvo se va con la luz ----------
const ORDEN = 'float ordenD(float y,float r,vec2 g){return clamp((y-g.x)/(g.y-g.x),0.,1.)*.62+r*.30;}';
export function despedida(objetos, { cuantas = [420, 70, 110, 110, 110], parte = 1 } = {}) {
  const uDes = { value: 0 }, uRan = { value: new THREE.Vector2(-2.3, 2.3) }, hechos = new Set();
  const FR = 'if(uDes>0.){float dD=uDes-ordenD(vMundo.y,RND,uRan); if(dD>0.) discard; COL+=vec3(.36,.77,.89)*smoothstep(.05,0.,-dD)*.9;}';
  const prepara = (m) => {
    if (hechos.has(m)) return; hechos.add(m);
    if (m.isShaderMaterial) {
      if (!m.uniforms.uCelda) return; m.uniforms.uDes = uDes; m.uniforms.uRan = uRan;
      const i = m.vertexShader.lastIndexOf('}'); m.vertexShader = 'varying vec3 vMundo;\n' + m.vertexShader.slice(0, i) + ' vMundo=(modelMatrix*vec4(position,1.)).xyz; }';
      m.fragmentShader = `uniform float uDes;uniform vec2 uRan;varying vec3 vMundo;${ORDEN}\n` + m.fragmentShader.replace('gl_FragColor=vec4(col,uOpac);', FR.replace('RND', 'az1(id.x*5.3+id.y*11.7)').replace('COL', 'col') + ' gl_FragColor=vec4(col,uOpac);');
    } else if (m.isMeshBasicMaterial) m.onBeforeCompile = (q) => {
      q.uniforms.uDes = uDes; q.uniforms.uRan = uRan;
      q.vertexShader = 'varying vec3 vMundo;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMundo=(modelMatrix*vec4(transformed,1.)).xyz;');
      q.fragmentShader = `uniform float uDes;uniform vec2 uRan;varying vec3 vMundo;${ORDEN}\n` + q.fragmentShader.replace('#include <opaque_fragment>', FR.replace('RND', 'fract(sin(dot(floor(vMundo.xy*9.+floor(fract(vMundo.x*9.)+fract(vMundo.y*9.))*.5),vec2(12.98,78.2)))*43758.5)').replace('COL', 'outgoingLight') + '\n#include <opaque_fragment>');
    };
  };
  const r = azar(11), P = [], O = [], A = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  objetos.forEach((g, gi) => {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), tri = []; let suma = 0;
    g.traverse((o) => { if (!o.isMesh || !o.material) return; prepara(o.material); if (!o.material.isShaderMaterial || !o.material.uniforms.uCelda) return; const M = inv.clone().multiply(o.matrixWorld), p = o.geometry.attributes.position, ix = o.geometry.index; const n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 3) { v.forEach((q, j) => q.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(M)); const ar = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length(); if (ar > 1e-7) { suma += ar; tri.push([suma, v[0].clone(), v[1].clone(), v[2].clone()]); } } });
    const N = Math.round(cuantas[gi] * parte); for (let k = 0; k < N; k++) { const z = r() * suma; let a = 0, b = tri.length - 1; while (a < b) { const m = (a + b) >> 1; tri[m][0] < z ? (a = m + 1) : (b = m); } const [, p0, p1, p2] = tri[a]; let s = r(), t = r(); if (s + t > 1) { s = 1 - s; t = 1 - t; } P.push(p0.x + (p1.x - p0.x) * s + (p2.x - p0.x) * t, p0.y + (p1.y - p0.y) * s + (p2.y - p0.y) * t, p0.z + (p1.z - p0.z) * s + (p2.z - p0.z) * t); O.push(gi); A.push(r(), r(), r(), r()); }
  });
  const b = new THREE.TetrahedronGeometry(1), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(O), 1)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = O.length;
  const u = { uDes, uRan, uLuz: { value: new THREE.Vector3() }, uM: { value: objetos.map(() => new THREE.Matrix4()) }, uTam: { value: 0.075 }, uT: { value: 0 } };
  const polvo = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: `attribute vec3 aP;attribute float aO;attribute vec4 aA;uniform float uDes,uTam,uT;uniform vec2 uRan;uniform vec3 uLuz;uniform mat4 uM[${objetos.length}];varying vec3 vN;varying vec4 vA;varying float vK;${ORDEN}
    mat3 gira(vec3 e,float a){e=normalize(e);float s=sin(a),c=cos(a),o=1.-c;return mat3(o*e.x*e.x+c,o*e.x*e.y+e.z*s,o*e.z*e.x-e.y*s,o*e.x*e.y-e.z*s,o*e.y*e.y+c,o*e.y*e.z+e.x*s,o*e.z*e.x+e.y*s,o*e.y*e.z-e.x*s,o*e.z*e.z+c);}
    void main(){vec3 w=(uM[int(aO+.5)]*vec4(aP,1.)).xyz;float k=clamp((uDes-ordenD(w.y,aA.x,uRan))/.46,0.,1.);float k2=k*k*(3.-2.*k);
      vec3 p=mix(w,uLuz,k2*k);float an=aA.y*6.283+k*5.5;float ra=sin(3.14159*k)*(.22+aA.z*.75);p+=vec3(cos(an)*ra*.75,k*(1.-k)*1.1,sin(an)*ra);
      float e=uTam*(.45+aA.w*1.25)*smoothstep(0.,.07,k)*(1.-k2*.85)*step(k,.995);mat3 G=gira(aA.xyz-.5+.01,aA.w*6.+k*9.);vN=normalize(normalMatrix*(G*normal));vA=aA;vK=k;gl_Position=projectionMatrix*viewMatrix*vec4(p+G*(position*e),1.);}`,
    fragmentShader: 'varying vec3 vN;varying vec4 vA;varying float vK;void main(){float l=clamp(dot(normalize(vN),normalize(vec3(-.45,.75,.6))),0.,1.);vec3 c=vA.x<.45?vec3(.18,.45,.81):(vA.x<.75?vec3(.36,.77,.89):vec3(.93,.95,.98));c=mix(c*(.45+.85*l),vec3(.75,.94,1.),smoothstep(.35,1.,vK)*.8);gl_FragColor=vec4(c,1.);}' }));
  polvo.frustumCulled = false; polvo.visible = false;
  return { polvo, u, pon(d, t) { uDes.value = d; polvo.visible = d > 0; u.uT.value = t; if (d > 0) objetos.forEach((o, i) => { o.updateWorldMatrix(true, false); u.uM.value[i].copy(o.matrixWorld); }); } };
}
