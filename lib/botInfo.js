// Bot ki poori maloomat aik jagah: `.botinfo` aur BOSS CONTROL ka "Bot" page dono yahin se lete hain.
const axios = require('axios');
const config = require('../config');
const { usage } = require('./usage');

const REPO = process.env.RENDER_GIT_REPO_SLUG || 'rehmanabdul78600786-ctrl/boss-md-mini-bot';
const LIMIT_MB = Number(process.env.MEMORY_LIMIT_MB) || 512; // Render ka muft plan
const running = () => (process.env.RENDER_GIT_COMMIT || '').slice(0, 7) || null;
const site = () => (process.env.RENDER_EXTERNAL_URL || 'https://boss-md-pairing.onrender.com').replace(/\/$/, '');

let latest = { at: 0, id: null, message: null };
/** GitHub par sab se nayi file kaun si hai: purani chal rahi ho to page khud batata hai. */
async function newest() {
    if (Date.now() - latest.at < 10 * 60000) return latest;
    latest = { ...latest, at: Date.now() };
    try { const { data } = await axios.get(`https://api.github.com/repos/${REPO}/commits/main`, { timeout: 8000 }); latest = { at: Date.now(), id: data.sha.slice(0, 7), message: String(data.commit.message).split('\n')[0].slice(0, 120) }; } catch (_) {}
    return latest;
}

// Bahar ke servers jin par commands chalti hain. List pakki hai, bahar se koi pata nahi aa sakta.
const SERVICES = [
    ['Server 1', 'play, video, AI', 'https://apis.davidcyriltech.my.id/'], ['Server 2', 'play, video', 'https://arslan-apis.vercel.app/'],
    ['Server 3', 'downloads, search, logo', 'https://qadeerxd-apis.onrender.com/'], ['Pollinations', 'AI', 'https://text.pollinations.ai/models'],
    ['Nekos', 'hug, pat, dance', 'https://nekos.best/api/v2/hug'], ['CoinGecko', 'crypto', 'https://api.coingecko.com/api/v3/ping'],
    ['TheMealDB', 'recipe', 'https://www.themealdb.com/api/json/v1/1/search.php?s=rice'], ['Open Library', 'book', 'https://openlibrary.org/search.json?q=boss&limit=1&fields=title']
];
let checked = { at: 0, list: [] }, checking = null;
async function probe([name, used, url]) {
    const t = Date.now();
    try { const r = await axios.get(url, { timeout: 12000, validateStatus: () => true, maxContentLength: 3e6, headers: { 'user-agent': 'BossMD/1.0' } }); return { name, used, ok: r.status < 500 && r.status !== 429, ms: Date.now() - t, why: r.status < 400 ? null : `HTTP ${r.status}` }; }
    catch (e) { return { name, used, ok: false, ms: Date.now() - t, why: /timeout/i.test(e.message) ? 'jawab nahi aya' : String(e.code || 'band') }; }
}
const checkServices = () => (Date.now() - checked.at < 60000 ? Promise.resolve(checked) : (checking ||= Promise.all(SERVICES.map(probe)).then(list => (checked = { at: Date.now(), list })).finally(() => { checking = null; })));

function commandGroups() { const { list, total } = require('./commandList').commandList(), m = {}; for (const c of list) m[c.g] = (m[c.g] || 0) + 1; return { total, groups: Object.entries(m).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n) }; }

async function botInfo() {
    const fresh = await newest(), id = running(), mem = process.memoryUsage();
    return {
        name: config.BOT_NAME, owner: config.OWNER_NAME, prefix: config.PREFIX, site: site(),
        version: { running: id, latest: fresh.id, message: fresh.message, old: !!(id && fresh.id && id !== fresh.id) },
        startedAt: Math.round(Date.now() - process.uptime() * 1000), memory: Math.round(mem.rss / 1048576), memoryLimit: LIMIT_MB, node: process.version,
        keys: { groq: !!process.env.GROQ_API_KEY, gemini: !!process.env.GEMINI_API_KEY }, // sirf lagi hai ya nahi, chabi khud kabhi nahi
        commands: commandGroups(), usage: usage.report(), services: checked
    };
}
module.exports = { botInfo, checkServices, site, running };
