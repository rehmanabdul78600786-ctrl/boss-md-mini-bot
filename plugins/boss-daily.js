// Rozmarra ki commands: sticker, afk, remind, tic tac toe, hisab, fancy likhai waghera. Sirf .tts bahar ke server (Google) par chalti hai.
const crypto = require('crypto');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { mishu } = require('../mishu');
const config = require('../config');
const S = require('../lib/groupStore');
const { bossBox, bold } = require('../lib/design');
const { theme } = require('../lib/themes');
const { user } = require('../lib/groupWatch');
const { make, sign } = require('../lib/sticker');
const { textSticker, aliveCard } = require('../lib/card');
const { client } = require('../lib/qapi');

const P = config.PREFIX || '.';
const num = n => String(n).replace(/\D/g, '');
const tag = j => `@${user(j)}`;
const add = (pattern, alias, category, desc, react, run) => mishu({ pattern, alias, category, desc, react, filename: __filename }, async (conn, mek, m, ctx) => {
    try { await run({ ...ctx, conn, mek, m, number: num(ctx.botNumber) }); } catch (e) { if (!e.friendly) mek.bossFail = e.message; console.error(`[${pattern}]`, e.message); await ctx.reply(`❌ ${e.friendly || e.message}`); }
});
const boss = run => ctx => (ctx.isOwner ? run(ctx) : ctx.reply('👑 Only the Boss can use this.'));

// ---------- Stickers ----------
async function media({ mek, quoted }) {
    if (quoted && ['image', 'video', 'sticker'].includes(quoted.type)) { const data = await quoted.download(); return data && { data, type: quoted.type, seconds: quoted.data?.seconds }; }
    const type = mek.message.imageMessage ? 'image' : mek.message.videoMessage ? 'video' : null; if (!type) return null;
    const parts = []; for await (const c of await downloadContentFromMessage(mek.message[`${type}Message`], type)) parts.push(c);
    return { data: Buffer.concat(parts), type, seconds: mek.message[`${type}Message`].seconds };
}
const names = q => { const [a, b] = q.split('|').map(x => x.trim()); return [a || undefined, b || undefined]; };
add('sticker', ['s', 'stiker', 'stic'], 'media', 'Photo or short video to sticker', '🎴', async ctx => {
    const f = await media(ctx); if (!f || f.type === 'sticker') return ctx.reply(`🎴 Reply to a photo or video, or send one with ${P}sticker`);
    await ctx.conn.sendMessage(ctx.from, { sticker: await make(f.data, f.type === 'video', ...names(ctx.q)) }, { quoted: ctx.mek });
});
add('take', ['steal', 'wm'], 'media', 'Put your name on a sticker', '🏷️', async ctx => {
    const f = await media(ctx); if (f?.type !== 'sticker') return ctx.reply(`🏷️ Reply to a sticker.\nExample: ${P}take Boss Pack | Abdul`);
    await ctx.conn.sendMessage(ctx.from, { sticker: await sign(f.data, ...names(ctx.q)) }, { quoted: ctx.mek });
});
add('ttp', ['attp', 'textsticker'], 'media', 'Text to gold sticker', '✍️', async ctx => {
    if (!ctx.q) return ctx.reply(`✍️ Example: ${P}ttp BOSS`);
    await ctx.conn.sendMessage(ctx.from, { sticker: await make(textSticker(ctx.q), false) }, { quoted: ctx.mek });
});
add('tts', ['say', 'speak'], 'media', 'Text to voice', '🗣️', async ({ conn, from, mek, q, args, reply }) => {
    const lang = /^[a-z]{2}$/.test(args[0] || '') && args.length > 1 ? args[0] : /[\u0600-\u06ff]/.test(q) ? 'ur' : 'en', text = lang === args[0] ? args.slice(1).join(' ') : q;
    if (!text) return reply(`🗣️ Example: ${P}tts Hello Boss\n${P}tts ur آپ کیسے ہیں`);
    const { data } = await client.get('https://translate.google.com/translate_tts', { params: { ie: 'UTF-8', client: 'tw-ob', tl: lang, q: text.slice(0, 200) }, responseType: 'arraybuffer', timeout: 15000, headers: { 'user-agent': 'Mozilla/5.0' } });
    await conn.sendMessage(from, { audio: Buffer.from(data), mimetype: 'audio/mpeg', branded: true }, { quoted: mek });
});

// ---------- Kaam ki cheezein ----------
/** Hisab: + - * / % ^ aur bracket. Koi code nahi chalta, sirf hindse. */
function calc(src) {
    const t = src.replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/,/g, '').match(/\d+\.?\d*|\.\d+|[-+*/%^()]|\S/g) || []; let i = 0, depth = 0;
    const bad = () => { throw Object.assign(new Error('calc'), { friendly: 'I could not read that sum.' }); };
    const atom = () => { if (++depth > 200) bad(); const x = t[i++]; let v; if (x === '-') v = -power(); else if (x === '+') v = power(); else if (x === '(') { v = sum(); if (t[i++] !== ')') bad(); } else if (/^[\d.]/.test(x || '')) v = Number(x); else bad(); depth--; return v; };
    const power = () => { const a = atom(); if (t[i] === '^') { i++; return a ** power(); } return a; };
    const product = () => { let a = power(); while ('*/%'.includes(t[i] || '#')) { const o = t[i++], b = power(); a = o === '*' ? a * b : o === '/' ? a / b : a % b; } return a; };
    const sum = () => { let a = product(); while ('+-'.includes(t[i] || '#')) a = t[i++] === '+' ? a + product() : a - product(); return a; };
    const v = sum(); if (i < t.length || !Number.isFinite(v)) bad(); return Number(v.toPrecision(12));
}
add('calc', ['calculate', 'math'], 'tools', 'Calculator', '🧮', async ({ q, reply }) => (q ? reply(`🧮 ${q}\n= *${calc(q).toLocaleString('en-US', { maximumFractionDigits: 10 })}*`) : reply(`🧮 Example: ${P}calc (250+50)*3`)));
const shift = (A, a, d) => s => [...s].map(c => { const n = c.charCodeAt(0); return n >= 65 && n <= 90 ? String.fromCodePoint(A + n - 65) : n >= 97 && n <= 122 ? String.fromCodePoint(a + n - 97) : d && n >= 48 && n <= 57 ? String.fromCodePoint(d + n - 48) : c; }).join('');
const FONTS = [bold, shift(0x1D400, 0x1D41A, 0x1D7CE), shift(0x1D468, 0x1D482), shift(0x1D4D0, 0x1D4EA), shift(0x1D56C, 0x1D586), shift(0x1D670, 0x1D68A, 0x1D7F6), shift(0xFF21, 0xFF41, 0xFF10), shift(0x1F150, 0x24D0), s => [...s].join('\u0336') + '\u0336', s => `꧁༺ ${s} ༻꧂`];
add('fancy', ['font', 'style'], 'tools', 'Write in 10 stylish fonts', '✒️', ({ q, reply }) => (q ? reply(FONTS.map((f, i) => `${i + 1}. ${f(q.slice(0, 80))}`).join('\n')) : reply(`✒️ Example: ${P}fancy Boss`)));
add('password', ['genpass'], 'tools', 'Make a strong password', '🔑', ({ args, reply }) => { const n = Math.min(40, Math.max(8, Number(args[0]) || 14)), a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#%&*+-='; return reply(`🔑 ${Array.from({ length: n }, () => a[crypto.randomInt(a.length)]).join('')}\n\nUse this in a private chat only.`); });

// ---------- Reminder: file mein mehfooz, server so jaye to jaagte hi bhejta hai ----------
const UNIT = { s: 1e3, m: 6e4, h: 36e5, d: 864e5 };
add('remind', ['reminder', 'remindme'], 'tools', 'Remind you later', '⏰', async ({ q, from, sender, number, reply }) => {
    const [, n, u, text] = q.match(/^(\d{1,4})\s*([smhd])[a-z]*\s+([\s\S]+)/i) || [], ms = n * UNIT[(u || '').toLowerCase()];
    if (!text || !ms || ms > 30 * UNIT.d) return reply(`⏰ Example: ${P}remind 10m call Ali\n\nUse s, m, h or d. Up to 30 days.`);
    const all = S.list(number, '_reminders'); if (all.filter(r => r.who === sender).length >= 10) return reply('⏰ You already have 10 reminders.');
    all.push({ at: Date.now() + ms, chat: from, who: sender, text: text.slice(0, 500) }); S.later(number);
    await reply(`⏰ Okay. I will remind you in ${n}${u.toLowerCase()}.`);
});
setInterval(async () => {
    for (const [number, conn] of S.conns) {
        if (!conn.user) continue;
        const all = S.list(number, '_reminders');
        for (const r of all.filter(x => x.at <= Date.now())) try {
            await conn.sendMessage(r.chat, { text: theme(bossBox('⏰ REMINDER', [tag(r.who), r.text]), { pattern: 'remind' }), mentions: [r.who] });
            all.splice(all.indexOf(r), 1); S.later(number);
        } catch (e) { r.at = Date.now() + 60000; if ((r.tries = (r.tries || 0) + 1) > 5) all.splice(all.indexOf(r), 1); }
    }
}, Number(process.env.REMIND_TICK_MS) || 15000).unref();

// ---------- AFK ----------
const ago = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 1440)}d`; };
add('afk', ['away'], 'tools', 'Tell people you are away', '😴', async ({ q, sender, number, reply }) => { S.set(number, '_afk', { [user(sender)]: { at: Date.now(), why: q.slice(0, 200) || 'Busy' } }); await reply(`😴 You are away: ${q.slice(0, 200) || 'Busy'}\nSend any message to come back.`); });

// ---------- Tic tac toe ----------
const games = new Map(), WIN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const FACE = { X: '❌', O: '⭕' }, KEY = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
const board = (g, line) => theme(bossBox('🎮 TIC TAC TOE', [`❌ ${tag(g.p[0])}`, `⭕ ${tag(g.p[1])}`, '', ...[0, 3, 6].map(i => g.b.slice(i, i + 3).map((c, k) => FACE[c] || KEY[i + k]).join(' ')), '', line]), { pattern: 'ttt' });
mishu({ pattern: 'ttt', alias: ['tictactoe', 'xo'], desc: 'Tic tac toe with a friend', category: 'fun', own: true, react: '🎮', filename: __filename }, async (conn, mek, m, { from, sender }) => {
    const id = `${conn.user?.id}|${from}`, foe = m.mentionedJid?.[0] || m.quoted?.participant;
    if (!foe || user(foe) === user(sender)) return conn.sendMessage(from, { text: bossBox('🎮 TIC TAC TOE', ['Tag a friend to play.', `Example: ${P}ttt @friend`]) }, { quoted: mek });
    const g = { p: [sender, foe], b: Array(9).fill(''), turn: 0, at: Date.now() }; games.set(id, g);
    g.key = (await conn.sendMessage(from, { text: board(g, `${tag(sender)}, your turn. Type 1 to 9.`), mentions: g.p }, { quoted: mek })).key;
});
mishu({ on: 'body', dontAddCommandList: true, filename: __filename }, async (conn, mek, m, { from, sender, body, botNumber }) => {
    // Khel ki chaal
    const id = `${conn.user?.id}|${from}`, g = games.get(id), n = Number(body.trim()) - 1;
    if (g && Date.now() - g.at > 600000) games.delete(id);
    else if (g && /^[1-9]$/.test(body.trim()) && user(sender) === user(g.p[g.turn]) && !g.b[n]) {
        g.b[n] = 'XO'[g.turn]; g.at = Date.now();
        const won = WIN.some(w => w.every(i => g.b[i] === g.b[n])), full = g.b.every(Boolean), who = g.p[g.turn];
        if (won || full) games.delete(id); else g.turn = 1 - g.turn;
        await conn.sendMessage(from, { text: board(g, won ? `🏆 ${tag(who)} wins!` : full ? '🤝 Draw. Both are bosses.' : `${tag(g.p[g.turn])}, your turn.`), mentions: g.p, edit: g.key });
    }
    // AFK: wapas aya, ya kisi ne door gaye hue ko tag kiya
    const number = num(botNumber || conn.user?.id?.split(':')[0]), away = S.get(number, '_afk'), me = user(sender);
    if (away[me] && !/^\S?(afk|away)\b/i.test(body)) { const t = away[me].at; S.set(number, '_afk', { [me]: null }); await conn.sendMessage(from, { text: theme(bossBox('👋 WELCOME BACK', `${tag(sender)}, you were away for ${ago(Date.now() - t)}.`), { pattern: 'afk' }), mentions: [sender] }, { quoted: mek }); }
    const called = [...(m.mentionedJid || []), m.quoted?.participant].filter(Boolean).find(j => away[user(j)] && user(j) !== me);
    if (called) await conn.sendMessage(from, { text: theme(bossBox('😴 AWAY', [tag(called), `📝 ${away[user(called)].why}`, `⏱️ ${ago(Date.now() - away[user(called)].at)} ago`]), { pattern: 'afk' }), mentions: [called] }, { quoted: mek });
});

// ---------- Boss ----------
add('del', ['delete', 'dlt'], 'group', 'Delete the message you reply to', '🗑️', async ({ conn, from, mek, isGroup, isAdmins, isOwner, isBotAdmins, reply }) => {
    const c = Object.values(mek.message).find(v => v?.contextInfo?.stanzaId)?.contextInfo; if (!c) return reply(`🗑️ Reply to a message with ${P}del`);
    if (!isOwner && !isAdmins) return reply('👑 Only group admins can use this.');
    const mine = !c.participant || [conn.user?.id, conn.user?.lid, conn.authState?.creds?.me?.lid].filter(Boolean).map(user).includes(user(c.participant));
    if (!mine && !(isGroup && isBotAdmins)) return reply('🛡️ I can delete other messages only when I am a group admin.');
    await conn.sendMessage(from, { delete: { remoteJid: from, id: c.stanzaId, fromMe: mine, ...(isGroup && !mine ? { participant: c.participant } : {}) } });
});
const target = ({ m, from, isGroup }) => m.mentionedJid?.[0] || m.quoted?.participant || (isGroup ? null : from);
for (const [name, icon] of [['block', '⛔'], ['unblock', '✅']]) add(name, [], 'owner', `${name === 'block' ? 'Block' : 'Unblock'} a person`, icon, boss(async ctx => { const j = target(ctx); if (!j) return ctx.reply(`${icon} Tag or reply to a person.`); await ctx.conn.updateBlockStatus(j, name); await ctx.reply(`${icon} ${name === 'block' ? 'Blocked' : 'Unblocked'}.`); }));
add('setpp', ['setdp', 'fullpp'], 'owner', 'Change the bot photo (reply to a photo)', '🖼️', boss(async ({ conn, quoted, reply }) => { if (quoted?.type !== 'image') return reply('🖼️ Reply to a photo.'); await conn.updateProfilePicture(conn.user.id, await quoted.download()); await reply('✅ New photo is set.'); }));
add('setbio', ['setabout'], 'owner', 'Change the bot about text', '📝', boss(async ({ conn, q, reply }) => { if (!q) return reply(`📝 Example: ${P}setbio Boss is online`); await conn.updateProfileStatus(q.slice(0, 139)); await reply('✅ Saved.'); }));
mishu({ pattern: 'alive', alias: ['boss'], desc: 'Is the bot awake', category: 'main', react: '👑', filename: __filename }, async (conn, mek, m, { from, pushname }) => {
    const s = Math.floor(process.uptime()), up = `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m`, mb = Math.round(process.memoryUsage().rss / 1048576), total = new Set(require('../mishu').commands.filter(c => c.pattern).map(c => c.pattern)).size;
    const h = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false })) % 24;
    let image; try { image = aliveCard({ name: pushname, up, mb, total }); } catch (_) { image = { url: require('../lib/brand').bossPic }; }
    await conn.sendMessage(from, { image, caption: bossBox('👑 BOSS IS ALIVE', [`${h < 5 ? '🌙 Late night' : h < 12 ? '🌅 Good morning' : h < 17 ? '☀️ Good afternoon' : '🌆 Good evening'}, *${pushname}*`, '', `⏱️ *Awake:* ${up}`, `⚔️ *Commands:* ${total}`, `🧠 *Memory:* ${mb} MB`, `🤴 *Boss:* ${config.OWNER_NAME}`, '', `📜 ${P}menu`, `🛡️ ${P}guard`, `🎭 ${P}funmenu`]) }, { quoted: mek });
});
