// 3D manzar: taj, 8 code tiles, roshni. Page ki asli halat (code aya, jur gaya) yahan dikhti hai.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, Group, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, PointLight, Points, PointsMaterial, Quaternion, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
  TorusGeometry, Vector3, WebGLRenderer, ACESFilmicToneMapping, DirectionalLight
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';

export const THEMES = {
  zamurrad: { metal: '#f0b843', gem: '#00b86b', gem2: '#fff2d0', glow: '#19c483', velvet: '#06402c', ink: '#d8ffe9' },
  shahi: { metal: '#ffb52e', gem: '#e3122f', gem2: '#fff2d0', glow: '#ff9d2e', velvet: '#5a0b14', ink: '#fff0cc' },
  neelam: { metal: '#c9d9f5', gem: '#1557ff', gem2: '#dcecff', glow: '#3f7dff', velvet: '#0a1f5c', ink: '#e2edff' },
  yaqoot: { metal: '#f29a7c', gem: '#ff1249', gem2: '#ffe3ea', glow: '#ff3565', velvet: '#560a22', ink: '#ffe6ec' }
};
const TAU = Math.PI * 2, PEAKS = 8, R = 1.02;
const flare = y => R * (1 + 0.2 * Math.pow(y / 1.35, 1.6));
function rim(a) {
  const t = a / TAU * PEAKS, k = Math.round(t), d = Math.abs(t - k) * 2;
  return 0.58 + (k % 2 ? 0.42 : 0.78) * Math.pow(Math.cos(d * Math.PI / 2), 2.4);
}

// Taj ka badan: har zaviye par bahar, upar ka gol kinara, andar aur neeche.
function crownBody() {
  const N = 384, wall = 0.045, ring = [];
  const outer = 30, cap = 6;
  const pos = [], idx = [], per = outer * 2 + cap + 1;
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU, H = rim(a), c = Math.cos(a), s = Math.sin(a);
    const put = (r, y) => pos.push(c * r, y, s * r);
    for (let j = 0; j < outer; j++) { const y = H * j / (outer - 1); put(flare(y) + wall, y); }
    for (let j = 1; j <= cap; j++) { const q = j / (cap + 1) * Math.PI; put(flare(H) + Math.cos(q) * wall, H + Math.sin(q) * wall); }
    for (let j = outer - 1; j >= 0; j--) { const y = H * j / (outer - 1); put(flare(y) - wall, y); }
    put(flare(0) + wall, 0);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < per - 1; j++) { const a = i * per + j, b = a + per; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; // jor ki lakeer mita do
  for (let j = 0; j < per; j++) { const e = N * per + j, v = new Vector3(n.getX(j) + n.getX(e), n.getY(j) + n.getY(e), n.getZ(j) + n.getZ(e)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); }
  return g;
}
function canvasTexture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; }
const softDot = () => canvasTexture(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const shaft = () => canvasTexture(128, 512, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / h, half = .18 + v * .8, e = Math.max(0, 1 - Math.abs(u) / half), k = (j * w + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * e * e * Math.pow(1 - v, 1.3) * Math.min(1, v * 9); } x.putImageData(im, 0, 0); });

export function createCrown(canvas, { reduced = false, theme = 'zamurrad' } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new Scene(), camera = new PerspectiveCamera(32, 1, 0.1, 60);
  const small = () => innerWidth < 900;
  let ratio = Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.75);

  // Studio: kaale kamre mein lambi roshan pattiyan. Dhaat ki chamak inhi se banti hai.
  const studio = new Scene(), strips = [];
  studio.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: '#1a1714', side: BackSide })));
  const strip = (x, y, z, w, h, power, tint) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.userData = { power, tint }; studio.add(m); strips.push(m); };
  strip(0, 9, 1, 9, 3.5, 7); strip(-8, 2, 4, 1.4, 11, 9); strip(8, 3, 3, 1.1, 11, 8); strip(5, -2, 8.5, 3.2, 1, 3); strip(-4, 4, -8, 6, 2, 6, true); strip(7, -3, -6, 5, 5, 4, true); strip(-3, 5.5, 8, 1.6, 2.6, 10);
  strip(1.5, 1, 9.5, 9, 5, .85); strip(-6, -1, 7, 3, 5, 1.6);
  const pmrem = new PMREMGenerator(renderer);
  let env = null;
  function light(t) {
    for (const s of strips) s.material.color.set(s.userData.tint ? t.glow : '#fff6e6').multiplyScalar(s.userData.power);
    const next = pmrem.fromScene(studio, 0.02); scene.environment = next.texture; env?.dispose(); env = next;
  }

  const metal = new MeshStandardMaterial({ metalness: 1, roughness: 0.2, side: DoubleSide });
  const metalSoft = new MeshStandardMaterial({ metalness: 1, roughness: 0.34 });
  const gem = new MeshPhysicalMaterial({ metalness: 0.75, roughness: 0.12, clearcoat: .7, clearcoatRoughness: 0.04, flatShading: true, emissiveIntensity: 0.28 });
  const pearl = new MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, sheen: 1 });
  const velvet = new MeshPhysicalMaterial({ roughness: 1, sheen: 1, sheenRoughness: 0.4 });

  const rig = new Group(), crown = new Group(); scene.add(rig); rig.add(crown);
  const body = new Group(); body.position.y = -0.58; crown.add(body);
  body.add(new Mesh(crownBody(), metal));
  const hoop = (y, r, t) => { const m = new Mesh(new TorusGeometry(r, t, 14, 160), metalSoft); m.rotation.x = Math.PI / 2; m.position.y = y; body.add(m); };
  hoop(0, R + .05, .06); hoop(.42, flare(.42) + .05, .032); hoop(.1, R + .055, .018);
  const cap = new Mesh(new SphereGeometry(.98, 48, 24, 0, TAU, 0, Math.PI / 2), velvet); cap.scale.set(1, .74, 1); cap.position.y = .1; body.add(cap);
  const many = (geo, mat, n, place) => { const m = new InstancedMesh(geo, mat, n), M = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(); for (let i = 0; i < n; i++) { place(i, p, q, s); m.setMatrixAt(i, M.compose(p, q, s)); } body.add(m); return m; };
  const around = (p, q, a, r, y) => { p.set(Math.cos(a) * r, y, Math.sin(a) * r); q.setFromEuler(new Euler(0, Math.PI / 2 - a, 0)); };
  many(new SphereGeometry(.026, 14, 10), pearl, 88, (i, p, q, s) => { around(p, q, i / 88 * TAU, flare(.42) + .095, .42); s.setScalar(1); });
  many(new OctahedronGeometry(1, 1), gem, PEAKS, (i, p, q, s) => { around(p, q, i / PEAKS * TAU, R + .085, .255); s.set(.115, .135, .07); });
  many(new TorusGeometry(.125, .02, 10, 40), metalSoft, PEAKS, (i, p, q, s) => { around(p, q, i / PEAKS * TAU, R + .075, .255); s.set(1, 1.15, 1); });
  many(new OctahedronGeometry(1, 0), pearl, PEAKS, (i, p, q, s) => { around(p, q, (i + .5) / PEAKS * TAU, R + .08, .255); s.set(.045, .075, .035); });
  many(new OctahedronGeometry(1, 1), gem, PEAKS, (i, p, q, s) => { const a = i / PEAKS * TAU; around(p, q, a, flare(.74) + .055, .74); s.set(.06, .1, .04); });
  many(new SphereGeometry(1, 28, 18), metalSoft, PEAKS, (i, p, q, s) => { const a = i / PEAKS * TAU, y = rim(a) + .1; around(p, q, a, flare(y), y); s.setScalar(i % 2 ? .07 : .092); });
  many(new OctahedronGeometry(1, 1), gem, PEAKS / 2, (i, p, q, s) => { const a = i * 2 / PEAKS * TAU, y = rim(a) + .265; around(p, q, a, flare(y), y); s.set(.055, .085, .055); });

  // Peeche ki roshni
  const dot = softDot();
  const halo = new Sprite(new SpriteMaterial({ map: dot, blending: AdditiveBlending, depthWrite: false, opacity: .5 })); halo.scale.setScalar(6.5); halo.position.set(0, .2, -2.5); rig.add(halo);
  const beamTex = shaft(), beams = [-.42, 0, .42].map((a, i) => { const m = new Mesh(new PlaneGeometry(2.6, 9), new MeshBasicMaterial({ map: beamTex, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: .16 })); m.geometry.translate(0, -4.5, 0); m.position.set(a * 1.5, 4.6, -2.2 - i * .1); m.rotation.z = a; rig.add(m); return m; });
  const lampA = new PointLight('#fff', 0, 12), lampB = new DirectionalLight('#fff3df', 1.4); lampA.position.set(-2.4, .6, 2.2); lampB.position.set(2, 4, 5); rig.add(lampA, lampB);

  const DUST = small() ? 160 : 320, dp = new Float32Array(DUST * 3), dv = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) { dp[i * 3] = (Math.random() - .5) * 9; dp[i * 3 + 1] = (Math.random() - .5) * 7; dp[i * 3 + 2] = (Math.random() - .5) * 6; dv[i] = .03 + Math.random() * .12; }
  const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dp, 3));
  const dust = new Points(dg, new PointsMaterial({ size: .05, map: dot, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: .8 })); scene.add(dust);

  // 8 tiles: aam halat mein taj ke gird, code aane par samne saf bana kar harf dikhate hain
  const tileGeo = new RoundedBoxGeometry(.46, .58, .1, 5, .06), face = new PlaneGeometry(.46, .58);
  const tileMat = new MeshPhysicalMaterial({ color: '#0d0f10', metalness: .7, roughness: .26, clearcoat: 1, clearcoatRoughness: .1 });
  const edgeGeo = new RoundedBoxGeometry(.5, .62, .07, 4, .07);
  const tiles = Array.from({ length: 8 }, (_, i) => {
    const g = new Group(), c = document.createElement('canvas'); c.width = 184; c.height = 232;
    const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
    const f = new Mesh(face, new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); f.position.z = .0525;
    g.add(new Mesh(edgeGeo, metalSoft), new Mesh(tileGeo, tileMat), f);
    const back = f.clone(); back.rotation.y = Math.PI; back.position.z = -.0525; g.add(back);
    rig.add(g); return { g, c, tex, mix: 0, flip: 0, char: null, i };
  });
  const orbit = new Mesh(new TorusGeometry(1.95, .006, 8, 200), metalSoft); orbit.rotation.x = Math.PI / 2; const orbitRig = new Group(); orbitRig.add(orbit); rig.add(orbitRig); orbitRig.rotation.set(.16, 0, -.2); orbitRig.position.y = -.22;

  let T = { ...THEMES[theme] };
  function paint(t, ch) {
    if (ch !== undefined) t.char = ch;
    const x = t.c.getContext('2d'); x.clearRect(0, 0, 184, 232); x.fillStyle = T.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (t.char) { x.font = '800 150px Archivo, sans-serif'; x.fillText(t.char, 92, 124); }
    else { x.globalAlpha = .9; x.beginPath(); x.arc(92, 116, 13, 0, 7); x.fill(); x.globalAlpha = 1; }
    t.tex.needsUpdate = true;
  }
  const col = { metal: new Color(T.metal), gem: new Color(T.gem), gem2: new Color(T.gem2), glow: new Color(T.glow), velvet: new Color(T.velvet) };
  function applyColors() {
    metal.color.copy(col.metal); metalSoft.color.copy(col.metal); gem.color.copy(col.gem); gem.emissive.copy(col.gem); pearl.color.copy(col.gem2);
    velvet.color.copy(col.velvet); velvet.sheenColor.copy(col.velvet).multiplyScalar(2.2); halo.material.color.copy(col.glow); beams.forEach(b => b.material.color.copy(col.glow)); dust.material.color.copy(col.metal); lampA.color.copy(col.glow);
  }

  // ---------- Halat ----------
  const S = { spin: 0, drag: 0, vel: 0, speed: .16, power: 1, intro: reduced ? 1 : 0, story: 0, px: 0, py: 0, sx: 0, sy: 0, orbit: 0, cube: 0, lift: 0, stage: 0 };
  let W = 1, H = 1, running = false, raf = 0, last = 0, layout = {}, slow = 0, mode = 'idle';
  function resize() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; ratio = Math.min(ratio, Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.75));
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    const phone = small();
    camera.position.set(0, .5, 8.6); camera.updateProjectionMatrix();
    const vh = 2 * 8.6 * Math.tan(camera.fov * Math.PI / 360), vw = vh * camera.aspect;
    // Phone: taj upar, form neeche. Laptop: taj daayen.
    layout = phone ? { x: 0, y: vh * .25, s: Math.min(1, vw / 4.5, vh / 5.8) } : { x: vw * .215, y: -.02, s: Math.min(1.12, vw / 7.4) };
    layout.mid = phone ? { x: 0, y: vh * .2, s: layout.s * 1.08 } : { x: vw * .2, y: 0, s: layout.s };
    once();
  }
  const qa = new Quaternion(), qb = new Quaternion(), e = new Euler(), pa = new Vector3(), pb = new Vector3();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!reduced) { S.spin += dt * S.speed; S.orbit += dt * (S.speed * 1.7); S.drag += S.vel * dt; S.vel *= Math.pow(.04, dt); S.sx += (S.px - S.sx) * Math.min(1, dt * 4); S.sy += (S.py - S.sy) * Math.min(1, dt * 4); }
    const k = S.story, L = { x: layout.x + (layout.mid.x - layout.x) * k, y: layout.y + (layout.mid.y - layout.y) * k, s: layout.s + (layout.mid.s - layout.s) * k };
    rig.position.set(L.x, L.y + (1 - S.intro) * 2.6, 0); rig.scale.setScalar(L.s * (.7 + .3 * S.intro));
    rig.rotation.set(.13 + S.sy * .1 + S.stage * .1, S.sx * .22, 0);
    crown.rotation.y = S.spin + S.drag + (1 - S.intro) * -5 + S.story * 1.2; crown.position.y = Math.sin(now / 1600) * (reduced ? 0 : .035) + S.lift; crown.rotation.z = -.05;
    const cols = 4;
    for (const t of tiles) {
      const a = S.orbit + t.i / 8 * TAU, m = t.mix;
      pa.set(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95).applyEuler(orbitRig.rotation).add(orbitRig.position); qa.setFromEuler(e.set(0, Math.PI / 2 - a, 0));
      const c = t.i % cols, r = Math.floor(t.i / cols); pb.set((c - 1.5) * .58, (small() ? .72 : .5) - r * .72, small() ? 2.25 : 1.75); qb.setFromEuler(e.set(-.1, t.flip * TAU, 0));
      t.g.position.lerpVectors(pa, pb, m); t.g.position.z += Math.sin(m * Math.PI) * .9; t.g.quaternion.slerpQuaternions(qa, qb, m); t.g.scale.setScalar(.56 + m * .44);
    }
    halo.material.opacity = .42 * S.power; beams.forEach((b, i) => { b.material.opacity = .13 * S.power * (.8 + .2 * Math.sin(now / 1300 + i * 2)); }); lampA.intensity = 14 * S.power; gem.emissiveIntensity = .25 * S.power;
    if (!reduced) { for (let i = 0; i < DUST; i++) { let y = dp[i * 3 + 1] + dv[i] * dt * (1 + S.power); if (y > 3.5) y = -3.5; dp[i * 3 + 1] = y; } dg.attributes.position.needsUpdate = true; }
    renderer.render(scene, camera);
    // Kamzor phone par tasveer thori halki kar do, atakne na do.
    if (running && dt > .034) { if (++slow > 40 && ratio > .9) { ratio = Math.max(.9, ratio * .8); slow = 0; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); } } else if (slow) slow -= .5;
  }
  const loop = now => { raf = requestAnimationFrame(loop); frame(now); };
  let asked = false;
  const once = () => { if (running || asked) return; asked = true; requestAnimationFrame(n => { asked = false; frame(n); }); };
  const to = (o, v) => reduced ? (Object.entries(v).forEach(([k, x]) => { if (k in o) o[k] = x; }), once()) : gsap.to(o, { ...v, overwrite: 'auto' });

  function spell(word, { fast = false } = {}) {
    mode = 'code';
    tiles.forEach((t, i) => { t.flip = 0; to(t, { mix: 1, duration: fast ? .6 : 1.05, ease: 'power3.inOut', delay: i * .07 }); to(t, { flip: 1, duration: fast ? .7 : 1.2, ease: 'power2.inOut', delay: .15 + i * .07, overwrite: false }); if (reduced) paint(t, word[i]); else gsap.delayedCall(.45 + i * .07, () => paint(t, word[i])); });
  }
  function home() { mode = 'idle'; tiles.forEach((t, i) => { gsap.killTweensOf(t); to(t, { mix: 0, duration: .8, ease: 'power3.inOut', delay: reduced ? 0 : i * .03 }); if (reduced) paint(t, null); else gsap.delayedCall(.5, () => mode === 'idle' && paint(t, null)); }); }

  applyColors(); light(T); tiles.forEach(t => paint(t, null)); resize();
  addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); cancelAnimationFrame(raf); running = false; });

  return {
    run(on) { if (reduced) return once(); if (on === running) return; running = on; if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf); },
    enter() { to(S, { intro: 1, duration: 1.7, ease: 'expo.out' }); },
    theme(name) {
      T = { ...THEMES[name] };
      for (const k in col) { const c = new Color(T[k]); to(col[k], { r: c.r, g: c.g, b: c.b, duration: .9, onUpdate: applyColors }); } if (reduced) applyColors();
      light(T); tiles.forEach(t => paint(t)); if (!reduced) S.vel += 7; once();
    },
    look(x, y) { S.px = x; S.py = y; },
    drag(d) { S.drag += d; S.vel = d * 28; if (reduced) once(); },
    // 0..1 kahani ka safar
    story(p) { S.story = Math.min(1, p * 5); if (!reduced) once(); },
    waiting() { mode = 'wait'; to(S, { speed: 1.5, power: 1.6, duration: .8 }); },
    code(word) { to(S, { speed: .1, power: 1.25, duration: 1.2 }); spell(word); },
    demo(word) { spell(word, { fast: true }); },
    idle() { to(S, { speed: .16, power: 1, lift: 0, duration: .8 }); home(); },
    win() { home(); if (!reduced) { gsap.timeline().to(S, { speed: 4, power: 3, lift: .16, duration: .7, ease: 'power2.in' }).to(S, { speed: .35, power: 1.5, lift: 0, duration: 1.8, ease: 'power3.out' }); } else { S.power = 1.5; once(); } },
    info: () => ({ ...renderer.info.render, ratio, mode })
  };
}
