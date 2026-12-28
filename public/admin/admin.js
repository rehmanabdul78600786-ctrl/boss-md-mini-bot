(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.Core;
  const POLL = 10000;
  const S = { csrf: null, version: null, users: [], events: [], server: null, skew: 0, okAt: 0, failed: false, byId: new Map(), shown: new Set(), news: null, q: '' };
  let ring = null, timer = null, stopped = true, viewKey = '', opener = null, picked = null, newsTimer = null;
  const now = () => Date.now() + S.skew;

  // ---------- DOM ----------
  const SVG = 'http://www.w3.org/2000/svg';
  function fill(el, attrs, kids) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(9).filter(x => x != null && x !== false));
    return el;
  }
  const h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  const s = (tag, attrs, ...kids) => fill(document.createElementNS(SVG, tag), attrs, kids);
  const icon = (name, cls = '') => s('svg', { class: `icon ${cls}`, 'aria-hidden': 'true' }, s('use', { href: `#i-${name}` }));
  const label = u => u.name || C.mask(u.number);
  const nameEl = (u, tag = 'span', cls = 'name') => h(tag, { class: cls, dir: 'auto' }, label(u));
  const status = u => h('span', { class: `status k-${u.status}` }, icon(u.status), C.STATUS[u.status]);
  const time = t => h('time', { datetime: new Date(t).toISOString(), title: C.dateTime(t), 'data-ago': t }, C.ago(t, now()));
  const when = t => t == null ? 'Maloom nahi' : C.dateTime(t);

  function reveal(u) {
    const text = () => S.shown.has(u.id) ? u.number : C.mask(u.number);
    const say = () => S.shown.has(u.id) ? `Number ${u.number}, chhupao` : `Number ${C.mask(u.number)}, poora dikhao`;
    const b = h('button', { type: 'button', class: 'reveal', 'data-key': `n-${u.id}`, 'aria-label': say(), onclick(e) {
      e.stopPropagation();
      S.shown.has(u.id) ? S.shown.delete(u.id) : S.shown.add(u.id);
      b.textContent = text(); b.setAttribute('aria-label', say());
    } }, text());
    return b;
  }
  let toastTimer;
  function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3500); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Link copy ho gaya'); }
    catch (_) { toast('Copy nahi hua. Link ko dabaye rakh kar copy karein.'); }
  }

  // ---------- Server se baat ----------
  async function call(path, { method = 'GET', body, timeout = 75000 } = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
    try {
      const res = await fetch(`/admin/api${path}`, {
        method, signal: ctl.signal, cache: 'no-store', credentials: 'same-origin',
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(S.csrf ? { 'X-CSRF-Token': S.csrf } : {}) },
        body: body ? JSON.stringify(body) : undefined
      });
      const json = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
      if (!json) throw Object.assign(new Error('Server jaag raha hai'), { asleep: true });
      if (!res.ok) throw Object.assign(new Error(json.message || 'Kaam nahi hua'), { status: res.status, body: json });
      return json;
    } finally { clearTimeout(t); }
  }

  async function refresh() {
    clearTimeout(timer);
    if (stopped) return;
    try {
      const d = await call(`/state?v=${encodeURIComponent(S.version || '')}`, { timeout: S.okAt ? 20000 : 75000 });
      if (stopped) return;
      S.server = d.server; S.skew = d.server.now - Date.now(); S.okAt = Date.now(); S.failed = false;
      if (d.users) take(d);
      S.version = d.version;
      paint(!!d.users);
    } catch (e) {
      if (e.status === 401) return showLogin('Login ka waqt khatam ho gaya. Dobara login karein.');
      S.failed = true; paint(false);
    }
    schedule();
  }
  function schedule() { clearTimeout(timer); if (!stopped && !document.hidden) timer = setTimeout(refresh, S.failed ? 5000 : POLL); }
  document.addEventListener('visibilitychange', () => { if (!stopped) document.hidden ? clearTimeout(timer) : refresh(); });

  function take(d) {
    const seen = new Set(S.events.map(e => e.id)), had = S.version != null;
    S.users = d.users; S.events = d.events; S.byId = new Map(d.users.map(u => [u.id, u]));
    if (!had) return;
    const fresh = d.events.filter(e => !seen.has(e.id));
    if (fresh.length) {
      const e = fresh[fresh.length - 1], u = S.byId.get(e.user);
      S.news = fresh.length > 1 ? `${fresh.length} nayi tabdeeliyan` : u ? `${label(u)} ${VERB[e.type]}` : null;
      clearTimeout(newsTimer);
      newsTimer = setTimeout(() => { S.news = null; core(); }, 6000);
    }
  }

  // ---------- Login ----------
  function showLogin(message) {
    stopped = true; clearTimeout(timer);
    Object.assign(S, { csrf: null, version: null, users: [], events: [], server: null, okAt: 0, failed: false, news: null, q: '', bot: null, botAt: 0, botErr: null });
    S.shown.clear(); S.byId.clear(); ring = null; viewKey = '';
    for (const d of [$('detail'), $('confirm')]) { if (d.open) d.close(); d.replaceChildren(); }
    $('view').replaceChildren(); $('app').hidden = true;
    const err = h('p', { class: 'err', role: 'alert', id: 'login-err' }, message || '');
    const input = h('input', { class: 'field', id: 'pw', type: 'password', autocomplete: 'current-password', required: true, 'aria-describedby': 'login-err' });
    const btn = h('button', { class: 'btn main', type: 'submit' }, 'Login karein');
    let lock;
    const locked = secs => {
      const end = Date.now() + secs * 1000; clearInterval(lock); btn.disabled = true;
      const tick = () => {
        const left = Math.ceil((end - Date.now()) / 1000);
        if (left <= 0) { clearInterval(lock); btn.disabled = false; err.textContent = 'Ab dobara koshish kar sakte hain.'; return; }
        err.textContent = `5 dafa password ghalat hua. ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} baad dobara koshish karein.`;
      };
      tick(); lock = setInterval(tick, 1000);
    };
    const form = h('form', { onsubmit: async e => {
      e.preventDefault(); btn.disabled = true; btn.textContent = 'Login ho raha hai'; err.textContent = '';
      let wait = 0;
      try {
        S.csrf = (await call('/login', { method: 'POST', body: { password: input.value } })).csrf;
        return enter();
      } catch (x) {
        if (x.body && x.body.code === 'locked') wait = x.body.retryAfter;
        err.textContent = x.status ? x.message : 'Server jawab nahi de raha. Shayad so raha hai, aik minute baad dobara dabayein.';
      }
      btn.textContent = 'Login karein'; btn.disabled = false; input.select();
      if (wait) locked(wait);
    } }, h('label', { for: 'pw' }, 'Admin password'), input, err, btn);
    $('gate').hidden = false;
    $('gate').replaceChildren(h('main', { class: 'login' }, h('h1', {}, 'Boss Control'), h('p', { class: 'dim' }, 'Dekhein kaun jura, kaun online hai aur kaun gaya.'), form));
    input.focus();
  }
  function enter() {
    stopped = false; $('gate').hidden = true; $('gate').replaceChildren(); $('app').hidden = false;
    route(); refresh();
  }
  async function logout() {
    try { await call('/logout', { method: 'POST' }); showLogin('Logout ho gaya.'); }
    catch (e) { e.status === 401 ? showLogin() : toast('Logout nahi hua. Dobara dabayein.'); }
  }

  // ---------- Screens ----------
  const TABS = [['', 'Overview', 'overview'], ['users', 'Users', 'users'], ['bot', 'Bot', 'bot'], ['ref', 'Ref', 'ref'], ['server', 'Server', 'server']];
  const VERB = { joined: 'jura', reconnected: 'wapas online', disconnected: 'offline hua', logged_out: 'chala gaya' };
  function where() {
    const [p, qs] = location.hash.replace(/^#\/?/, '').split('?');
    const parts = p.split('/'), opt = new URLSearchParams(qs || '');
    const user = parts[0] === 'u' ? parts[1] : null;
    const tab = user ? (opt.get('from') || 'users') : parts[0];
    return { tab: TABS.some(t => t[0] === tab) ? tab : '', user, filter: C.FILTERS[opt.get('f')] ? opt.get('f') : 'all', sort: opt.get('s') || 'joined' };
  }
  const usersHash = (f, so) => { const p = new URLSearchParams(); if (f !== 'all') p.set('f', f); if (so !== 'joined') p.set('s', so); return `#/users${String(p) ? `?${p}` : ''}`; };
  function userHash(id) { const w = where(), p = new URLSearchParams(); p.set('from', w.tab); if (w.filter !== 'all') p.set('f', w.filter); if (w.sort !== 'joined') p.set('s', w.sort); return `#/u/${id}?${p}`; }
  const backHash = () => { const w = where(); return w.tab === 'users' ? usersHash(w.filter, w.sort) : `#/${w.tab}`; };

  function route() {
    const w = where();
    $('nav').replaceChildren(...TABS.map(([p, name, i]) => h('a', { href: `#/${p}`, 'aria-current': w.tab === p && 'page' }, icon(i), name)));
    document.title = `${TABS.find(t => t[0] === w.tab)[1]} | Boss Control`;
    const key = `${w.tab}|${w.filter}|${w.sort}`, tabChanged = key.split('|')[0] !== viewKey.split('|')[0];
    if (key !== viewKey) { viewKey = key; render(true); if (tabChanged) scrollTo(0, 0); }
    detail(w.user);
  }
  addEventListener('hashchange', () => { if (!stopped) route(); });

  function paint(changed) {
    document.body.classList.toggle('old', S.failed && !!S.okAt);
    notice(); ticks();
    if (!S.okAt || changed || !$('view').firstChild || $('view').firstChild.dataset.wait) { render(false); detail(where().user); }
    else if (where().tab === 'server') render(false);
    if (where().tab === 'bot') loadBot();
  }
  function ticks() {
    const f = $('fresh'), secs = Math.floor((Date.now() - S.okAt) / 1000);
    f.textContent = !S.okAt ? 'Data aa raha hai' : S.failed ? `Aakhri update ${C.ago(S.okAt, Date.now())}` : secs < 15 ? 'Live' : `Update ${secs} second pehle`;
    f.className = S.failed ? 'fresh late' : 'fresh';
    document.querySelectorAll('[data-ago]').forEach(e => { e.textContent = C.ago(+e.dataset.ago, now()); });
    document.querySelectorAll('[data-span]').forEach(e => { e.textContent = C.span(now() - e.dataset.span); });
  }
  setInterval(() => { if (!stopped && !document.hidden) ticks(); }, 5000);

  function notice() {
    let text = null, retry = false;
    const v = S.server;
    if (S.failed) { retry = true; text = S.okAt ? 'Server jawab nahi de raha. Shayad so raha hai ya restart ho raha hai. Neeche purana data hai, hum khud dobara koshish kar rahe hain.' : 'Server so raha hai. Jagne mein aik minute tak lag sakta hai, hum khud dobara koshish kar rahe hain.'; }
    else if (v && !v.ready) text = 'GitHub se purani history abhi nahi aayi. Neeche ki ginti adhoori hai, load hote hi khud theek ho jayegi.';
    else if (v && v.saveError) text = 'GitHub par history save nahi ho rahi. Server restart hua to nayi tabdeeliyan ja sakti hain. Wajah Server screen par hai.';
    const key = text || '';
    if ($('notice').dataset.key === key) return;
    $('notice').dataset.key = key;
    $('notice').replaceChildren(...(text ? [h('div', { class: 'alert' }, icon('alert'), h('div', {}, h('p', {}, text), retry && h('button', { class: 'btn', type: 'button', onclick: refresh }, 'Abhi dobara koshish karein')))] : []));
  }

  function render(navigated) {
    const view = $('view'), w = where();
    if (!S.okAt) return view.replaceChildren(h('div', { 'data-wait': '1', 'aria-busy': 'true' }, h('p', { class: 'sr' }, 'Data aa raha hai'), ...skeleton(w.tab)));
    // Update par focus aur likha hua text apni jagah rahe.
    const f = document.activeElement, key = view.contains(f) ? f.dataset.key : null, sel = key && f.selectionStart;
    if (w.tab === '' ) overview(view);
    else { ring = null; view.replaceChildren(w.tab === 'users' ? users(w) : w.tab === 'ref' ? refs() : w.tab === 'bot' ? bot() : server()); }
    if (key) { const e = view.querySelector(`[data-key="${CSS.escape(key)}"]`); if (e) { e.focus({ preventScroll: true }); if (sel != null && e.setSelectionRange) try { e.setSelectionRange(sel, sel); } catch (_) {} } }
    else if (navigated && !$('detail').open) view.focus({ preventScroll: true });
  }
  function skeleton(tab) {
    const box = (hh, cls = '') => { const e = h('div', { class: `skel ${cls}` }); e.style.height = hh; return e; };
    if (tab === '') { const r = h('div', { class: 'ringbox skel r' }); return [h('div', { class: 'over' }, h('div', { class: 'live' }, r), box('84px', 'facts'), h('div', { class: 'joins' }, box('190px')), h('div', { class: 'now' }, box('240px')))]; }
    return Array.from({ length: 6 }, () => { const e = box('84px'); e.style.marginBottom = '8px'; return e; });
  }

  // ---- Overview
  function overview(view) {
    const o = C.overview(S.users, now());
    if (!view.querySelector('.over') || !ring) {
      const canvas = h('canvas', { role: 'img', id: 'ring' });
      view.replaceChildren(h('div', { class: 'over' },
        h('h1', { class: 'sr' }, 'Overview'),
        h('section', { class: 'live', 'aria-label': 'Abhi online' }, h('div', { class: 'ringbox' }, canvas, h('div', { class: 'core', id: 'core' }))),
        h('div', { class: 'facts', id: 'facts' }), h('section', { class: 'now', id: 'now' }), h('section', { class: 'joins', id: 'joins' })));
      picked = null;
      ring = createRing(canvas, id => { picked = id; core(); });
      ring.layout();
    }
    ring.set(S.users);
    $('ring').setAttribute('aria-label', `${o.total} users mein se ${o.online} online`);
    core();
    const fact = (n, t, href) => h('a', { href, 'data-key': `f-${t}` }, h('span', { class: 'num' }, String(n)), h('span', {}, t));
    $('facts').replaceChildren(fact(o.total, 'kul users', '#/users'), fact(o.joinedToday, 'aaj naye', '#/users?f=today'), fact(o.left, '7 din mein gaye', '#/users?f=left&s=active'));
    $('joins').replaceChildren(...chart(o).filter(Boolean));
    const ev = S.events.slice(wide.matches ? -30 : -8).reverse();
    $('now').replaceChildren(h('div', { class: 'head' }, h('h2', {}, 'Live activity')), ev.length
      ? h('ul', { class: 'feed' }, ev.map(e => { const u = S.byId.get(e.user); return u && h('li', {}, h('a', { href: userHash(u.id), 'data-key': `e-${e.id}` }, icon(e.type, `k-${e.type}`), h('div', {}, nameEl(u, 'b', ''), ` ${VERB[e.type]}`, extra(e)), time(e.at))); }))
      : h('p', { class: 'dim' }, o.total ? 'Abhi koi nayi tabdeeli nahi. Koi jure ya jaye to yahan dikhega.' : 'Pehla user jurega to yahan dikhega.'));
  }
  function extra(e) {
    const t = e.repaired ? 'Dobara pair hua' : e.ref ? `${e.ref} ke link se` : e.reason ? C.reason(e.reason) : null;
    return t && h('small', {}, t);
  }
  function core() {
    const el = $('core'); if (!el) return;
    const u = picked && S.byId.get(picked), n = S.users.filter(x => x.status === 'online').length;
    el.classList.toggle('lots', n > 999);
    if (u) return el.replaceChildren(nameEl(u, 'span', 'who'), status(u), h('a', { class: 'btn', href: userHash(u.id), 'data-key': 'pick' }, 'Detail dekhein'));
    if (ring) ring.clear();
    if (!S.users.length) return el.replaceChildren(h('span', { class: 'num' }, '0'), h('span', { class: 'say dim' }, 'Abhi koi nahi jura'), h('button', { class: 'btn', type: 'button', onclick: () => copy(`${location.origin}/`) }, 'Link copy karein'));
    el.replaceChildren(h('span', { class: 'num' }, String(n)), n ? h('span', { class: 'on' }, icon('online'), 'online') : h('span', { class: 'dim' }, 'Koi online nahi'), h('span', { class: 'say', dir: 'auto', 'aria-live': 'polite' }, S.news || ''));
  }

  function chart(o) {
    const sum = o.days.reduce((a, d) => a + d.count, 0);
    const head = h('div', { class: 'head' }, h('h2', {}, '30 din ke naye users'), h('span', { class: 'dim' }, `${sum} kul`));
    const note = o.unknown ? h('p', { class: 'dim' }, `${o.unknown} purane users ki tareekh maloom nahi, woh is mein shamil nahi.`) : null;
    if (!sum) return [head, h('p', { class: 'dim' }, '30 din mein koi naya user record nahi hua.'), note];
    const box = h('div', { class: 'chart' }), svg = s('svg', { role: 'img', tabindex: '0', 'data-key': 'chart', 'aria-label': `30 din mein ${sum} naye users. Din badalne ke liye left aur right dabayein.` });
    const tip = h('div', { class: 'tip', hidden: true });
    box.append(svg, tip);
    const top = Math.max(...o.days.map(d => d.count)), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000].find(x => x * 3 >= top) || top, max = Math.max(step, Math.ceil(top / step) * step);
    let bars = [], hot = -1, geo = null;
    function show(i) {
      if (hot >= 0 && bars[hot]) bars[hot].classList.remove('hot');
      hot = i; tip.hidden = i < 0; if (i < 0) return;
      if (bars[i]) bars[i].classList.add('hot');
      tip.replaceChildren(h('b', {}, `${o.days[i].count} naye`), C.shortDay(o.days[i].key));
      tip.style.left = `${Math.min(geo.W - 48, Math.max(48, geo.x(i) + geo.bw / 2))}px`;
    }
    function draw() {
      const W = box.clientWidth, H = svg.clientHeight; if (!W || !H) return;
      const L = 28, B = 24, T = 10, slot = (W - L) / 30, bw = Math.min(18, slot - 2), y = v => T + (H - B - T) * (1 - v / max);
      geo = { W, bw, slot, L, x: i => L + i * slot + (slot - bw) / 2 };
      const out = []; bars = [];
      for (let v = 0; v <= max; v += step) out.push(s('line', { class: 'grid', x1: L, x2: W, y1: y(v), y2: y(v) }), s('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
      o.days.forEach((d, i) => {
        if (d.count) { const x = geo.x(i), t = y(d.count), b = y(0), r = Math.min(4, bw / 2, b - t); bars[i] = s('path', { class: 'bar-m', d: `M${x},${b}V${t + r}q0,${-r} ${r},${-r}H${x + bw - r}q${r},0 ${r},${r}V${b}Z` }); out.push(bars[i]); }
        if (i % 7 === 1) out.push(s('text', { x: i === 29 ? W : geo.x(i) + bw / 2, y: H - 4, 'text-anchor': i === 29 ? 'end' : 'middle' }, C.shortDay(d.key)));
      });
      svg.replaceChildren(...out); if (hot >= 0) show(hot);
    }
    const at = e => { const b = svg.getBoundingClientRect(); show(Math.max(0, Math.min(29, Math.floor((e.clientX - b.left - geo.L) / geo.slot)))); };
    svg.addEventListener('pointermove', at); svg.addEventListener('pointerdown', at);
    svg.addEventListener('pointerleave', () => show(-1)); svg.addEventListener('blur', () => show(-1));
    svg.addEventListener('focus', () => { if (hot < 0 && geo && svg.matches(':focus-visible')) show(29); });
    svg.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(Math.max(0, Math.min(29, (hot < 0 ? 29 : hot) + d))); } });
    new ResizeObserver(draw).observe(box);
    const table = h('details', {}, h('summary', {}, 'Din ke hisaab se list'), h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Din'), h('th', { scope: 'col' }, 'Naye users'))), h('tbody', {}, [...o.days].reverse().filter(d => d.count).map(d => h('tr', {}, h('td', {}, C.shortDay(d.key)), h('td', {}, String(d.count)))))));
    const openBefore = $('joins') && $('joins').querySelector('details[open]'); if (openBefore) table.open = true;
    return [head, box, note, table];
  }

  // ---- Users
  const wide = matchMedia('(min-width: 900px)');
  wide.addEventListener('change', () => { if (!stopped && where().tab === 'users') render(false); });
  function users(w) {
    const count = f => S.users.filter(u => C.FILTERS[f](u, now())).length;
    const body = h('div', { id: 'list' });
    const search = h('input', { class: 'field', type: 'search', 'data-key': 'search', placeholder: 'Naam, number ya ref', 'aria-label': 'Users mein dhoondein', autocomplete: 'off', value: S.q, oninput() { S.q = search.value; fillList(); } });
    const csvBtn = h('button', { class: 'btn', type: 'button', 'data-key': 'csv', onclick: () => {
      const rows = C.list(S.users, { ...w, q: S.q }, now());
      const url = URL.createObjectURL(new Blob([C.csv(rows)], { type: 'text/csv;charset=utf-8' }));
      const a = h('a', { href: url, download: `boss-users-${C.dayKey(now())}.csv` }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000); toast(`${rows.length} users ki CSV ban gayi`);
    } }, icon('download'), 'CSV');
    const sort = h('select', { class: 'field', 'data-key': 'sort', 'aria-label': 'Tarteeb', onchange: () => { location.hash = usersHash(w.filter, sort.value); } },
      [['joined', 'Naye pehle'], ['active', 'Haal mein active'], ['name', 'Naam se'], ['pairs', 'Zyada dafa pair']].map(([v, t]) => h('option', { value: v, selected: v === w.sort }, t)));
    function fillList() {
      const rows = C.list(S.users, { ...w, q: S.q }, now());
      csvBtn.disabled = !rows.length;
      if (!S.users.length) return body.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'Abhi koi user nahi'), h('p', { class: 'dim' }, 'Pairing link kisi ko bhejein. Jaise hi woh bot jorega, yahan aa jayega.'), h('button', { class: 'btn main', type: 'button', onclick: () => copy(`${location.origin}/`) }, 'Pairing link copy karein')));
      if (!rows.length) return body.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'Is mein koi user nahi'), h('p', { class: 'dim' }, S.q ? `"${S.q}" se kuch nahi mila.` : 'Is filter mein abhi koi nahi.'), h('button', { class: 'btn', type: 'button', onclick: () => { S.q = ''; w.filter === 'all' ? render(false) : location.hash = usersHash('all', w.sort); } }, 'Sab users dikhayein')));
      body.replaceChildren(wide.matches ? table(rows) : cards(rows));
    }
    fillList();
    return h('div', {}, h('h1', {}, 'Users'), h('div', { class: 'tools' },
      h('div', { class: 'search' }, icon('search'), search),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter' }, [['all', 'Sab'], ['online', 'Online'], ['offline', 'Offline'], ['logged_out', 'Logged out'], ['today', 'Aaj naye'], ['left', '7 din mein gaye']].map(([f, t]) =>
        h('button', { type: 'button', 'data-key': `c-${f}`, 'aria-pressed': String(w.filter === f), onclick: () => { location.hash = usersHash(f, w.sort); } }, `${t} ${count(f)}`))),
      h('div', { class: 'row2' }, h('label', {}, sort), csvBtn)), body);
  }
  const joined = u => u.firstJoin == null ? 'Join: maloom nahi' : ['Jura ', time(u.firstJoin)];
  const cards = rows => h('ul', { class: 'cards' }, rows.map(u => h('li', {},
    h('div', { class: 'top' }, h('a', { href: userHash(u.id), 'data-key': `u-${u.id}` }, nameEl(u)), status(u)),
    h('div', { class: 'meta' }, reveal(u), h('span', {}, joined(u))))));
  const table = rows => h('table', { class: 'table' },
    h('thead', {}, h('tr', {}, ['Naam', 'Number', 'Status', 'Pehli dafa jura', 'Aakhri connect', 'Ref'].map(t => h('th', { scope: 'col' }, t)))),
    h('tbody', {}, rows.map(u => h('tr', { onclick: e => { if (!e.target.closest('a,button')) location.hash = userHash(u.id); } },
      h('td', {}, h('a', { href: userHash(u.id), 'data-key': `u-${u.id}` }, nameEl(u))), h('td', {}, reveal(u)), h('td', {}, status(u)),
      h('td', {}, u.firstJoin == null ? h('span', { class: 'dim' }, 'Maloom nahi') : time(u.firstJoin)), h('td', {}, u.lastConnect == null ? h('span', { class: 'dim' }, 'Maloom nahi') : time(u.lastConnect)), h('td', {}, u.ref || h('span', { class: 'dim' }, u.firstJoin == null ? 'Maloom nahi' : 'Seedha'))))));

  // ---- Detail
  function detail(id) {
    const d = $('detail');
    if (!id) { if (d.open) d.close(); return; }
    if (!S.okAt) return;
    const u = S.byId.get(id);
    if (!u) { if (d.open) d.close(); toast('Yeh user list mein nahi hai'); location.replace(backHash()); return; }
    const scroll = d.querySelector('.in') ? d.querySelector('.in').scrollTop : 0, f = d.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const ev = S.events.filter(e => e.user === id).reverse();
    const row = (t, ...v) => h('div', {}, h('dt', {}, t), h('dd', {}, ...v));
    d.replaceChildren(
      h('header', {}, h('h2', { id: 'detail-title', dir: 'auto' }, label(u)), h('button', { class: 'x', type: 'button', 'data-key': 'x', 'aria-label': 'Band karein', onclick: () => d.close() }, icon('close'))),
      h('div', { class: 'in' }, status(u),
        h('dl', { class: 'rows' },
          row('Number', reveal(u)),
          u.since && row('Kitni dair se online', h('span', { 'data-span': u.since }, C.span(now() - u.since))),
          row('Pehli dafa jura', when(u.firstJoin)), row('Aakhri connect', when(u.lastConnect)),
          u.lastDisconnect && row('Aakhri disconnect', C.dateTime(u.lastDisconnect), h('small', {}, C.reason(u.lastReason))),
          row('Kitni dafa pair hua', u.pairCount ? String(u.pairCount) : 'Maloom nahi'),
          row('Kis link se aya', u.ref || (u.firstJoin == null ? 'Maloom nahi' : 'Seedha, bina ref ke'))),
        h('h2', {}, 'Timeline'),
        ev.length ? h('ol', { class: 'feed' }, ev.map(e => h('li', { class: 'line' }, icon(e.type, `k-${e.type}`), h('div', {}, { joined: 'Pehli dafa jura', reconnected: 'Wapas online', disconnected: 'Offline hua', logged_out: 'Logout hua' }[e.type], extra(e)), h('time', { datetime: new Date(e.at).toISOString() }, C.dateTime(e.at)))))
          : h('p', { class: 'dim' }, 'Is user ki koi history record nahi. Dashboard lagne se pehle ki baatein save nahi thin.')),
      ...(u.status === 'logged_out' ? [] : [h('footer', {}, h('button', { class: 'btn bad', type: 'button', 'data-key': 'dc', onclick: () => ask(u) }, 'Disconnect karein'))]));
    if (!d.open) { opener = document.activeElement && document.activeElement.dataset.key; d.showModal(); }
    else { d.querySelector('.in').scrollTop = scroll; const e = f && d.querySelector(`[data-key="${CSS.escape(f)}"]`); if (e) e.focus(); }
  }
  $('detail').addEventListener('close', () => {
    if (!where().user || stopped) return;
    location.hash = backHash();
    const e = opener && $('view').querySelector(`[data-key="${CSS.escape(opener)}"]`); if (e) e.focus({ preventScroll: true });
  });
  for (const d of [$('detail'), $('confirm')]) d.addEventListener('click', e => { if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } });

  function ask(u) {
    const d = $('confirm');
    const yes = h('button', { class: 'btn bad', type: 'button', onclick: async () => {
      yes.disabled = no.disabled = true; yes.textContent = 'Ho raha hai';
      try { await call(`/users/${u.id}/disconnect`, { method: 'POST', timeout: 45000 }); d.close(); toast(`${label(u)} disconnect ho gaya`); }
      catch (e) { if (e.status === 401) return showLogin('Login ka waqt khatam ho gaya. Dobara login karein.'); d.close(); toast(e.status ? e.message : 'Server ne jawab nahi diya. Status dekh kar dobara koshish karein.'); }
      refresh();
    } }, 'Disconnect karein');
    const no = h('button', { class: 'btn', type: 'button', autofocus: true, onclick: () => d.close() }, 'Rehne dein');
    d.replaceChildren(h('h2', { id: 'ask-title', dir: 'auto' }, `${label(u)} ko disconnect karein?`), h('p', {}, 'Is ka bot band ho jayega aur session delete ho jayega. Wapas aane ke liye isay dobara pair karna parega.'), h('div', {}, no, yes));
    d.showModal();
  }

  // ---- Ref
  let refName = '';
  function refs() {
    const rows = C.refs(S.users), total = S.users.length || 1;
    const link = () => `${location.origin}/?ref=${refName || 'ali'}`;
    const out = h('p', { class: 'out' }, link()), err = h('p', { class: 'err', role: 'alert' });
    const btn = h('button', { class: 'btn main', type: 'button', 'data-key': 'ref-copy', onclick: () => copy(link()) }, 'Link copy karein'); btn.disabled = !refName;
    const input = h('input', { class: 'field', id: 'ref-in', 'data-key': 'ref-in', autocomplete: 'off', autocapitalize: 'none', maxlength: '32', placeholder: 'ali', value: refName, oninput() {
      const v = input.value.trim().toLowerCase(), ok = /^[a-z0-9_-]{0,32}$/.test(v);
      err.textContent = ok ? '' : 'Sirf English harf, number, - aur _ likhein, space nahi.'; refName = ok ? v : ''; btn.disabled = !refName; out.textContent = link();
    } });
    return h('div', { class: 'two' }, h('section', {}, h('h1', {}, 'Ref'), h('p', { class: 'dim' }, 'Kis ke link se kitne log aye.'),
      rows.length ? h('ul', { class: 'refs' }, rows.map(r => h('li', {}, h('div', { class: 'top' }, h('b', {}, r.ref || (r.key === 'direct' ? 'Seedha, bina ref ke' : 'Maloom nahi (purane users)')), h('span', {}, h('span', { class: 'num' }, String(r.count)), h('span', { class: 'dim' }, ` (${r.online} online)`))),
        h('div', { class: `meter ${r.ref ? '' : 'plain'}`, 'aria-hidden': 'true' }, s('svg', {}, s('rect', { width: `${r.count / total * 100}%`, height: '6', rx: '3' })))))) : h('p', { class: 'empty' }, 'Abhi koi user nahi. Neeche se link banayein aur bhejein.')),
      h('section', { class: 'maker' }, h('h2', {}, 'Naya ref link banayein'), h('label', { for: 'ref-in', class: 'dim' }, 'Jis ko link dena hai us ka naam'), input, err, out, btn));
  }

  // ---- Bot
  const GROUP = { download: 'Downloads', group: 'Group', ai: 'AI', audio: 'Awaz', media: 'Photo', tools: 'Tools', fun: 'Khel', bot: 'Bot' };
  let botBusy = false, checkBusy = false;
  async function loadBot(force) {
    if (botBusy || (!force && Date.now() - (S.botAt || 0) < 20000)) return;
    botBusy = true;
    try { S.bot = await call('/bot', { timeout: 30000 }); S.botErr = null; }
    catch (e) { if (e.status === 401) return showLogin('Login ka waqt khatam ho gaya. Dobara login karein.'); S.botErr = e.status ? e.message : 'Server ne jawab nahi diya.'; }
    finally { botBusy = false; S.botAt = Date.now(); }
    if (!stopped && where().tab === 'bot') render(false);
  }
  async function check() {
    checkBusy = true; render(false);
    try { const r = await call('/check', { method: 'POST', timeout: 40000 }); if (S.bot) S.bot.services = r; }
    catch (e) { if (e.status === 401) return showLogin('Login ka waqt khatam ho gaya. Dobara login karein.'); toast('Check nahi ho saka. Dobara dabayein.'); }
    finally { checkBusy = false; }
    if (!stopped && where().tab === 'bot') render(false);
  }
  function days(list) {
    const W = 700, H = 170, B = 24, top = Math.max(1, ...list.map(d => d.n)), slot = W / list.length, y = v => (H - B - 8) * v / top;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `14 din ki commands. Aaj ${list[list.length - 1].n}.` });
    list.forEach((d, i) => {
      const x = i * slot + slot * .18, w = slot * .64, all = y(d.n), bad = y(d.bad);
      svg.append(s('rect', { class: 'bar-m', x, width: w, y: H - B - all, height: all, rx: 3 }), s('rect', { class: 'bar-m bad', x, width: w, y: H - B - bad, height: bad, rx: 3 }), s('title', {}, `${C.shortDay(d.key)}: ${d.n}`));
    });
    return h('div', { class: 'chart' }, svg);
  }
  function bot() {
    const b = S.bot;
    if (!b) return h('div', {}, h('h1', {}, 'Bot'), S.botErr ? h('div', { class: 'empty' }, h('p', {}, S.botErr), h('button', { class: 'btn', type: 'button', onclick: () => loadBot(true) }, 'Dobara koshish karein')) : h('p', { class: 'dim', 'aria-busy': 'true' }, 'Bot ki maloomat aa rahi hai'));
    const u = b.usage, v = b.version, row = (t, ...x) => h('div', {}, h('dt', {}, t), h('dd', {}, ...x)), fact = (n, t, bad) => h('div', {}, h('span', { class: `num ${bad && n ? 'bad' : ''}` }, String(n)), h('span', {}, t));
    const bars = (rows, max, small) => h('ul', { class: 'cmdrows' }, rows.map(r => h('li', {}, h('code', {}, r.label), h('div', { class: `meter ${small ? 'plain' : ''}`, 'aria-hidden': 'true' }, s('svg', {}, s('rect', { width: `${r.n / max * 100}%`, height: '6', rx: '3' }))), h('span', {}, String(r.n), r.bad ? h('small', {}, `${r.bad} nakam`) : null))));
    const sv = b.services.list, down = sv.filter(x => !x.ok).length;
    return h('div', { class: 'bot' },
      h('div', { class: 'full' }, h('h1', {}, 'Bot'), h('p', { class: 'dim' }, `${b.name}, ${b.commands.total} commands`)),
      v.old ? h('div', { class: 'ready full' }, h('b', {}, 'Naya version tayyar hai'), h('span', {}, `Abhi ${v.running} chal raha hai, naya ${v.latest} hai: ${v.message}`), h('span', { class: 'dim' }, 'Render par Manual Deploy, phir Deploy latest commit dabayein.'))
        : v.running && v.latest ? h('div', { class: 'ready good full' }, h('b', {}, 'Sab se naya version chal raha hai'), h('span', { class: 'dim' }, `${v.running}: ${v.message}`)) : null,
      h('section', { class: 'full' }, h('div', { class: 'facts' }, fact(u.today.n, 'commands aaj'), fact(u.today.bad, 'nakam aaj', true), fact(u.week.n, 'commands 7 din mein'))),
      h('section', {}, h('div', { class: 'head' }, h('h2', {}, '14 din'), h('div', { class: 'key' }, h('span', {}, h('i'), 'Sab'), h('span', { class: 'b' }, h('i'), 'Nakam'))), u.days.some(d => d.n) ? [days(u.days), h('details', {}, h('summary', {}, 'Din ke hisaab se list'), h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Din'), h('th', { scope: 'col' }, 'Commands'))), h('tbody', {}, [...u.days].reverse().map(d => h('tr', {}, h('td', {}, C.shortDay(d.key)), h('td', {}, d.bad ? `${d.n} (${d.bad} nakam)` : String(d.n)))))))] : h('p', { class: 'dim' }, 'Ginti ab shuru hui hai. Koi command chalegi to yahan dikhegi.')),
      h('section', {}, h('h2', {}, 'Sab se zyada chalne wali, 7 din'), u.top.length ? bars(u.top.map(r => ({ ...r, label: `${b.prefix}${r.name}` })), u.top[0].n) : h('p', { class: 'dim' }, 'Abhi koi command nahi chali.')),
      h('section', {}, h('h2', {}, 'Haal hi ki nakamiyan'), u.errors.length ? h('ul', { class: 'feed' }, u.errors.map(e => h('li', { class: 'line' }, icon('alert', 'k-logged_out'), h('div', {}, h('b', {}, `${b.prefix}${e.cmd}`), h('small', {}, e.why)), time(e.at)))) : h('p', { class: 'dim' }, 'Koi nakami record nahi hui.')),
      h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'Bahar ke servers (API)'), h('button', { class: 'btn', type: 'button', 'data-key': 'check', disabled: checkBusy, onclick: check }, checkBusy ? 'Dekh raha hoon' : 'Abhi check karein')),
        sv.length ? [h('p', { class: 'dim' }, down ? `${down} band, ${sv.length - down} theek. ` : 'Sab jawab de rahe hain. ', time(b.services.at)), h('ul', { class: 'svc' }, sv.map(x => h('li', {}, h('b', {}, x.name), h('span', { class: `status ${x.ok ? 'k-online' : 'k-logged_out'}` }, icon(x.ok ? 'online' : 'alert'), x.ok ? 'Khula' : 'Band'), h('small', {}, x.used), h('span', { class: 'ms' }, x.ok ? `${x.ms} ms` : x.why))))] : h('p', { class: 'dim' }, 'Gaane, video aur AI in servers se aate hain. Button dabayein to pata chalega kaun sa band hai.')),
      h('section', {}, h('h2', {}, 'Commands ki qismein'), bars(b.commands.groups.map(g => ({ label: GROUP[g.name] || g.name, n: g.n })), b.commands.groups[0].n, true)),
      h('section', {}, h('h2', {}, 'Tafseel'), h('dl', { class: 'rows' },
        row('Kitni dair se chal raha hai', h('span', { 'data-span': b.startedAt }, C.span(now() - b.startedAt))), row('Memory', `${b.memory} MB, had ${b.memoryLimit} MB`), row('Aakhri command', u.last ? time(u.last) : 'Server start hone ke baad koi nahi'),
        row('Aaj ka ausat waqt', u.today.n ? `${(u.today.ms / 1000).toFixed(1)} second` : 'Abhi maloom nahi'), row('Aaj groups mein', String(u.today.group)), row('Prefix', b.prefix), row('AI ki apni chabi', b.keys.groq || b.keys.gemini ? [b.keys.groq && 'Groq', b.keys.gemini && 'Gemini'].filter(Boolean).join(', ') : 'Nahi lagi, muft servers chal rahe hain'), row('Node', b.node), row('Owner', b.owner))));
  }

  // ---- Server
  function server() {
    const v = S.server, row = (t, ...x) => h('div', {}, h('dt', {}, t), h('dd', {}, ...x));
    const ok = v.ready && !v.saveError;
    return h('div', {}, h('h1', {}, 'Server'), h('dl', { class: 'rows' },
      row('Server', h('span', { class: `status ${S.failed ? 'k-logged_out' : 'k-online'}` }, icon(S.failed ? 'alert' : 'online'), S.failed ? 'Jawab nahi de raha' : 'Chal raha hai')),
      row('Kitni dair se chal raha hai', h('span', { 'data-span': v.startedAt }, C.span(now() - v.startedAt))),
      row('Memory', `${Math.round(v.memory / 1048576)} MB`),
      row('GitHub save', h('span', { class: `status ${ok ? 'k-online' : 'k-logged_out'}` }, icon(ok ? 'online' : 'alert'), ok ? 'Theek' : 'Masla hai'),
        v.saveError && h('small', {}, v.saveError), h('small', {}, v.lastSave ? ['Aakhri dafa ', time(v.lastSave)] : 'Abhi tak save nahi hua'), h('small', {}, v.waiting ? `${v.waiting} tabdeeliyan save hone wali hain` : 'Sab kuch save hai')),
      row('Aakhri error', v.lastError ? [v.lastError.message, h('small', {}, time(v.lastError.at))] : 'Server start hone ke baad koi nahi')),
      h('button', { class: 'btn', type: 'button', 'data-key': 'out', onclick: logout }, 'Logout karein'));
  }

  // ---------- Shuru ----------
  (async function boot() {
    const slow = setTimeout(() => { $('waking').textContent = 'Server jaag raha hai. Aik minute tak lag sakta hai.'; }, 4000);
    for (;;) {
      try { S.csrf = (await call('/session')).csrf; clearTimeout(slow); return enter(); }
      catch (e) {
        if (e.status) { clearTimeout(slow); return showLogin(); }
        clearTimeout(slow); $('waking').textContent = 'Server jawab nahi de raha. Shayad so raha hai, hum dobara koshish kar rahe hain.';
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  })();
})();
