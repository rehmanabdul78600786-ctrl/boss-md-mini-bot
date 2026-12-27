// ============================================
// lib/live.js - har command ka live design
//
// main.js har command ko asli conn ki jagah yahan ka conn deta hai:
//   - har likhai aur caption BOSS design mein jati hai (lib/design.js)
//   - pehla jawab foran chalte hue bar ke sath khulta hai aur wahi message jawab ban jata hai
//   - AI sochte waqt chalta hua loader dikhata hai, wahi message jawab banta hai
//   - 'fun' commands ka jawab fun wali pic ke sath jata hai
// Bar sirf "kaam chal raha hai" batata hai, jhoote percent nahi.
// Command mein `own: true` ho (jaise .ping) to us ka apna design rehta hai.
// ============================================
const config = require('../config');
const design = require('./design');
const { bold, top, LINE } = design;
const { theme, iconOf } = require('./themes');
const { funPic } = require('./brand');

const wait = ms => new Promise(r => setTimeout(r, ms));
const LOAD_AFTER = 700;      // itni der mein jawab na aye to loader
const MAX_BUSY = 6;          // aik waqt mein itne animation, zyada rush ho to seedha jawab
const quiet = new Set();     // jin numbers ne .animation off kiya
let busy = 0;

const THINKING = ['🧠 Thinking', '💡 Building the answer', '✍️ Writing'];

// Chalta hua bar: roshan khane aage barhte rehte hain
const bar = (i, n = 12) => Array.from({ length: n }, (_, k) => (((k - i * 2) % n) + n) % n < 4 ? '▰' : '▱').join('');
const fill = (part, n = 12) => '▰'.repeat(Math.round(part * n)) + '▱'.repeat(n - Math.round(part * n));
const titleOf = cmd => `${iconOf(cmd)} ${String(cmd.pattern).toUpperCase()}`;
const card = (cmd, ...lines) => theme(`${top(bold(titleOf(cmd)))}\n${lines.map(l => `║ ${l}`).join('\n')}\n${LINE}`, cmd);
const loader = (cmd, i) => {
    return card(cmd, bar(i), `${THINKING[Math.min(Math.floor(i / 2), THINKING.length - 1)]}${'.'.repeat(i % 3 + 1)}`);
};
const ready = cmd => card(cmd, fill(1), '✅ Ready, Boss');

function live(conn, mek, m, cmd, { from, number }) {
    const on = !cmd.own && config.LIVE_ANIMATION !== 'false' && !quiet.has(number) && busy < MAX_BUSY;
    const fun = !cmd.own && String(cmd.category).toLowerCase() === 'fun';
    const dress = x => theme(design.dress(x), cmd), frame = (x, title) => theme(design.frame(x, title), cmd);
    const proxy = Object.create(conn, { bossCmd: { value: cmd } }), pics = new Set();
    let key = null, opened = false, stopped = !on, running = null, closed = false, wake = () => {};
    if (on) busy += 1;
    const free = () => { if (on && !closed) { closed = true; busy -= 1; } };

    // Likhai bhejna ya badalna. Fun commands mein yehi likhai pic ka caption ban jati hai.
    const post = async (text, extra, options) => {
        if (!fun) return conn.sendMessage(from, { ...extra, text }, options);
        const sent = await conn.sendMessage(from, { ...extra, image: { url: funPic }, caption: text }, options);
        if (sent && sent.key) pics.add(sent.key.id);
        return sent;
    };
    const edit = (text, extra, k = key) => conn.sendMessage(from, pics.has(k.id) ? { ...extra, image: { url: funPic }, caption: text, edit: k } : { ...extra, text, edit: k });
    // stop() isay foran jaga deta hai, taake loader ki wajah se jawab der se na jaye
    const nap = ms => new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });

    async function spin() {
        await nap(LOAD_AFTER);
        if (stopped) return;
        try {
            key = (await post(loader(cmd, 0), {}, { quoted: mek })).key;
            for (let i = 1; !stopped && i < 24; i++) {
                await nap(i < 8 ? 1000 : 3000);   // zyada der ho to aahista
                if (!stopped) await edit(loader(cmd, i));
            }
        } catch (e) { console.log('[Live]', e.message); }
    }
    // Sirf AI: gaana aur video ke liye reaction kaafi hai, alag "dhoond raha hoon" message nahi
    if (on && String(cmd.category).toLowerCase() === 'ai') running = spin();
    const stop = async () => { stopped = true; wake(); if (running) { await Promise.race([running, wait(4000)]); running = null; } };
    const settle = async text => {
        await stop();
        if (key && !opened) { opened = true; await edit(text).catch(() => {}); }
        opened = true;
    };

    // Likhai wala jawab khulta hua
    async function open(content, options) {
        const text = frame(content.text, titleOf(cmd)), rest = { ...content }; delete rest.text;
        await stop();
        const plain = () => post(text, rest, options);
        const tags = content.mentions && content.mentions.length;
        // Tag edit karne se notification nahi jati, is liye tag wala jawab naye message mein jata hai.
        if (tags && (key || !fun)) await settle(ready(cmd));
        if (!on || opened) { opened = true; return plain(); }
        opened = true;
        let sent = { key };
        try {
            if (!key) {
                const names = tags ? [content.mentions.map(j => `@${String(j).split('@')[0]}`).join(' ')] : [];
                sent = await post(card(cmd, fill(0.35), ...names), tags ? { mentions: content.mentions } : {}, options);
                key = sent && sent.key;
                if (!key) return plain();
                await wait(150); await edit(card(cmd, fill(0.8), ...names), tags ? { mentions: content.mentions } : {}); await wait(150);
            }
            if (String(cmd.category).toLowerCase() === 'ai' && content.text.length > 80) {
                const words = content.text.split(/(?<=\s)/), steps = Math.min(4, Math.ceil(words.length / 12));
                for (let i = 1; i < steps; i++) { await edit(`${theme(top(bold(titleOf(cmd))), cmd)}\n\n${words.slice(0, Math.floor(words.length * i / steps)).join('')}▌`); await wait(350); }
            }
            await edit(text, rest);
            return sent;
        } catch (e) { console.log('[Live]', e.message); return plain(); }   // edit na chale to jawab phir bhi jaye
    }

    // Apna design rakhne wali commands: animation un ki apni, sirf frame ka libaas lagta hai
    if (cmd.own) proxy.sendMessage = (jid, content, options) => {
        if (content && typeof content === 'object') for (const k of ['text', 'caption']) if (typeof content[k] === 'string') content = { ...content, [k]: theme(content[k], cmd) };
        return conn.sendMessage(jid, content, options);
    };
    if (!cmd.own) proxy.sendMessage = async (jid, content, options) => {
        if (!content || typeof content !== 'object' || content.react || content.delete) return conn.sendMessage(jid, content, options);
        if (content.edit) {
            if (typeof content.text !== 'string') return conn.sendMessage(jid, content, options);
            const { text, edit: k, ...rest } = content;
            return jid === from ? edit(frame(text, titleOf(cmd)), rest, k) : conn.sendMessage(jid, { ...content, text: dress(text) }, options);
        }
        if (typeof content.caption === 'string') content = { ...content, caption: dress(content.caption) };
        if (jid !== from) return conn.sendMessage(jid, typeof content.text === 'string' ? { ...content, text: dress(content.text) } : content, options);
        if (typeof content.text === 'string') return open(content, options);
        await settle(ready(cmd));
        return conn.sendMessage(jid, content, options);
    };
    if (!cmd.own && typeof conn.relayMessage === 'function') proxy.relayMessage = async (jid, message, options) => {
        if (jid === from) await settle(ready(cmd));
        return conn.relayMessage(jid, message, options);
    };
    const reply = text => proxy.sendMessage(from, { text: String(text) }, { quoted: mek });
    if (m) m.reply = (text, chat = from, options = {}) => proxy.sendMessage(chat, { text: String(text) }, { quoted: mek, ...options });
    return {
        conn: proxy, reply,
        // Command khatam: loader kabhi latka hua na rahe
        async end(error) {
            if (error) { try { await reply(`❌ ${error}`); } catch (_) {} }
            await settle(card(cmd, '✅ Done, Boss'));
            free();
        }
    };
}
module.exports = { live, setQuiet: (number, off) => (off ? quiet.add(number) : quiet.delete(number)), isQuiet: n => quiet.has(n) };
