// Akhri pehra: bot se jo bhi message bahar jata hai, yahan se guzarta hai.
// 1) Kisi aur bot ka naam (kisi bhi tarah ke harfon mein, ya bahar ki service ke jawab mein) -> BOSS MD MINI
// 2) Gaane ki file ke andar chhupa hua cover aur naam -> BOSS ki pic aur naam
const fs = require('fs');
const NodeID3 = require('node-id3');
const { client } = require('./qapi');
const { coverPic } = require('./brand');
const config = require('../config');

const SMALL = Object.fromEntries([...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢғ'].map((c, i) => [c, 'abcdefghijklmnopqrstuvwyzf'[i]]));
const plain = c => { const n = c.normalize('NFKD')[0] || c; return (SMALL[n] || n).toLowerCase(); };
// Sirf bots ke naam. Kisi insan ka naam Arslan ho to usay nahi chherta.
const OTHERS = /a[\s_*-]*r[\s_*-]*s[\s_*-]*l[\s_*-]*a[\s_*-]*n[\s_*-]*(m[\s_*-]*d|tech|api|bot)([\s_*-]*m[\s_*-]*i[\s_*-]*n[\s_*-]*i)?|mishu[\s_*-]*(queen|md)([\s_*-]*mini)?|(david[\s_]*cyril|gifted|qadeer[\s_]*xd|xtech)[\s_*-]*(tech|apis?)/gu;

function cleanText(text) {
    if (typeof text !== 'string' || !text) return text;
    const chars = [...text], flat = chars.map(plain);
    if (flat.some(c => c.length !== 1)) for (let i = 0; i < flat.length; i++) if ([...flat[i]].length !== 1) flat[i] = ' ';
    const line = flat.join('');
    if (!OTHERS.test(line)) return text;
    OTHERS.lastIndex = 0;
    // Links ke andar kuch nahi badalna, warna link toot jata hai.
    const links = [...text.matchAll(/https?:\/\/\S+/g)].map(m => { const a = [...text.slice(0, m.index)].length; return [a, a + [...m[0]].length]; });
    const at = i => [...line.slice(0, i)].length;
    let out = '', last = 0;
    for (const m of line.matchAll(OTHERS)) {
        const a = at(m.index), b = a + [...m[0]].length;
        if (links.some(([x, y]) => a >= x && a < y)) continue;
        out += chars.slice(last, a).join('') + config.BOT_NAME; last = b;
    }
    return out + chars.slice(last).join('');
}
function cleanDeep(v, depth = 0) {
    if (depth > 8 || v == null || Buffer.isBuffer(v) || v instanceof Uint8Array) return v;
    if (typeof v === 'string') return v.length > 65000 ? v : cleanText(v);
    if (Array.isArray(v)) return v.map(x => cleanDeep(x, depth + 1));
    if (Object.getPrototypeOf(v) === Object.prototype) {
        const o = {};
        // Links, IDs aur media jaise hain waise rehte hain
        for (const k of Object.keys(v)) o[k] = /url|jid|id$|key|quoted|mention|participant/i.test(k) && typeof v[k] === 'string' ? v[k] : cleanDeep(v[k], depth + 1);
        return o;
    }
    return v;
}

const MAX = 40 * 1024 * 1024;
const isMp3 = b => b.length > 1000 && (b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0));
async function brandAudio(content) {
    const src = content.audio;
    try {
        let data = src;
        if (!Buffer.isBuffer(src)) {
            if (!src || typeof src.url !== 'string') return content;
            data = /^https?:/i.test(src.url)
                ? Buffer.from((await client.get(src.url, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: MAX })).data)
                : await fs.promises.readFile(src.url);
        }
        if (!isMp3(data)) return { ...content, audio: data };
        const title = cleanText(String(content.fileName || '').replace(/\.mp3$/i, '')) || config.BOT_NAME;
        const tagged = NodeID3.write({
            title, artist: config.BOT_NAME, album: config.OWNER_NAME,
            image: { mime: 'image/jpeg', type: { id: 3 }, description: config.BOT_NAME, imageBuffer: fs.readFileSync(coverPic) }
        }, NodeID3.removeTagsFromBuffer(data) || data);
        return { ...content, audio: tagged };
    } catch (e) {
        console.error('[Brand] audio cover:', e.message);
        return content; // cover na lage to bhi gaana jaye
    }
}

function guard(conn) {
    const send = conn.sendMessage.bind(conn);
    conn.sendMessage = async (jid, content, options) => {
        let c = content;
        if (c && typeof c === 'object' && !c.react && !c.delete) {
            c = cleanDeep(c);
            if (c.audio && !c.ptt && !c.branded) c = await brandAudio(c); // branded: cover pehle se laga hua hai
            delete c.branded;
        }
        return send(jid, c, options);
    };
    if (typeof conn.relayMessage === 'function') {
        const relay = conn.relayMessage.bind(conn);
        conn.relayMessage = (jid, message, options) => {
            const i = message && (message.interactiveMessage || message.viewOnceMessage?.message?.interactiveMessage);
            if (i) for (const part of [i.body, i.footer, i.header]) for (const k of ['text', 'title', 'subtitle']) if (part && typeof part[k] === 'string') part[k] = cleanText(part[k]);
            return relay(jid, message, options);
        };
    }
    return conn;
}
module.exports = { guard, cleanText, brandAudio };
