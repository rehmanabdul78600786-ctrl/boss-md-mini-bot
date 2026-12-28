// Bot kitna chala: din ke hisaab se commands ki ginti, waqt aur nakami. `stats/usage.json` mein 30 din rehta hai.
// Kisi ka number, naam ya message yahan kabhi nahi likha jata: sirf command ka naam, ginti aur error.
const { redact } = require('./stats');

const FILE = 'stats/usage.json', KEEP = 30, ERRORS = 30, SAVE_MS = 5 * 60 * 1000;
const dayOf = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(t);
const hourOf = t => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', hourCycle: 'h23' }).format(t));
const blank = () => ({ days: {}, errors: [] });
const day = () => ({ n: 0, bad: 0, group: 0, ms: 0, h: Array(24).fill(0), c: {} });

/** Do hisaab jorna: GitHub wala + abhi wala. */
function merge(a, b) {
    const out = blank();
    for (const src of [a, b]) for (const [k, d] of Object.entries(src.days || {})) {
        const t = (out.days[k] ||= day());
        t.n += d.n || 0; t.bad += d.bad || 0; t.group += d.group || 0; t.ms += d.ms || 0;
        (d.h || []).forEach((v, i) => { if (i < 24) t.h[i] += v || 0; });
        for (const [c, [n, bad]] of Object.entries(d.c || {})) { const x = (t.c[c] ||= [0, 0]); x[0] += n; x[1] += bad; }
    }
    for (const k of Object.keys(out.days).sort().slice(0, -KEEP)) delete out.days[k];
    out.errors = [...(a.errors || []), ...(b.errors || [])].sort((x, y) => x.at - y.at).slice(-ERRORS);
    return out;
}

function createUsage({ storage, now = Date.now, log = () => {} }) {
    let base = blank(), fresh = blank(), sha = null, loaded = false, timer = null, chain = Promise.resolve(), last = null, version = 0;
    async function load() { const r = await storage.read(FILE); base = r.data && typeof r.data === 'object' && r.data.days ? r.data : blank(); sha = r.sha; loaded = true; version++; }
    async function save() {
        if (!loaded) await load();
        if (!Object.keys(fresh.days).length) return;
        for (let i = 0; i < 3; i++) {
            const going = fresh, all = merge(base, going); fresh = blank();
            try { sha = await storage.write(FILE, all, sha, 'usage'); base = all; return; }
            catch (e) { fresh = merge(going, fresh); if (!e.conflict || i === 2) throw e; await load(); }
        }
    }
    const flush = () => (chain = chain.then(save).catch(e => log(`Usage save nahi hui: ${redact(e.message)}`)));
    return {
        start() { timer = setInterval(flush, SAVE_MS); timer.unref?.(); return flush(); },
        stop() { clearInterval(timer); return flush(); },
        flush,
        /** Har command ke baad. error ho to nakam. */
        hit(cmd, { ms = 0, group = false, error = null } = {}) {
            const at = now(), d = (fresh.days[dayOf(at)] ||= day()), name = String(cmd).slice(0, 30), c = (d.c[name] ||= [0, 0]);
            d.n++; d.ms += Math.min(ms, 300000); d.h[hourOf(at)]++; c[0]++; if (group) d.group++;
            if (error) { d.bad++; c[1]++; fresh.errors.push({ at, cmd: name, why: redact(error).slice(0, 120) }); fresh.errors = fresh.errors.slice(-ERRORS); }
            last = at; version++;
        },
        version: () => version,
        report() {
            const all = merge(base, fresh), t = now(), days = [];
            for (let i = 13; i >= 0; i--) { const key = dayOf(t - i * 864e5), d = all.days[key]; days.push({ key, n: d?.n || 0, bad: d?.bad || 0 }); }
            const week = days.slice(-7).map(d => all.days[d.key]).filter(Boolean), c = {};
            for (const d of week) for (const [k, [n, bad]] of Object.entries(d.c)) { const x = (c[k] ||= [0, 0]); x[0] += n; x[1] += bad; }
            const rows = Object.entries(c).map(([name, [n, bad]]) => ({ name, n, bad })), today = all.days[dayOf(t)] || day(), sum = k => week.reduce((a, d) => a + d[k], 0);
            return {
                loaded, last, days, hours: today.h,
                today: { n: today.n, bad: today.bad, group: today.group, ms: today.n ? Math.round(today.ms / today.n) : 0 },
                week: { n: sum('n'), bad: sum('bad'), group: sum('group') },
                top: [...rows].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 12),
                failing: rows.filter(r => r.bad).sort((a, b) => b.bad - a.bad).slice(0, 8),
                errors: [...all.errors].reverse().slice(0, 12)
            };
        }
    };
}
const usage = createUsage({ storage: require('./statsStorage'), log: m => console.error(`[BOSS CONTROL] ${m}`) });
module.exports = { createUsage, merge, usage };
