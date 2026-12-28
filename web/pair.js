// Pairing form. 3D na chale to bhi yeh poora kaam karta hai.
import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/min';
const $ = id => document.getElementById(id);
// Dono zabanein; server ka apna paigham (r.message) jaisa aye waisa
const T = (ur, en) => (document.documentElement.lang === 'en' ? en : ur);
const VIEWS = ['ask', 'wait', 'done', 'win', 'fail'];
const emit = (name, detail) => document.dispatchEvent(new CustomEvent(`boss:${name}`, { detail }));
let full = null, poll = null, clock = null, run = 0;

const query = new URLSearchParams(location.search);
const ref = (query.get('ref') || '').trim().toLowerCase(), refQ = /^[a-z0-9_-]{1,32}$/.test(ref) ? `&ref=${ref}` : '';

// ---------- Mulk ----------
const names = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
const list = getCountries().map(c => ({ c, n: (names && names.of(c)) || c, d: getCountryCallingCode(c) })).sort((a, b) => a.n.localeCompare(b.n));
const first = ['PK', 'IN', 'BD', 'SA', 'AE', 'GB'];
const option = x => new Option(`${x.n} (+${x.d})`, x.c);
$('country').append(...first.map(c => option(list.find(x => x.c === c))), Object.assign(document.createElement('option'), { disabled: true, textContent: '──────' }), ...list.filter(x => !first.includes(x.c)).map(option));
const ZONES = { 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Europe/London': 'GB', 'Asia/Muscat': 'OM', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Kuala_Lumpur': 'MY', 'Europe/Istanbul': 'TR', 'Asia/Kabul': 'AF', 'Asia/Jakarta': 'ID' };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
$('country').value = ZONES[zone] || 'PK';

function read() {
  const raw = $('number').value.trim(), home = $('country').value, digits = raw.replace(/\D/g, '');
  if (!digits) return { empty: true };
  const code = getCountryCallingCode(home);
  const p = parsePhoneNumberFromString(raw.startsWith('+') ? raw : digits.startsWith('00') ? `+${digits.slice(2)}` : raw, home);
  // "92307..." baghair + ke bhi samjho
  const q = !p?.isValid() && digits.startsWith(code) ? parsePhoneNumberFromString(`+${digits}`) : null;
  const best = p?.isValid() ? p : q?.isValid() ? q : null;
  return best ? { ok: true, number: best.number.slice(1), nice: best.formatInternational(), country: best.country } : { digits };
}
function hint(final) {
  const r = read(), h = $('hint'), box = $('phone');
  box.className = 'phone'; h.className = 'hint';
  if (r.ok) { box.classList.add('ok'); h.classList.add('ok'); h.textContent = T(`${r.nice} theek hai`, `${r.nice} looks right`); if (r.country && r.country !== $('country').value) { $('country').value = r.country; dial(); } }
  else if (final) { box.classList.add('bad'); h.classList.add('bad'); h.textContent = r.empty ? T('Pehle apna WhatsApp number likhein.', 'Enter your WhatsApp number first.') : T('Yeh number poora nahi lag raha. Mulk aur hindse dekh lein.', 'This number does not look complete. Check the country and digits.'); }
  else h.textContent = $('country').value === 'PK' ? T('0307 likhein ya +92 307, dono chalte hain.', 'Type 0307 or +92 307, both work.') : T('Mulk chun kar apna number likhein.', 'Pick your country, then type your number.');
  return r;
}
function dial() { $('dial').textContent = `+${getCountryCallingCode($('country').value)}`; $('number').placeholder = $('country').value === 'PK' ? '0307 1234567' : 'Phone number'; }
$('country').addEventListener('change', () => { dial(); hint(false); $('number').focus(); });
$('number').addEventListener('input', e => {
  const i = $('number');
  if (i.selectionStart === i.value.length && !(e.inputType || '').startsWith('delete')) i.value = new AsYouType($('country').value).input(i.value) || i.value;
  hint(false);
});
$('number').addEventListener('blur', () => { if ($('number').value) hint(true); });
dial();

// ---------- Halat ----------
function show(name) {
  VIEWS.forEach(v => { $(v).hidden = v !== name; });
  const head = $(`${name}-h`); if (head) head.focus({ preventScroll: true });
  if (name !== 'ask' && $('panel').getBoundingClientRect().bottom > innerHeight + 4) $('panel').scrollIntoView({ block: 'end' });
}
function stop() { clearTimeout(poll); clearInterval(clock); run += 1; }
async function get(path, ms = 75000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(path, { signal: ctl.signal, cache: 'no-store' });
    const body = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
    if (!body) throw new Error('asleep');
    return { ok: res.ok, status: res.status, ...body };
  } finally { clearTimeout(t); }
}
function fail(title, text, button = T('Dobara koshish karein', 'Try again'), force = false) {
  $('fail-h').textContent = title; $('fail-p').textContent = text; $('again').textContent = button; $('again').dataset.force = force ? '1' : '';
  show('fail'); emit('idle');
}

async function ask(force) {
  stop(); const mine = run;
  $('waitnum').textContent = ''; show('wait'); emit('wait');
  const slow = setTimeout(() => { if (mine === run) $('waitnum').textContent = T('Server jaag raha hai, aik minute tak lag sakta hai.', 'The server is waking up. This can take a minute.'); }, 9000);
  try {
    const r = await get(`/${force ? 'force-code' : 'code'}?number=${full.number}${refQ}`);
    if (mine !== run) return;
    const code = r.code || (r.data && r.data.code);
    if (r.ok && code) return ready(String(code).replace(/[^A-Z0-9]/gi, '').toUpperCase());
    if (r.status === 'already_connected') return fail(T('Yeh number pehle se jura hua hai', 'This number is already connected'), T('Bot chal raha hai. Dobara jorne se purana session khatam ho jayega aur naya code milega.', 'The bot is running. Connecting again ends the old session and gives you a new code.'), T('Dobara jorein', 'Connect again'), true);
    if (r.status === 'reconnecting') return watch(mine, true);
    fail(T('Code nahi mila', 'No code came'), r.message || T('Thori der baad dobara koshish karein.', 'Please try again in a little while.'));
  } catch { if (mine === run) fail(T('Server jawab nahi de raha', 'The server is not answering'), T('Shayad so raha hai. Aik minute baad dobara dabayein.', 'It may be asleep. Try again in a minute.')); }
  finally { clearTimeout(slow); }
}
function ready(code) {
  $('code').replaceChildren(...[...code].flatMap((ch, i) => { const b = document.createElement('b'); b.textContent = ch; b.style.setProperty('--i', i); return i === 4 ? [document.createElement('i'), b] : [b]; }));
  $('code').setAttribute('aria-label', [...code].join(' ')); $('code').dataset.code = code;
  $('codenum').textContent = full.nice; $('copy').textContent = T('Code copy karein', 'Copy code');
  show('done'); emit('code', code); watch(run, false);
}
function watch(mine, back) {
  const end = Date.now() + (back ? 60000 : 150000); let linking = false;
  if (back) $('waitnum').textContent = T('Purana session mil gaya, bot wapas jur raha hai.', 'Found your old session. The bot is reconnecting.');
  const tell = () => {
    if (mine !== run) return clearInterval(clock);
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    $('live').textContent = linking ? T('Code sahi hai, bot jur raha hai', 'Code accepted, the bot is connecting') : T(`Code ka intezar hai. ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} baqi`, `Waiting for the code. ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`);
  };
  tell(); clock = setInterval(tell, 1000);
  const look = async () => {
    if (mine !== run) return;
    let d = null; try { d = (await get(`/pair-status?number=${full.number}`, 12000)).data; } catch {}
    if (mine !== run) return;
    if (d && d.isActive) { stop(); $('open').href = `https://wa.me/${full.number}`; show('win'); return emit('win'); }
    if (d) linking = !!d.linking;
    if (Date.now() > end || (d && !d.pending && !back)) { stop(); return fail(back ? T('Bot wapas nahi jur saka', 'The bot could not reconnect') : T('Code ka waqt khatam ho gaya', 'The code has expired'), back ? T('Naya code le kar dobara jorein.', 'Get a new code and connect again.') : T('Koi masla nahi, naya code le lein.', 'No problem, just get a new one.'), T('Naya code lein', 'Get a new code'), back); }
    poll = setTimeout(look, document.hidden ? 5000 : 3000);
  };
  poll = setTimeout(look, 3000);
}
// WhatsApp se wapas aye to foran dekho
$('form').addEventListener('submit', e => { e.preventDefault(); const r = hint(true); if (!r.ok) return $('number').focus(); full = r; $('number').blur(); ask(false); });
$('redo').addEventListener('click', () => ask(true));
$('again').addEventListener('click', () => ask($('again').dataset.force === '1'));
const reset = clear => { stop(); if (clear) $('number').value = ''; show('ask'); hint(false); emit('idle'); $('number').focus(); };
$('edit').addEventListener('click', () => reset(false)); $('more').addEventListener('click', () => reset(true));
$('copy').addEventListener('click', async () => {
  const code = $('code').dataset.code;
  try { await navigator.clipboard.writeText(code); } catch { const t = document.createElement('textarea'); t.value = code; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('copy').textContent = T('Copy ho gaya', 'Copied');
});
$('totop').addEventListener('click', () => setTimeout(() => $('number').focus({ preventScroll: true }), 700));

// ---------- Rang ----------
const swatches = [...document.querySelectorAll('.themes button')];
function theme(t, save) {
  document.documentElement.dataset.theme = t;
  swatches.forEach(b => { const on = b.dataset.t === t; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (save) { try { localStorage.setItem('boss-theme', t); } catch {} emit('theme', t); }
}
swatches.forEach((b, i) => { b.addEventListener('click', () => theme(b.dataset.t, true)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = swatches[(i + d + swatches.length) % swatches.length]; n.focus(); theme(n.dataset.t, true); } }); });
theme(document.documentElement.dataset.theme, false);

const given = query.get('number'); if (given) { $('number').value = given; const r = hint(true); if (r.ok) { full = r; ask(false); } }

// ---------- Zaban ----------
const wa = text => `https://wa.me/923076411099?text=${encodeURIComponent(text)}`;
function words() {
  if (!$('ask').hidden) hint(false);
  $('copy').textContent = T('Code copy karein', 'Copy code'); $('again').textContent = T('Dobara koshish karein', 'Try again');
  $('biz').href = wa(T('Assalam o Alaikum, mujhe apne karobar ke liye WhatsApp bot chahiye. Mera kaam: ', 'Hello, I want a WhatsApp bot for my business. I sell: '));
  $('setup').href = wa(T('Assalam o Alaikum, mujhe BOSS MD ka setup chahiye.', 'Hello, I want the BOSS MD setup service.'));
  if (all) drawCommands();
}
document.addEventListener('boss:lang', words);

// ---------- Commands: asli list bot se ati hai ----------
const CATS = [['all', 'Sab', 'All'], ['download', 'Downloads', 'Downloads'], ['group', 'Group', 'Group'], ['ai', 'AI', 'AI'], ['audio', 'Awaz', 'Audio'], ['media', 'Photo', 'Photo'], ['tools', 'Tools', 'Tools'], ['fun', 'Khel', 'Fun'], ['bot', 'Bot', 'Bot']];
const START = ['song', 'video', 'tiktok', 'sticker', 'tagall', 'antilink', 'welcome', 'explain', 'grammar', 'quotecard', 'remind', 'guess'];
let all = null, cat = 'all', room = 12;
function drawCommands() {
  const q = $('q').value.trim().toLowerCase().replace(/^\./, '');
  const score = c => (c.n === q ? 0 : c.a.includes(q) ? 1 : c.n.startsWith(q) ? 2 : c.n.includes(q) || c.a.some(a => a.includes(q)) ? 3 : c.d.toLowerCase().includes(q) ? 4 : 9);
  let hit = all.list.filter(c => cat === 'all' || c.g === cat);
  if (q) hit = hit.map(c => [score(c), c]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  else if (cat === 'all') hit = [...START.map(n => hit.find(c => c.n === n)).filter(Boolean), ...hit.filter(c => !START.includes(c.n))];
  $('cats').replaceChildren(...CATS.map(([id, ur, en]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = T(ur, en); b.setAttribute('aria-pressed', id === cat); b.addEventListener('click', () => { cat = id; room = 12; drawCommands(); $('cats').querySelector('[aria-pressed=true]').focus(); }); return b; }));
  $('list').replaceChildren(...hit.slice(0, room).map(c => { const li = document.createElement('li'), k = document.createElement('code'), d = document.createElement('span'); k.textContent = all.prefix + c.n; d.textContent = c.d; li.append(k, d); return li; }));
  $('found').textContent = hit.length ? T(`${hit.length} commands`, `${hit.length} commands`) : T('Is naam ki koi command nahi. Koi aur lafz likhein.', 'No command matches that. Try another word.');
  $('moreCmds').hidden = hit.length <= room;
  $('count').textContent = T(`${all.total} commands, bilkul muft`, `${all.total} commands, free to use`);
}
$('q').addEventListener('input', () => { if (all) { room = 12; drawCommands(); } });
$('moreCmds').addEventListener('click', () => { room += 24; drawCommands(); });
get('/site/commands.json', 30000).then(r => { if (!Array.isArray(r.list)) throw new Error('khali'); all = r; drawCommands(); }).catch(() => { $('found').textContent = T('List abhi nahi khuli. WhatsApp par .menu likhein.', 'The list did not load. Type .menu on WhatsApp.'); });
words();
