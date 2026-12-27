// Groups ki settings, warnings, AFK aur reminders. Har bot ki apni file: users/<number>/groups.json.
// Pehle yeh sirf memory mein thin, har restart par anti-link khud band ho jata tha.
const { getGitHubFile, saveGitHubFile } = require('./githubSession');

const data = new Map(), conns = new Map(), timers = new Map(), loading = new Map();
const of = n => { if (!data.has(n)) data.set(n, {}); return data.get(n); };

function open(number, conn) {
    conns.set(number, conn);
    if (!loading.has(number)) loading.set(number, getGitHubFile(`users/${number}/groups.json`).then(saved => {
        const now = of(number); // load hone se pehle jo badla woh naya hai, woh jeetta hai
        for (const [k, v] of Object.entries(saved || {})) now[k] = Array.isArray(v) ? [...v, ...(now[k] || [])] : { ...v, ...(now[k] || {}) };
    }).catch(e => { loading.delete(number); console.error('[Groups]', e.message); }));
    return loading.get(number);
}
const get = (number, id) => of(number)[id] || {};
function set(number, id, patch) {
    const all = of(number); all[id] = { ...(all[id] || {}), ...patch };
    for (const [k, v] of Object.entries(all[id])) if (v === null || v === undefined) delete all[id][k];
    later(number);
    return all[id];
}
const list = (number, id) => (of(number)[id] ||= []);
function later(number) { if (!timers.has(number)) timers.set(number, setTimeout(() => save(number), Number(process.env.GROUPS_SAVE_MS) || 15000)); }
async function save(number) {
    clearTimeout(timers.get(number)); timers.delete(number);
    if (!loading.has(number)) return later(number); // purani file parhi nahi gayi to us ke upar likhna nahi
    await loading.get(number);
    if (!await saveGitHubFile(`users/${number}/groups.json`, of(number), 'group settings')) later(number);
}
const flush = () => Promise.all([...timers.keys()].map(save));
module.exports = { open, get, set, list, later, flush, conns };
