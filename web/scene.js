import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createCrown } from './crown.js';
gsap.registerPlugin(ScrollTrigger);
const $ = id => document.getElementById(id), root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

(async () => {
  let crown = null, busy = null, stage = -1, visible = true;
  const steps = [...document.querySelectorAll('.step')];
  try { await Promise.race([document.fonts.load('800 80px Archivo'), new Promise(r => setTimeout(r, 1500))]); } catch {}
  try { crown = createCrown($('stage'), { reduced, theme: root.dataset.theme }); }
  catch (e) { root.classList.add('no-gl'); console.warn('3D band:', e.message); }
  window.__crown = crown;

  // Kahani: har qadam par tiles aur taj badalte hain. Asli code aya ho to demo usay nahi chherta.
  const act = n => {
    if (n === stage) return; stage = n; steps.forEach((s, i) => s.classList.toggle('on', i === Math.max(0, n)));
    if (!crown) return;
    if (n < 0) return busy ? crown.code(busy) : crown.idle();
    if (n === 0) crown.idle(); if (n === 1) crown.demo('BOSSMD26'); if (n === 2) crown.win();
  };
  ScrollTrigger.create({ trigger: '#story', start: 'top 55%', end: 'bottom bottom', onUpdate: t => { crown && crown.story(t.progress); act(t.progress < .34 ? 0 : t.progress < .7 ? 1 : 2); }, onLeaveBack: () => { crown && crown.story(0); act(-1); } });
  ScrollTrigger.create({ trigger: '.solid', start: 'top top', onToggle: t => { visible = !t.isActive; sync(); }, end: 'max' });
  gsap.to('.word', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#story', start: 'top 90%', end: 'top 30%', scrub: true } });
  if (!crown) return;

  const sync = () => crown.run(visible && !document.hidden);
  document.addEventListener('visibilitychange', sync); sync(); crown.enter();
  const on = (n, f) => document.addEventListener(`boss:${n}`, e => f(e.detail));
  on('theme', t => crown.theme(t)); on('wait', () => { busy = null; crown.waiting(); }); on('code', c => { busy = c; crown.code(c); }); on('win', () => { busy = null; crown.win(); }); on('idle', () => { busy = null; crown.idle(); });

  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => crown.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
  const g = $('grab'); let x = null;
  g.addEventListener('pointerdown', e => { x = e.clientX; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (x == null) return; crown.drag((e.clientX - x) * .009); x = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { x = null; });
})();
