// Raat ki sadak: barish aadmi ke peeche girti hai, sign code ke halat ke sath jalta bujhta hai. Koi 3D library nahi, sasta phone bhi chalaye.
const $ = id => document.getElementById(id), root = document.documentElement, scene = $('scene'), photo = scene.querySelector('.photo');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width:900px)');
const state = s => { root.dataset.state = s; want = s === 'win' ? 0 : s === 'code' ? .55 : 1; };
let want = 1, wet = 1;
for (const n of ['wait', 'code', 'win', 'idle']) document.addEventListener(`boss:${n}`, () => state(n));

// ---------- Barish ----------
const cv = $('rain'), g = cv.getContext('2d'), COLOR = { raat: '255,214,168', surkh: '235,226,228' };
let W = 0, H = 0, drops = [], rings = [], raf = 0, last = 0, seen = true;
const rnd = (a, b) => a + Math.random() * (b - a);
const drop = any => { const z = Math.random(); return { x: rnd(-.1, 1.05) * W, y: any ? rnd(-.1, 1) * H : -30, z, v: H * (.9 + z * 1.1), l: H * (.018 + z * .035), end: H * rnd(.52, 1) }; };
function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); if (!r.width) return;
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    drops = Array.from({ length: Math.round(Math.min(150, W * H / 2600)) }, () => drop(true)); rings = [];
}
function draw(dt) {
    const c = COLOR[root.dataset.theme] || COLOR.raat, road = root.dataset.theme === 'raat';
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; wet += (want - wet) * Math.min(1, dt * 1.4);
    const n = Math.round(drops.length * wet);
    for (let i = 0; i < drops.length; i++) {
        const p = drops[i]; p.y += p.v * dt; p.x += p.v * dt * .07;
        if (p.y > p.end) { if (road && i < n && rings.length < 40) rings.push({ x: p.x, y: p.end, t: 0, s: 3 + p.end / H * 9 }); drops[i] = drop(false); continue; }
        if (i >= n) continue;
        g.strokeStyle = `rgba(${c},${.1 + p.z * .26})`; g.lineWidth = .6 + p.z * .8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * .07, p.y - p.l); g.stroke();
    }
    rings = rings.filter(r => (r.t += dt * 2.6) < 1);
    g.lineWidth = 1; for (const r of rings) { g.strokeStyle = `rgba(${c},${.34 * (1 - r.t)})`; g.beginPath(); g.ellipse(r.x, r.y, r.s * r.t, r.s * r.t * .32, 0, 0, 7); g.stroke(); }
}
function tick(t) { raf = requestAnimationFrame(tick); const dt = Math.max(0, Math.min(.05, (t - last) / 1000 || 0)); last = t; if (W) draw(dt); move(dt); }
function run() { const go = seen && !document.hidden && !calm; if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; } }

// ---------- Halki gehrai: ungli, maus aur scroll ----------
let tx = 0, x = 0;
function move(dt) { x += (tx - x) * Math.min(1, dt * 5); photo.style.transform = `translate3d(${(x * -10).toFixed(2)}px,${(Math.min(scrollY, innerHeight) * .22).toFixed(1)}px,0) scale(1.035)`; }
addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; }, { passive: true });
new IntersectionObserver(e => { seen = e[0].isIntersecting; run(); }).observe(scene);
document.addEventListener('visibilitychange', run); new ResizeObserver(size).observe(cv); document.addEventListener('boss:theme', () => requestAnimationFrame(size)); wide.addEventListener('change', size);
size(); if (calm) draw(0); run();

// ---------- Chat: bot ke asli jawab ----------
const T = (ur, en) => (root.lang === 'en' ? en : ur), chat = $('chat'), keys = $('keys');
const FLAGS = [['🇵🇰', 'Pakistan', 'Turkey', 'Algeria'], ['🇹🇷', 'Tunisia', 'Turkey', 'Morocco'], ['🇯🇵', 'Japan', 'Bangladesh', 'South Korea'], ['🇧🇷', 'Portugal', 'Mexico', 'Brazil'], ['🇳🇴', 'Iceland', 'Norway', 'Denmark']], RIGHT = ['Pakistan', 'Turkey', 'Japan', 'Brazil', 'Norway'];
const DEMO = {
    '.certificate Ali | sleeping in every class': { img: 'certificate', w: 640, h: 453, text: '📜 *Certificate*, just for fun' },
    '.splitbill 4500 3': { text: '┌──[ 🧾 𝗦𝗣𝗟𝗜𝗧 ]\n│ Total: 4,500\n│ 👥 3 people\n│ Each pays *1,500*\n└──[ 🧾 ]──────── ✔' },
    '.flagquiz': { flag: true },
    '.birthdaycard Ali': { img: 'birthday', w: 560, h: 560, text: '🎂 *Happy birthday!*' },
    '.unit 5 marla sqft': { text: '┌──[ 📐 𝗖𝗢𝗡𝗩𝗘𝗥𝗧 ]\n│ 5 marla = *1,361.25 sqft*\n└──[ 📐 ]──────── ✔' }
};
let turn = 0, busy = false;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
// *mota* likhai WhatsApp ki tarah
const rich = (n, text) => { text.split(/(\*[^*\n]+\*)/).forEach(p => n.append(/^\*.+\*$/.test(p) ? el('b', '', p.slice(1, -1)) : p)); return n; };
const put = n => { chat.append(n); while (chat.children.length > 14) chat.firstChild.remove(); chat.scrollTo({ top: chat.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); return n; };
function ask(cmd, first) {
    if (busy) return; busy = true; put(el('div', 'msg me', cmd));
    const wait = el('div', 'msg bot dots'); wait.append(el('i'), el('i'), el('i')); setTimeout(() => put(wait), first ? 0 : 180);
    setTimeout(() => {
        wait.remove(); busy = false; const d = DEMO[cmd], m = el('div', 'msg bot');
        if (d.img) { const i = new Image(d.w, d.h); i.src = `/site/pics/${d.img}.webp`; i.alt = cmd; i.onload = () => { chat.scrollTop = chat.scrollHeight; }; m.append(i); }
        if (d.text) rich(m, d.text);
        if (d.flag) {
            const k = turn++ % FLAGS.length, [f, ...o] = FLAGS[k], row = el('div', 'pick'); rich(m, `🚩 *FLAG QUIZ*\n${f}  ${T('Yeh kis mulk ka jhanda hai?', 'Which country is this?')}`);
            o.forEach(c => { const b = el('button', '', c); b.type = 'button'; b.onclick = () => { row.querySelectorAll('button').forEach(z => { z.disabled = true; }); put(el('div', 'msg me', c)); setTimeout(() => put(rich(el('div', 'msg bot'), c === RIGHT[k] ? `🏆 ${T('Sahi jawab!', 'Correct!')} 🪙 *+60 coins*` : `❌ ${T('Nahi, yeh', 'No, it is')} *${RIGHT[k]}* ${T('hai', '')}`)), 420); }; row.append(b); }); m.append(row);
        }
        put(m);
    }, first ? 0 : 760);
}
Object.keys(DEMO).forEach(c => { const b = el('button', '', c.split(' ')[0]); b.type = 'button'; b.onclick = () => ask(c); keys.append(b); });
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); ask('.certificate Ali | sleeping in every class'); } }, { rootMargin: '0px 0px -20% 0px' }).observe(chat);
