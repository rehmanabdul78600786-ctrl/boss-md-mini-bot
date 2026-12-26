// WhatsApp ki chabiyan (pre-key, group ki sender-key, waghera) aik chhoti file mein, GitHub par rakhne ke liye.
// Pehle sirf creds.json save hota tha. Restart ke baad group ki chabi gum ho jati thi aur bot group ka koi message nahi khol pata tha.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const MAX = 600 * 1024; // GitHub 1 MB se bari file seedha nahi parhta
// Zaroori pehle. `session-` aur `sender-key-memory-` nahi rakhte: purani ho kar ghalat ginti deti hain, WhatsApp khud nayi bana leta hai.
const KINDS = [/^app-state-sync-key-.*\.json$/, /^sender-key-(?!memory-).*\.json$/, /^pre-key-.*\.json$/, /^lid-mapping-.*\.json$/];

/** Bot ki apni group chabi bhi nahi rakhte: naye sire se bane to sab members ko foran milti hai. */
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
        if (kind === KINDS[1] && mine(f)) continue;
        const text = await fs.promises.readFile(path.join(dir, f), 'utf8').catch(() => null);
        if (!text) continue;
        if ((size += text.length) > MAX * 1.2) break;
        files[f] = text;
    }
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
