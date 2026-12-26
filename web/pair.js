// Pairing form. 3D na chale to bhi yeh poora kaam karta hai.
import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/min';
const $ = id => document.getElementById(id);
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
  if (r.ok) { box.classList.add('ok'); h.classList.add('ok'); h.textContent = `${r.nice} theek hai`; if (r.country && r.country !== $('country').value) { $('country').value = r.country; dial(); } }
  else if (final) { box.classList.add('bad'); h.classList.add('bad'); h.textContent = r.empty ? 'Pehle apna WhatsApp number likhein.' : 'Yeh number poora nahi lag raha. Mulk aur hindse dekh lein.'; }
  else h.textContent = $('country').value === 'PK' ? '0307 likhein ya +92 307, dono chalte hain.' : 'Mulk chun kar apna number likhein.';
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
function fail(title, text, button = 'Dobara koshish karein', force = false) {
  $('fail-h').textContent = title; $('fail-p').textContent = text; $('again').textContent = button; $('again').dataset.force = force ? '1' : '';
  show('fail'); emit('idle');
}

async function ask(force) {
  stop(); const mine = run;
  $('waitnum').textContent = ''; show('wait'); emit('wait');
  const slow = setTimeout(() => { if (mine === run) $('waitnum').textContent = 'Server jaag raha hai, aik minute tak lag sakta hai.'; }, 9000);
  try {
    const r = await get(`/${force ? 'force-code' : 'code'}?number=${full.number}${refQ}`);
    if (mine !== run) return;
    const code = r.code || (r.data && r.data.code);
    if (r.ok && code) return ready(String(code).replace(/[^A-Z0-9]/gi, '').toUpperCase());
    if (r.status === 'already_connected') return fail('Yeh number pehle se jura hua hai', 'Bot chal raha hai. Dobara jorne se purana session khatam ho jayega aur naya code milega.', 'Dobara jorein', true);
    if (r.status === 'reconnecting') return watch(mine, true);
    fail('Code nahi mila', r.message || 'Thori der baad dobara koshish karein.');
  } catch { if (mine === run) fail('Server jawab nahi de raha', 'Shayad so raha hai. Aik minute baad dobara dabayein.'); }
  finally { clearTimeout(slow); }
}
function ready(code) {
  $('code').replaceChildren(...[...code].flatMap((ch, i) => { const b = document.createElement('b'); b.textContent = ch; return i === 4 ? [document.createElement('i'), b] : [b]; }));
  $('code').setAttribute('aria-label', [...code].join(' ')); $('code').dataset.code = code;
  $('codenum').textContent = full.nice; $('copy').textContent = 'Code copy karein';
  show('done'); emit('code', code); watch(run, false);
}
function watch(mine, back) {
  const end = Date.now() + (back ? 60000 : 150000); let linking = false;
  if (back) $('waitnum').textContent = 'Purana session mil gaya, bot wapas jur raha hai.';
  const tell = () => {
    if (mine !== run) return clearInterval(clock);
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    $('live').textContent = linking ? 'Code sahi hai, bot jur raha hai' : `Code ka intezar hai. ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} baqi`;
  };
  tell(); clock = setInterval(tell, 1000);
  const look = async () => {
    if (mine !== run) return;
    let d = null; try { d = (await get(`/pair-status?number=${full.number}`, 12000)).data; } catch {}
    if (mine !== run) return;
    if (d && d.isActive) { stop(); $('open').href = `https://wa.me/${full.number}`; show('win'); return emit('win'); }
    if (d) linking = !!d.linking;
    if (Date.now() > end || (d && !d.pending && !back)) { stop(); return fail(back ? 'Bot wapas nahi jur saka' : 'Code ka waqt khatam ho gaya', back ? 'Naya code le kar dobara jorein.' : 'Koi masla nahi, naya code le lein.', 'Naya code lein', back); }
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
  $('copy').textContent = 'Copy ho gaya';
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
swatches.forEach((b, i) => { b.addEventListener('click', () => theme(b.dataset.t, true)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = swatches[(i + d + 4) % 4]; n.focus(); theme(n.dataset.t, true); } }); });
theme(document.documentElement.dataset.theme, false);

const given = query.get('number'); if (given) { $('number').value = given; const r = hint(true); if (r.ok) { full = r; ask(false); } }
