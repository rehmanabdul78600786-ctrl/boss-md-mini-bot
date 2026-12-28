const test = require('node:test');
const assert = require('node:assert');
const { createStats, MAX_EVENTS, redact } = require('../lib/stats');
const Core = require('../public/admin/core.js');

function memory(files = {}) {
    const m = { files, rev: {}, writes: 0, down: false, old: [] };
    m.read = async p => { if (m.down) throw new Error('GitHub band'); return { data: files[p] ? JSON.parse(files[p]) : null, sha: files[p] ? m.rev[p] || 0 : null }; };
    m.write = async (p, d, sha) => {
        if (m.down) throw new Error('GitHub band');
        if (sha !== (files[p] ? m.rev[p] || 0 : null)) throw Object.assign(new Error('conflict'), { conflict: true });
        files[p] = JSON.stringify(d); m.writes++; return m.rev[p] = (m.rev[p] || 0) + 1;
    };
    m.oldNumbers = async unknown => m.old.filter(unknown);
    m.users = () => JSON.parse(files['stats/users.json']); m.events = () => JSON.parse(files['stats/events.json'] || '[]');
    return m;
}
const make = (storage, clock = { t: 1e12 }) => ({ clock, stats: createStats({ storage, now: () => clock.t++ }) });
const N = '923001234567';

test('naya user: joined, ref, phir wapas aane par reconnected', async () => {
    const m = memory(), { stats, clock } = make(m), a = {}, b = {};
    await stats.flush();
    stats.pairRequested(N, 'Ali');
    assert.equal(stats.snapshot(String).users.length, 0, 'sirf code mangne se user nahi banta');
    stats.opened(N, 'Sara', a);
    const joinedAt = stats.snapshot(String).users[0].firstJoin;
    clock.t += 5000; stats.closed(N, 428, { conn: a });
    clock.t += 5000; stats.opened(N, 'Sara', b);
    stats.closed(N, 428, { conn: a });
    const u = stats.snapshot(String).users[0];
    assert.equal(u.status, 'online', 'purane socket ka close naye ko offline na kare');
    assert.deepEqual([u.ref, u.pairCount, u.firstJoin], ['ali', 1, joinedAt]);
    await stats.flush();
    assert.deepEqual(m.events().map(e => e.type), ['joined', 'disconnected', 'reconnected']);
});
test('purane users ki tareekh khali rehti hai', async () => {
    const m = memory(); m.old = [N]; const { stats } = make(m);
    await stats.flush(); stats.opened(N, 'Purana', {}); await stats.flush();
    assert.equal(m.users()[N].firstJoin, null); assert.equal(m.users()[N].imported, true);
    assert.equal(m.events().filter(e => e.type === 'joined').length, 0);
});
test('GitHub band ho to purana data mitta nahi, baad mein sab jur jata hai', async () => {
    const m = memory({ 'stats/users.json': JSON.stringify({ [N]: { name: 'Purana', firstJoin: 5, pairCount: 2, lastPair: 5, lastConnect: 5, status: 'offline', ref: 'x' } }) });
    m.down = true; const { stats } = make(m);
    await stats.flush(); stats.pairRequested('923009999999'); stats.opened('923009999999', 'Naya', {}); stats.opened(N, null, {});
    await stats.flush(); assert.equal(m.writes, 0); assert.ok(stats.health().saveError);
    m.down = false; await stats.flush();
    assert.equal(m.users()[N].firstJoin, 5); assert.equal(m.users()[N].name, 'Purana');
    assert.ok(m.users()['923009999999'].firstJoin); assert.equal(stats.health().saveError, null);
});
test('do server aik sath likhein to dono ki tabdeeli bachti hai, pair do dafa nahi gina jata', async () => {
    const m = memory(), A = make(m).stats, B = make(m, { t: 1e12 + 9000 }).stats;
    await A.flush(); await B.flush();
    A.pairRequested('923001111111'); A.opened('923001111111', 'A', {});
    B.pairRequested('923002222222'); B.opened('923002222222', 'B', {});
    await A.flush(); await B.flush();
    assert.deepEqual(Object.keys(m.users()).sort(), ['923001111111', '923002222222']);
    assert.equal(m.events().length, 2); assert.equal(m.users()['923002222222'].pairCount, 1);
});
test('save ka jawab kho jaye to dobara likhne par ginti nahi barhti', async () => {
    const m = memory(), { stats } = make(m); await stats.flush();
    const w = m.write; m.write = async (...a) => { await w(...a); m.write = w; throw new Error('timeout'); };
    stats.pairRequested(N); stats.opened(N, 'S', {});
    await stats.flush(); await stats.flush();
    assert.equal(m.users()[N].pairCount, 1); assert.equal(m.events().length, 1);
});
test(`sirf aakhri ${MAX_EVENTS} events, aur 60 second ka kaam aik save mein`, async () => {
    const m = memory(), { stats } = make(m); await stats.flush();
    for (let i = 0; i < 700; i++) { const c = {}; if (!i) stats.pairRequested(N); stats.opened(N, 'S', c); stats.closed(N, 428, { conn: c }); }
    m.writes = 0; await stats.flush();
    assert.equal(m.writes, 2); assert.equal(m.events().length, MAX_EVENTS);
});
test('error mein number, token aur code chhup jate hain', () => {
    const t = redact('fail 923001234567 ghp_abcdef123456 github_pat_11AA_x code ABCD1234');
    assert.ok(!/1234567|ghp_a|11AA|ABCD/.test(t), t);
});
test('dashboard ka hisaab: din Pakistan ke waqt se, 7 din mein gaye, search, CSV', () => {
    const now = Date.parse('2026-12-26T20:30:00Z'); // PKT mein 27 Dec, 1:30 raat
    const u = (o, i) => ({ id: `i${i}`, number: `92300000000${i}`, name: null, firstJoin: null, lastConnect: null, lastDisconnect: null, pairCount: 0, ref: null, status: 'offline', since: null, ...o });
    const users = [u({ firstJoin: Date.parse('2026-12-26T19:30:00Z'), name: '=HYPERLINK("x")', status: 'online', since: 1, ref: 'ali' }, 1), u({ firstJoin: Date.parse('2026-12-26T18:30:00Z') }, 2), u({ status: 'logged_out', lastDisconnect: now - 6 * Core.DAY }, 3), u({ status: 'logged_out', lastDisconnect: now - 8 * Core.DAY }, 4)];
    const o = Core.overview(users, now);
    assert.deepEqual([o.total, o.online, o.joinedToday, o.left, o.unknown, o.days.length, o.days[29].count, o.days[28].count], [4, 1, 1, 1, 2, 30, 1, 1]);
    assert.equal(Core.list(users, { q: '0300 0000002' }, now).length, 1);
    assert.equal(Core.list(users, { q: 'ali' }, now).length, 1);
    assert.match(Core.csv(users), /"'=HYPERLINK/);
    assert.equal(Core.mask('923001234567'), '92300****567');
    for (const n of [0, 1, 500, 1500]) assert.equal(Core.places(n, 150).points.length, n, `ring ${n}`);
});

test('usage: conflict par bhi ginti na khoye na dobara ho, 30 din se purana nikal jaye', async () => {
    const { createUsage } = require('../lib/usage'); let store = null, sha = 0, clash = true, at = Date.UTC(2026, 0, 1, 12);
    const storage = { read: async () => ({ data: store && JSON.parse(JSON.stringify(store)), sha }), write: async (f, d, had) => {
        if (clash) { clash = false; store = { days: { '2026-01-01': { n: 10, bad: 1, group: 0, ms: 0, h: [], c: { play: [10, 1] } } }, errors: [] }; sha = 9; throw Object.assign(new Error('409'), { conflict: true }); }
        assert.equal(had, sha); store = JSON.parse(JSON.stringify(d)); return ++sha; } };
    const u = createUsage({ storage, now: () => at }); u.hit('play', { ms: 100 }); u.hit('play', { error: 'token ghp_abcdefghijklmnop 923001234567' }); await u.flush();
    assert.deepEqual(store.days['2026-01-01'].c.play, [12, 2]); await u.flush(); assert.equal(store.days['2026-01-01'].n, 12); assert.doesNotMatch(JSON.stringify(store.errors), /ghp_a|923001234567/);
    for (let i = 0; i < 35; i++) { at += 864e5; u.hit('menu'); } await u.flush(); assert.equal(Object.keys(store.days).length, 30); assert.equal(u.report().days.length, 14);
});
