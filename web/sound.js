// Awaz: raat ki barish aur dheemi dhun (hamari apni banayi hui), neon ki aahat, aur phone ki apni AI awaz jo har qadam batati hai.
// Browser pehle touch se pehle awaz nahi chalne deta, is liye pehle touch par shuru; button se band, aur pasand yaad rehti hai.
const btn = document.getElementById('sound'), root = document.documentElement, KEY = 'boss-sound', VOL = .34, LOOP = 26.6667;
let ctx, bus, music, loading, on = true, fresh = true, voices = [];
try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
const en = () => root.lang === 'en', live = () => on && ctx && ctx.state === 'running';
function label() { btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', en() ? (on ? 'Turn sound off' : 'Turn sound on') : (on ? 'Awaz band karein' : 'Awaz chalayein')); btn.classList.toggle('play', !!live()); }
const fade = (v, s = .6) => { if (bus) { const n = ctx.currentTime; bus.gain.cancelScheduledValues(n); bus.gain.setTargetAtTime(v, n, s / 3); } };
async function start() {
    if (!on) return;
    try {
        if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createGain(); bus.gain.value = 0; bus.connect(ctx.destination); ctx.onstatechange = label; }
        await ctx.resume();
        if (!music) {
            loading ||= fetch('/site/raat.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
            const buffer = await loading; if (!on || music) return label();
            music = ctx.createBufferSource(); music.buffer = buffer; music.loop = true; music.loopStart = .4; music.loopEnd = .4 + LOOP; music.connect(bus); music.start(0, .4);
        }
        fade(VOL, 2.4);
    } catch (e) { loading = null; console.warn('[awaz]', e.message); }
    label();
}
function stop() { fade(0, .3); if (ctx) setTimeout(() => { if (!on) ctx.suspend(); }, 400); if (window.speechSynthesis) speechSynthesis.cancel(); label(); }

// ---------- Chhoti awazein ----------
function tone(f, at, len, vol, type = 'sine') { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .05); }
const neon = i => { tone(118 + i * 3, i * .11, .16, .05, 'sawtooth'); tone(1400 + i * 130, i * .11, .09, .022, 'triangle'); };
const chime = () => [440, 554.4, 659.3, 880, 1108.7].forEach((f, i) => tone(f, i * .09, 1.5, .09));

// ---------- AI awaz: phone ki apni, koi server ya kharcha nahi ----------
const synth = window.speechSynthesis, load = () => { voices = synth ? synth.getVoices() : []; }; if (synth) { load(); synth.addEventListener?.('voiceschanged', load); }
const LINES = {
    hello: ['باس ایم ڈی منی میں خوش آمدید۔ اپنا نمبر لکھیں۔', 'Welcome to Boss M D Mini. Enter your number.'],
    code: ['آپ کا کوڈ تیار ہے۔ اسے واٹس ایپ میں لکھیں۔', 'Your code is ready. Type it in WhatsApp.'],
    win: ['بوٹ جڑ گیا۔ اب آپ باس ہیں۔', 'Bot connected. You are the Boss now.']
};
function say(key) {
    if (!synth || !on || document.hidden) return;
    const find = l => voices.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(l)), ur = !en() && find('ur'), v = ur || find('en-us') || find('en'); // Urdu awaz phone mein ho to Urdu, warna English
    const u = new SpeechSynthesisUtterance(LINES[key][ur ? 0 : 1]); u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; u.pitch = .72; u.rate = .95; u.volume = 1;
    u.onstart = () => fade(VOL * .35, .25); u.onend = u.onerror = () => { if (on) fade(VOL, 1.2); };
    synth.cancel(); synth.speak(u);
}

const first = e => { if (!fresh || btn.contains(e.target)) return; fresh = false; if (!on) return; start(); if (!root.dataset.state || root.dataset.state === 'idle') say('hello'); };
for (const n of ['pointerup', 'keydown']) addEventListener(n, first, { passive: true });
btn.addEventListener('click', () => { const was = fresh; fresh = false; on = was && on ? true : !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (on) { start(); say('hello'); } else stop(); });
document.addEventListener('boss:code', () => { if (live()) for (let i = 0; i < 8; i++) neon(i); say('code'); });
document.addEventListener('boss:win', () => { if (live()) chime(); say('win'); });
document.addEventListener('boss:lang', label);
document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) { ctx.suspend(); synth?.cancel(); } else ctx.resume(); });
label();
