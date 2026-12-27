// WhatsApp ki chabiyan (pre-key, group ki sender-key, waghera) aik chhoti file mein, GitHub par rakhne ke liye.
// Pehle sirf creds.json save hota tha. Restart ke baad group ki chabi gum ho jati thi aur bot group ka koi message nahi khol pata tha.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const MAX = 600 * 1024; // GitHub 1 MB se bari file seedha nahi parhta
// Zaroori pehle. `session-` nahi rakhte: purani ho kar ghalat ginti deti hain, WhatsApp khud nayi bana leta hai.
// `sender-key-memory-` batati hai ke bot ki apni group chabi kis kis ko mil chuki. Is ke baghair har restart ke baad pehla jawab
// bare group mein har phone ko dobara chabi bhejta tha: free server par aadha minute.
const KINDS = [/^app-state-sync-key-.*\.json$/, /^sender-key-(?!memory-).*\.json$/, /^pre-key-.*\.json$/, /^sender-key-memory-.*\.json$/, /^lid-mapping-.*\.json$/];

// Bot ki apni chabi har message par aage barhti hai. Save aur band hone ke beech jo bheja woh ginti dobara aye to members ka WhatsApp
// jawab radd kar deta hai, is liye 400 qadam aage karke rakhte hain (WhatsApp 2000 tak aage qabool karta hai).
const JUMP = 400;
function ahead(text) {
    const wrap = JSON.parse(text), states = JSON.parse(Buffer.from(wrap.data, 'base64').toString('utf8'));
    for (const s of states) {
        const c = s.senderChainKey; let seed = Buffer.from(c.seed.data, 'base64');
        for (let i = 0; i < JUMP; i++) seed = crypto.createHmac('sha256', seed).update(Buffer.from([2])).digest();
        c.seed = { type: 'Buffer', data: seed.toString('base64') }; c.iteration += JUMP;
    }
    return JSON.stringify({ ...wrap, data: Buffer.from(JSON.stringify(states)).toString('base64') });
}
/** Kaun si chabi bot ki apni hai. */
function mineTest(creds) {
    const ids = [creds.me?.id, creds.me?.lid].filter(Boolean).map(j => j.split('@')[0]);
    const device = (ids.find(x => x.includes(':')) || '').split(':')[1];
    const users = ids.map(x => x.split(':')[0]);
    return f => !!device && users.some(u => new RegExp(`--${u}(_\\d+)?--${device}\\.json$`).test(f));
}
async function pack(dir, creds) {
    const names = await fs.promises.readdir(dir).catch(() => []), mine = mineTest(creds), files = {};
    let size = 0;
    for (const kind of KINDS) for (const f of names.filter(n => kind.test(n)).sort()) {
        let text = await fs.promises.readFile(path.join(dir, f), 'utf8').catch(() => null);
        if (!text) continue;
        if (kind === KINDS[1] && mine(f)) try { text = ahead(text); } catch (_) { continue; }
        if ((size += text.length) > MAX * 1.2) break;
        files[f] = text;
    }
    // Chabi hi na ho to us ki "mil chuki" list bhi nahi, warna members jawab nahi khol payenge
    const own = Object.keys(files).filter(f => KINDS[1].test(f) && mine(f));
    for (const f of Object.keys(files)) if (f.startsWith('sender-key-memory-') && !own.some(o => o.startsWith(`sender-key-${f.slice(18, -5)}--`))) delete files[f];
    if (!Object.keys(files).length) return null;
    return { id: creds.registrationId, z: zlib.gzipSync(JSON.stringify(files), { level: 9 }).toString('base64') };
}
/** Doosri pairing ki chabiyan nahi lagtin. Kitni files wapas ayin, woh ginti deta hai. */
async function unpack(dir, creds, packed) {
    if (!packed || !packed.z || packed.id !== creds.registrationId) return 0;
    const files = JSON.parse(zlib.gunzipSync(Buffer.from(packed.z, 'base64')).toString('utf8'));
    let n = 0;
    for (const [f, text] of Object.entries(files)) if (KINDS.some(k => k.test(f)) && f === path.basename(f)) { await fs.promises.writeFile(path.join(dir, f), text); n++; }
    return n;
}
module.exports = { pack, unpack };
