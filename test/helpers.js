const { fork } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const PASSWORD = 'sirf-test-password', SECRET = 's'.repeat(40);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function newDb(files = {}) {
    const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'boss-')), 'github.json');
    fs.writeFileSync(p, JSON.stringify(files));
    return p;
}
const readDb = (db, f) => { const s = JSON.parse(fs.readFileSync(db, 'utf8'))[f]; return s == null ? null : JSON.parse(s); };

async function startBot(db, port, env = {}) {
    fs.rmSync(path.join(ROOT, 'session'), { recursive: true, force: true }); // Render ki tarah har dafa khali disk
    const child = fork('index.js', [], {
        cwd: ROOT, execArgv: ['-r', './test/mock.js'], silent: true,
        env: { ...process.env, NODE_ENV: 'production', PORT: String(port), MOCK_DB: db, GITHUB_TOKEN: 'test', GITHUB_REPO: 'test/session', ADMIN_PASSWORD: PASSWORD, SESSION_SECRET: SECRET, MENU_SONGS: 'http://127.0.0.1:9/band.mp3', ...env }
    });
    const bot = { child, log: '', sent: [], early: [], base: `http://127.0.0.1:${port}` };
    child.stdout.on('data', d => { bot.log += d; }); child.stderr.on('data', d => { bot.log += d; });
    child.on('message', m => { if (m.sent) bot.sent.push(m.sent); if (m.early) bot.early.push(m.early); });
    let id = 0;
    bot.tell = m => new Promise(res => { const n = ++id; const on = r => { if (r.ok === n) { child.off('message', on); res(r); } }; child.on('message', on); child.send({ ...m, id: n }); });
    bot.stop = () => new Promise(res => { if (child.exitCode != null || child.signalCode) return res(); child.on('exit', res); child.kill('SIGTERM'); });
    // Jab tak naye message ya edit ate rahen, ruko
    bot.still = async (quiet = 1600) => { for (let n = -1, i = 0; n !== bot.sent.length && i < 12; i++) { n = bot.sent.length; await sleep(quiet); } };
    bot.screen = () => { const m = new Map(); bot.sent.forEach((s, i) => { if (s.react) return; const k = s._id || `i${i}`; m.set(k, { ...(m.get(k) || {}), ...s }); }); return [...m.values()]; };
    bot.get = (p, o) => fetch(bot.base + p, { redirect: 'manual', ...o });
    bot.login = async () => {
        const r = await bot.get('/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: PASSWORD }) });
        if (r.status !== 200) throw new Error(`login ${r.status}`);
        bot.cookie = r.headers.get('set-cookie').split(';')[0]; bot.setCookie = r.headers.get('set-cookie'); bot.csrf = (await r.json()).csrf;
    };
    bot.api = async (p, o = {}) => { const r = await bot.get(p, { ...o, headers: { cookie: bot.cookie, 'x-csrf-token': bot.csrf, ...(o.headers || {}) } }); return { status: r.status, body: await r.json() }; };
    bot.state = async () => (await bot.api('/admin/api/state')).body;
    bot.until = async (fn, what = 'condition', ms = 15000) => { const end = Date.now() + ms; for (;;) { const s = await bot.state(); if (fn(s)) return s; if (Date.now() > end) throw new Error(`Intezar khatam: ${what}`); await sleep(60); } };
    for (let i = 0; ; i++) {
        try { if ((await bot.get('/ping')).ok) break; } catch (_) {}
        if (child.exitCode != null || i > 300) throw new Error(`Bot start nahi hua:\n${bot.log.slice(-3000)}`);
        await sleep(100);
    }
    return bot;
}
// n naqli purane users jo connect ho sakte hain
function seed(n, { stats = false, at = Date.now() } = {}) {
    const f = {}, nums = Array.from({ length: n }, (_, i) => String(923000000000 + i * 7919));
    f['sessions.json'] = JSON.stringify(nums);
    nums.forEach(x => { f[`users/${x}/creds.json`] = JSON.stringify({ registered: true, me: { id: `${x}@s.whatsapp.net` } }); });
    return { files: f, nums };
}
module.exports = { newDb, readDb, startBot, seed, sleep, PASSWORD, SECRET };
