/* LPPS v4 · lamas prismáticas (prismatic-slats): cristal acanalado que refracta una luz cian y azul lobo
   muy tenue, casi quieta, con un brillo lento que la cruza. Cualquier <canvas data-lamas>.
   Opciones: data-lamas-fuerza (0-1, brillo), data-lamas-flautas (número de lamas). Se pausa fuera de la pantalla. */
(() => {
  const reducido = document.documentElement.classList.contains('reducido');
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;uniform vec2 res;uniform float t;uniform float fl;uniform float fu;uniform vec2 ra;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 fondo(vec2 q){
    float a=n(q*1.6+vec2(t*.025,-t*.018))*.6+n(q*3.1-vec2(t*.02,t*.03))*.4;
    float b=n(q*2.2+vec2(-t*.02,t*.015)+7.)*.6+n(q*4.-vec2(t*.01))*.4;
    vec3 c=vec3(.357,.769,.886)*smoothstep(.55,.95,a)*.6+vec3(.10,.34,.86)*smoothstep(.42,.95,b)*.72+vec3(.012,.035,.085);
    c+=vec3(.36,.77,.89)*pow(max(0.,1.-length((q-ra)*vec2(.9,1.6))),3.)*.35;
    return c;}
  void main(){
    vec2 uv=v; float asp=res.x/res.y; vec2 q=vec2(uv.x*asp,uv.y);
    float an=.49; vec2 d=vec2(cos(an),sin(an)); vec2 nrm=vec2(-d.y,d.x);
    float s=dot(q,nrm)*fl; float f=fract(s); float w=sin(dot(q,d)*1.5+t*.2)*.04;
    float k=(f-.5+w); vec2 off=nrm*k*.11;
    vec3 col=vec3(fondo(q+off*1.08).r,fondo(q+off).g,fondo(q+off*.92).b);
    float bord=smoothstep(.0,.06,f)*smoothstep(1.,.94,f);
    col*=.55+.45*bord;
    float esp=pow(max(0.,1.-abs(f-.22)*9.),3.)*.08;
    float barr=exp(-pow((dot(q,d)-mod(t*.06,asp+2.)+1.)*2.2,2.));
    col+=vec3(.95,.96,1.)*esp*(.35+barr*1.6);
    col+=vec3(.36,.77,.89)*barr*.035*bord;
    col*=fu;
    col+=(h(uv*res+t)-.5)*.018;
    gl_FragColor=vec4(col,1.);}`;
  function montar(cv) {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { cv.remove(); return; }
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const uRes = U('res'), uT = U('t'), uFl = U('fl'), uFu = U('fu'), uRa = U('ra');
    const fuerza = parseFloat(cv.dataset.lamasFuerza || '1');
    let visible = false, raf = 0, t0 = performance.now() - Math.random() * 40000, rx = .7, ry = .6;
    const tam = () => {
      const r = cv.getBoundingClientRect(), esc = Math.min(devicePixelRatio, 1.25) * 0.75;
      cv.width = Math.max(2, Math.round(r.width * esc)); cv.height = Math.max(2, Math.round(r.height * esc));
      gl.viewport(0, 0, cv.width, cv.height);
      const fl = parseFloat(cv.dataset.lamasFlautas || '0') || Math.max(5, Math.min(16, r.width / 110));
      gl.uniform1f(uFl, fl / (r.width / r.height));
    };
    const pinta = () => {
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uT, (performance.now() - t0) / 1000); gl.uniform1f(uFu, fuerza);
      gl.uniform2f(uRa, rx * (cv.width / cv.height), ry);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bucle = () => { raf = 0; if (!visible) return; pinta(); raf = requestAnimationFrame(bucle); };
    tam(); pinta();
    new ResizeObserver(() => { tam(); pinta(); }).observe(cv);
    if (!reducido) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(bucle); }, { rootMargin: '80px' }).observe(cv);
      cv.parentElement.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); rx += ((e.clientX - r.left) / r.width - rx) * 0.08; ry += (1 - (e.clientY - r.top) / r.height - ry) * 0.08; });
    }
  }
  document.querySelectorAll('canvas[data-lamas]').forEach(montar);
})();
