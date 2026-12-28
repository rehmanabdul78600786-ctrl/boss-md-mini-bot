// Neeche ke chalte scenes: pinned safar (3 pics), commands ki patti, tah dar cards, aur har card ke andar zinda namoona.
const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (v, a, b) => clamp((v - a) / (b - a)), ease = t => 1 - (1 - t) ** 3;
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Safar ----------
const walk = $('walk'), shots = [...walk.querySelectorAll('.shot')], bgs = shots.map(s => s.querySelector('.bg')), dots = [...walk.querySelectorAll('.bar3 i')];
const NUMBER = '+92 307 1234567', CODE = 'BOSSMD26', talk = [...$('wtalk').children];
$('wcode').append(...[...CODE].map(c => Object.assign(document.createElement('b'), { textContent: c })));
const letters = [...$('wcode').children];
let p = 0, shown = -1;
function paint(v) {
    const t = v * 3; // har tasveer ka apna hissa
    bgs.forEach((b, i) => { const k = clamp(t - i + .25, 0, 1.4) / 1.4; b.style.transform = `scale(${1.32 - k * .3}) translateY(${(k - .5) * -5}%)`; });
    const a = ease(part(t, .9, 1.18)), b = ease(part(t, 1.9, 2.18));
    shots[1].style.clipPath = `polygon(${118 - a * 136}% 0,100% 0,100% 100%,${136 - a * 154}% 100%)`; // tirchha kata
    shots[2].style.clipPath = `inset(0 ${50 - b * 50}% 0 ${50 - b * 50}%)`;                          // darwaza khulta hai
    shots.forEach((s, i) => { s.style.visibility = (i === 1 && a === 0) || (i === 2 && b === 0) ? 'hidden' : 'visible'; });
    const n = Math.round(part(t, .12, .72) * NUMBER.length); if (n !== shown) { shown = n; $('wnum').textContent = NUMBER.slice(0, n); }
    letters.forEach((l, i) => l.classList.toggle('on', t > 1.16 + i * .06)); talk.forEach((m, i) => m.classList.toggle('on', t > 2.14 + i * .15));
    dots.forEach((d, i) => d.style.setProperty('--p', `${clamp(t - i) * 100}%`));
}

// ---------- Commands ki patti: scroll tez to patti bhi tez ----------
const rows = [...$('belt').children], base = ['song', 'sticker', 'tagall', 'explain', 'quotecard', 'hangman', 'antilink', 'video', 'bass', 'remind', 'duel', 'weather', 'grammar', 'sketch', 'welcome', 'raid', 'makeqr', 'robot', 'flagquiz', 'bosscard'];
rows.forEach((r, k) => { const l = k ? [...base].reverse() : base; r.append(...[...l, ...l].map(n => Object.assign(document.createElement('span'), { textContent: `.${n}` }))); });
let off = [0, 0], half = [1, 1], lastY = scrollY, push = 0;

// ---------- Cards aur unwaan ----------
const cards = [...document.querySelectorAll('.card')], pic = document.querySelector('.big img');
function layers() {
    const h = innerHeight;
    cards.forEach((c, i) => { const n = cards[i + 1]; if (!n) return; const k = clamp(1 - (n.getBoundingClientRect().top - h * .1) / (h * .75)); c.style.transform = `scale(${1 - k * .07})`; c.style.setProperty('--d', (k * .6).toFixed(2)); });
    if (pic) { const r = pic.getBoundingClientRect(); if (r.bottom > 0 && r.top < h) pic.style.setProperty('--y', `${((r.top + r.height / 2) / h - .5) * -7}%`); }
}
const measure = () => { half = rows.map(r => (r.scrollWidth + 28) / 2); };
let last = 0;
function frame(now) {
    requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, .05); last = now; if (document.hidden) return;
    const r = walk.getBoundingClientRect(), y = scrollY, h = innerHeight;
    if (r.bottom > -h && r.top < h) { const to = clamp(-r.top / (r.height - h)); p += (to - p) * Math.min(1, dt * 9); if (Math.abs(to - p) < .0004) p = to; paint(p); }
    push += ((y - lastY) * 14 - push) * Math.min(1, dt * 6); lastY = y;
    const b = $('belt').getBoundingClientRect();
    if (b.bottom > 0 && b.top < h) rows.forEach((row, i) => { const d = i ? 1 : -1; off[i] = (off[i] + d * (46 + Math.min(900, Math.abs(push))) * dt) % half[i]; row.style.transform = `translate3d(${off[i] > 0 ? off[i] - half[i] : off[i]}px,0,0)`; });
    layers();
}
if (calm) { paint(1); $('wnum').textContent = NUMBER; shots.forEach(s => { s.style.visibility = 'visible'; }); bgs.forEach(b => { b.style.transform = ''; }); }
else {
    root.classList.add('anim'); measure(); new ResizeObserver(measure).observe($('belt')); requestAnimationFrame(frame);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.solid>section:not(.stack) h2').forEach(n => io.observe(n));
}

// ---------- Zinda namoone: sirf jab samne hon ----------
const seen = new Map(), eye = new IntersectionObserver(es => es.forEach(e => { const s = seen.get(e.target); s.on = e.isIntersecting; if (s.on && !s.busy) loop(s); }), { threshold: .35 });
async function loop(s) { s.busy = true; while (s.on && !document.hidden) { await s.play(); if (calm) break; } s.busy = false; }
const show = (id, play) => { seen.set($(id), { play, on: false, busy: false }); eye.observe($(id)); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) seen.forEach(s => { if (s.on && !s.busy) loop(s); }); });

show('v1', async () => { const [a, b, c] = $('v1').children; if (calm) return; [a, b, c].forEach(n => n.classList.remove('on', 'gone')); await wait(500); a.classList.add('on'); await wait(900); b.classList.add('on'); await wait(1000); b.classList.add('gone'); await wait(320); c.classList.add('on'); await wait(2600); });
const ASK = [['.roman Where are you going?', 'Aap kahan ja rahe hain?'], ['.grammar she dont like apple', "She doesn't like apples."], ['.unit 2 kanal marla', '2 kanal = 40 marla']];
let askAt = 0;
const type = async (n, text, ms) => { for (let i = 1; i <= text.length; i++) { n.textContent = text.slice(0, i); await wait(ms); } };
show('v2', async () => { const [q, a] = $('v2').children, [x, y] = ASK[askAt++ % ASK.length]; if (calm) { q.textContent = x; a.textContent = y; return; } q.textContent = a.textContent = ''; await wait(350); await type(q, x, 34); await wait(550); await type(a, y, 38); await wait(2300); });
const BARS = 34, bars = $('v3').querySelector('.bars'); bars.append(...Array.from({ length: BARS }, () => document.createElement('i')));
const FX = [['.bass', (i, t) => .25 + .7 * Math.abs(Math.sin(t * 5 + i * .16)) * (1 - i / BARS * .75)], ['.robot', (i, t) => (Math.sin(t * 9 + Math.floor(i / 4) * 1.7) > 0 ? .8 : .22)], ['.slow', (i, t) => .3 + .4 * Math.sin(t * 1.5 + i * .22)], ['.fast', (i, t) => .15 + .75 * Math.abs(Math.sin(t * 15 + i * 1.3))]];
let fx = 0;
show('v3', async () => { const [name, f] = FX[fx++ % FX.length], from = performance.now(); $('fx').textContent = name; await new Promise(done => { const go = now => { const t = (now - from) / 1000; [...bars.children].forEach((b, i) => { b.style.transform = `scaleY(${clamp(f(i, t), .05).toFixed(3)})`; }); if (t < 2.4 && !calm && seen.get($('v3')).on) requestAnimationFrame(go); else done(); }; requestAnimationFrame(go); }); });
const board = $('v4').firstElementChild; board.append(...Array.from({ length: 9 }, () => document.createElement('i')));
const GAMES = [[[4, 0, 2, 6, 3, 5, 8, 1, 7]], [[0, 4, 8, 2, 6, 3, 7]], [[4, 1, 0, 8, 6, 3, 2]]], LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
let game = 0;
show('v4', async () => { const c = [...board.children]; c.forEach(n => { n.textContent = ''; n.className = ''; }); await wait(calm ? 0 : 400); const [moves] = GAMES[game++ % GAMES.length]; for (const [k, m] of moves.entries()) { c[m].textContent = k % 2 ? 'O' : 'X'; if (k % 2) c[m].className = 'o'; const w = LINES.find(l => l.every(i => c[i].textContent && c[i].textContent === c[m].textContent)); if (w) { w.forEach(i => c[i].classList.add('w')); break; } if (!calm) await wait(430); } await wait(calm ? 0 : 1900); });
