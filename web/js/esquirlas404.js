/* LPPS v4 · 404: los fragmentos de cristal (esquirlas.glb, de la v2) flotan sueltos y se juntan en una pieza
   al acercar el ratón (en táctil, al tocar). Cristal físico (transmisión, IOR 1,5, dispersión) con luz de estudio
   (entorno de tiras hecho con PMREMGenerator.fromScene) y contraluz violeta. Sin WebGL: el dibujo a línea de reserva. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const d = document, html = d.documentElement;
const sec = d.querySelector('[data-p404]');
const cv = sec && sec.querySelector('.p404-lienzo');
const L = window.LPPS || {};
const reducido = html.classList.contains('reducido');
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const raiz = html.dataset.raiz || '/';

async function iniciar() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (_) { return; }
  const movil = innerWidth < 760;
  renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  // ---- luz de estudio: un entorno de tiras largas (como en las fotos de joyería) ----
  const pmrem = new THREE.PMREMGenerator(renderer);
  const estudio = new THREE.Scene();
  estudio.background = new THREE.Color(0x143C78);
  const tira = (w, h, color, fuerza, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); estudio.add(m);
  };
  tira(1.2, 14, 0xffffff, 6, [-5, 0, 2], [0, Math.PI / 2.4, 0]);
  tira(1.2, 14, 0xffffff, 5, [5, 0, 2], [0, -Math.PI / 2.4, 0]);
  tira(16, 0.8, 0xffffff, 4, [0, 5, 0], [Math.PI / 2, 0, 0]);
  tira(0.6, 12, 0x5bc4e2, 5, [-3, 0, -5], [0, 0.3, 0]);
  tira(0.8, 12, 0x3f7bd8, 7, [3, 0, -5], [0, -0.3, 0]);
  const env = pmrem.fromScene(estudio, 0.02).texture;
  escena.environment = env;
  pmrem.dispose();

  // ---- contraluz violeta: un fondo con un halo violeta que el cristal refracta ----
  const cf = d.createElement('canvas'); cf.width = cf.height = 512;
  const cx = cf.getContext('2d');
  // el plano mide 40 unidades: un halo de ~5 unidades detrás de la pieza (algo arriba a la derecha)
  const hx = movil ? 256 : 282, hy = movil ? 222 : 244;
  const g = cx.createRadialGradient(hx, hy, 2, hx, hy, movil ? 46 : 70);
  g.addColorStop(0, 'rgba(63,138,226,0.8)'); g.addColorStop(0.45, 'rgba(32,80,142,0.35)'); g.addColorStop(1, 'rgba(4,11,26,0)');
  cx.fillStyle = '#040b1a'; cx.fillRect(0, 0, 512, 512); cx.fillStyle = g; cx.fillRect(0, 0, 512, 512);
  const tFondo = new THREE.CanvasTexture(cf); tFondo.colorSpace = THREE.SRGBColorSpace;
  // opaco: la transmisión solo refracta lo opaco que hay detrás
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: tFondo, toneMapped: false }));
  fondo.position.z = -4.5; escena.add(fondo);
  const contra = new THREE.DirectionalLight(0x3f7bd8, 3.2); contra.position.set(1.5, 1, -4); escena.add(contra);
  const clave = new THREE.DirectionalLight(0xffffff, 1.4); clave.position.set(-3, 3, 4); escena.add(clave);

  // ---- el cristal ----
  const cristal = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.5, dispersion: 3,
    attenuationColor: new THREE.Color(0x8FD8EE), attenuationDistance: 2.5, specularIntensity: 1, envMapIntensity: 2.2,
    clearcoat: 1, clearcoatRoughness: 0.02,
  });
  const filo = new THREE.MeshBasicMaterial({ color: 0x5bc4e2, transparent: true, opacity: 0.55 });

  const draco = new DRACOLoader().setDecoderPath(`${raiz}js/vendor/three/addons/draco/`);
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(`${raiz}modelos/${movil ? 'esquirlas-movil' : 'esquirlas'}.glb`);
  draco.dispose();

  const grupo = new THREE.Group(); escena.add(grupo);
  const piezas = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  [...gltf.scene.children].forEach((o) => {
    const g2 = new THREE.Group();
    const mallas = o.isMesh ? [o] : o.children.filter((c) => c.isMesh);
    mallas.forEach((m) => {
      const n = (m.material && m.material.name) || '';
      const mm = new THREE.Mesh(m.geometry, /filo/.test(n) ? filo : cristal);
      mm.position.copy(m.position); mm.quaternion.copy(m.quaternion); mm.scale.copy(m.scale);
      g2.add(mm);
    });
    const casa = o.position.clone();
    const dir = casa.clone().setZ(0); if (dir.lengthSq() < 1e-4) dir.set(rnd(-1, 1), rnd(-1, 1), 0); dir.normalize();
    const lejos = rnd(0.35, 1.25) * (movil ? 0.55 : 1);
    g2.userData = {
      casa, qCasa: o.quaternion.clone(),
      suelta: new THREE.Vector3(casa.x + dir.x * lejos + rnd(-0.25, 0.25), casa.y + dir.y * lejos * 0.7 + rnd(-0.25, 0.25), rnd(-1.6, movil ? 0.3 : 0.7)),
      qSuelta: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-2, 2), rnd(-2, 2), rnd(-2.5, 2.5))),
      fase: rnd(0, Math.PI * 2), vel: rnd(0.35, 0.8), retraso: Math.min(1, casa.length() / 1.8) * 0.35,
    };
    grupo.add(g2); piezas.push(g2);
  });

  // ---- encuadre: la pieza a la derecha en escritorio, arriba en móvil ----
  const W = movil ? 1.3 : 3.2;
  function encuadre() {
    const r = sec.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    cam.aspect = r.width / r.height;
    const vertical = cam.aspect < 1;
    cam.position.set(0, 0, vertical ? 8.2 : 9);
    cam.updateProjectionMatrix();
    const altoVis = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const anchoVis = altoVis * cam.aspect;
    if (vertical) { grupo.position.set(0, altoVis * 0.22, 0); grupo.scale.setScalar(Math.min(1.1, (anchoVis * 0.5) / W)); }
    else { grupo.position.set(anchoVis * 0.2, altoVis * 0.04, 0); grupo.scale.setScalar(Math.min(1.1, (anchoVis * 0.42) / W)); }
  }
  encuadre();
  new ResizeObserver(encuadre).observe(sec);

  // ---- cerca o lejos: distancia del puntero al centro de la pieza, en píxeles ----
  const centro = new THREE.Vector3();
  let objetivo = 0, k = 0, kv = 0, tocado = false;
  const raton = { x: 0, y: 0, nx: 0, ny: 0 };
  const pista = sec.querySelector('[data-pista]');
  if (pista) pista.textContent = fino ? 'Acerca el ratón' : 'Toca para juntarla';
  function centroPantalla() {
    centro.copy(grupo.position).project(cam);
    const r = sec.getBoundingClientRect();
    return { x: r.left + (centro.x * 0.5 + 0.5) * r.width, y: r.top + (-centro.y * 0.5 + 0.5) * r.height, r };
  }
  if (fino) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const c = centroPantalla();
      const dist = Math.hypot(e.clientX - c.x, e.clientY - c.y);
      const cerca = Math.min(c.r.width, c.r.height) * 0.16, lejos = Math.min(c.r.width, c.r.height) * 0.55;
      objetivo = 1 - THREE.MathUtils.smoothstep(dist, cerca, lejos);
      raton.nx = (e.clientX / innerWidth) * 2 - 1; raton.ny = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    d.addEventListener('pointerleave', () => (objetivo = 0));
  }
  sec.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('a, button')) return;
    tocado = !tocado; objetivo = tocado ? 1 : 0;
  });

  // ---- bucle (pausado si la pestaña no se ve) ----
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  const reloj = new THREE.Clock();
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function pinta(t, dt) {
    // muelle suave hacia el objetivo
    kv += ((objetivo - k) * 22 - kv * 8) * dt; k += kv * dt; k = Math.max(-0.05, Math.min(1.05, k));
    raton.x += (raton.nx - raton.x) * 0.05; raton.y += (raton.ny - raton.y) * 0.05;
    for (const p of piezas) {
      const u = p.userData;
      const ki = ease(Math.max(0, Math.min(1, (k - u.retraso) / (1 - u.retraso))));
      const flota = (1 - ki);
      v.copy(u.suelta).lerp(u.casa, ki);
      v.y += Math.sin(t * u.vel + u.fase) * 0.12 * flota;
      v.x += Math.cos(t * u.vel * 0.7 + u.fase) * 0.06 * flota;
      p.position.copy(v);
      q.copy(u.qSuelta).slerp(u.qCasa, ki);
      p.quaternion.copy(q);
      if (flota > 0.01) p.rotateZ(Math.sin(t * u.vel * 0.5 + u.fase) * 0.25 * flota);
    }
    grupo.rotation.y = -0.22 + raton.x * 0.18 + Math.sin(t * 0.3) * 0.04;
    grupo.rotation.x = 0.05 + raton.y * 0.1;
    filo.opacity = 0.35 + 0.45 * Math.max(0, k);
    renderer.render(escena, cam);
  }

  if (reducido) {
    pinta(0, 0);
    addEventListener('resize', () => pinta(0, 0));
  } else {
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(sec);
    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, reloj.getDelta());
      if (!visible || d.hidden) return;
      pinta(reloj.elapsedTime, dt);
    });
  }
  sec.classList.add('con-3d');
}

if (sec && cv) iniciar().catch((e) => { console.warn('404 sin 3D:', e && e.message); sec.classList.remove('con-3d'); });
