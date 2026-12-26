// Hisaab kitaab: koi DOM nahi, is liye Node mein bhi test hota hai.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Core = make();
})(this, function () {
  const TZ = 'Asia/Karachi', DAY = 864e5;
  const dayKey = t => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
  const fmt = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }).format(t);
  const date = t => fmt(t, { day: 'numeric', month: 'short', year: 'numeric' });
  const dateTime = t => `${date(t)}, ${fmt(t, { hour: 'numeric', minute: '2-digit', hour12: true })}`;
  const shortDay = key => fmt(Date.parse(`${key}T07:00:00Z`), { day: 'numeric', month: 'short' });

  const mask = n => n.length > 8 ? `${n.slice(0, 5)}****${n.slice(-3)}` : '****';

  function span(ms) {
    const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d) return h % 24 ? `${d} din ${h % 24} ghante` : `${d} din`;
    if (h) return m % 60 ? `${h} ghante ${m % 60} minute` : `${h} ghante`;
    return m ? `${m} minute` : 'aik minute se kam';
  }
  function ago(t, now) {
    const s = (now - t) / 1000;
    if (s < 60) return 'abhi abhi';
    if (s < 3600) return `${Math.floor(s / 60)} minute pehle`;
    if (s < 86400) return `${Math.floor(s / 3600)} ghante pehle`;
    if (s < 86400 * 7) return `${Math.floor(s / 86400)} din pehle`;
    return date(t);
  }

  const STATUS = { online: 'Online', offline: 'Offline', logged_out: 'Logged out' };
  const REASONS = {
    401: 'WhatsApp se logout kiya', 403: 'WhatsApp ne number rok diya', 408: 'Connection ka waqt khatam hua',
    411: 'Device ka masla', 428: 'Connection band hua', 440: 'Session kisi aur jagah khul gaya', 500: 'Session kharab hua',
    503: 'WhatsApp ki service band thi', 515: 'WhatsApp ne restart manga', admin: 'Admin ne disconnect kiya', force_pair: 'Dobara pairing shuru ki'
  };
  const reason = r => r == null ? null : REASONS[r] || (/^\d+$/.test(r) ? `Connection toota (code ${r})` : 'Wajah maloom nahi');

  function overview(users, now) {
    const today = dayKey(now);
    const days = [], at = {};
    for (let i = 29; i >= 0; i--) { const key = dayKey(now - i * DAY); at[key] = days.length; days.push({ key, count: 0 }); }
    let online = 0, joinedToday = 0, left = 0, unknown = 0;
    for (const u of users) {
      if (u.status === 'online') online++;
      if (FILTERS.left(u, now)) left++;
      if (u.firstJoin == null) { unknown++; continue; }
      const k = dayKey(u.firstJoin);
      if (k === today) joinedToday++;
      if (k in at) days[at[k]].count++;
    }
    return { total: users.length, online, joinedToday, left, unknown, days };
  }

  const FILTERS = {
    all: () => true, online: u => u.status === 'online', offline: u => u.status === 'offline',
    logged_out: u => u.status === 'logged_out', left: (u, now) => u.status === 'logged_out' && now - u.lastDisconnect <= 7 * DAY,
    today: (u, now) => u.firstJoin != null && dayKey(u.firstJoin) === dayKey(now)
  };
  const desc = f => (a, b) => (f(b) || 0) - (f(a) || 0) || (a.number < b.number ? -1 : 1);
  const SORTS = {
    joined: desc(u => u.firstJoin),
    active: desc(u => u.status === 'online' ? 1e15 + u.since : Math.max(u.lastConnect || 0, u.lastDisconnect || 0)),
    name: (a, b) => (!a.name - !b.name) || String(a.name).localeCompare(String(b.name)) || (a.number < b.number ? -1 : 1),
    pairs: desc(u => u.pairCount)
  };
  function list(users, { filter = 'all', sort = 'joined', q = '' }, now) {
    const text = q.trim().toLowerCase();
    let digits = text.replace(/[^0-9]/g, '');
    if (/^[\d\s+()-]*$/.test(text)) digits = digits.replace(/^0(?=3)/, '92'); else digits = '';
    return users.filter(u => (FILTERS[filter] || FILTERS.all)(u, now) && (!text ||
      (digits && u.number.includes(digits)) || (u.name || '').toLowerCase().includes(text) || (u.ref || '').includes(text)
    )).sort(SORTS[sort] || SORTS.joined);
  }

  function refs(users) {
    const m = new Map();
    for (const u of users) {
      const key = u.ref ? `r:${u.ref}` : u.firstJoin == null ? 'unknown' : 'direct';
      const r = m.get(key) || { key, ref: u.ref || null, count: 0, online: 0 };
      r.count++; if (u.status === 'online') r.online++;
      m.set(key, r);
    }
    return [...m.values()].sort((a, b) => (!a.ref - !b.ref) || b.count - a.count || (a.key < b.key ? -1 : 1));
  }

  function csv(users) {
    const cell = v => {
      let s = v == null ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;      // Excel naam ko formula na samjhe
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const when = t => t == null ? 'Maloom nahi' : dateTime(t);
    const rows = [['Number', 'Naam', 'Status', 'Pehli dafa jura', 'Aakhri connect', 'Aakhri disconnect', 'Wajah', 'Kitni dafa pair hua', 'Ref']];
    for (const u of users) rows.push([u.number, u.name, STATUS[u.status], when(u.firstJoin), when(u.lastConnect), u.lastDisconnect == null ? '' : dateTime(u.lastDisconnect), reason(u.lastReason), u.pairCount, u.ref]);
    return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  }

  // Live ring: har user ki apni jagah. Bahar wale gol se shuru, 12 baje se clockwise.
  // Naya user agli jagah leta hai, is liye purane nuqte apni jagah se nahi hilte.
  function lanes(count, R) {
    for (const gap of [15, 12, 10, 8, 6.5, 5.5, 4.8]) {
      const out = []; let cap = 0;
      for (let r = R; r >= R * 0.62; r -= gap * 1.1) { const n = Math.floor(2 * Math.PI * r / gap); out.push({ r, n }); cap += n; }
      if (cap >= count || gap === 4.8) return { gap, lanes: out, cap };
    }
  }
  function places(count, R) {
    const L = lanes(count, R), out = [];
    for (const { r, n } of L.lanes) for (let i = 0; i < n && out.length < count; i++) {
      const a = -Math.PI / 2 + i / n * 2 * Math.PI;
      out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return { ...L, points: out };
  }
  const ringOrder = users => [...users].sort((a, b) => (a.firstJoin || 0) - (b.firstJoin || 0) || (a.number < b.number ? -1 : 1));

  return { DAY, dayKey, date, dateTime, shortDay, mask, span, ago, STATUS, reason, overview, FILTERS, list, refs, csv, places, ringOrder };
});
