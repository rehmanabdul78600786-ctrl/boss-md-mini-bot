// BOSS ke naye plugins ka sanjha auzaar. Yeh file main aur mini dono bots mein aik jaisi hai.
const { mishu } = require('../mishu');
const config = require('../config');
const { bossBox } = require('./design');
const S = require('./groupStore');

const P = config.PREFIX || '.';
const user = j => String(j || '').split('@')[0].split(':')[0];
const tag = j => `@${user(j)}`;
const oops = text => Object.assign(new Error(text), { friendly: text });
const textOf = msg => msg?.conversation || msg?.extendedTextMessage?.text || msg?.imageMessage?.caption || msg?.videoMessage?.caption || '';

/** Nayi command. usage likha ho to khali command par tareeqa batati hai; reply kiya hua message bhi likhai ban jata hai. */
function add(pattern, alias, category, desc, react, usage, run) {
    mishu({ pattern, alias, category, desc, react, use: usage ? `${P}${pattern} ${usage}` : `${P}${pattern}`, own: true, filename: __filename }, async (conn, mek, m, ctx) => {
        const q = String(ctx.q || '').trim() || (usage ? textOf(ctx.quotedMessage).trim() : '');
        const box = (title, lines, mentions = []) => conn.sendMessage(ctx.from, { text: bossBox(title, lines.flatMap(l => String(l).split('\n'))), mentions }, { quoted: mek });
        const send = c => conn.sendMessage(ctx.from, c, { quoted: mek });
        const react2 = text => conn.sendMessage(ctx.from, { react: { text, key: mek.key } }).catch(() => {});
        if (usage && !q) return box(`${react} ${pattern.toUpperCase()}`, [desc, '', `Example: ${P}${pattern} ${usage}`]);
        try {
            await run({ ...ctx, conn, mek, m, q, args: q.split(/\s+/).filter(Boolean), box, send, mark: react2, number: String(ctx.botNumber || user(conn.user?.id)).replace(/\D/g, ''), target: String(m.mentionedJid?.[0] || m.quoted?.participant || '').replace(/:\d+@/, '@') || null });
        } catch (e) {
            if (!e.friendly) mek.bossFail = String(e.response?.status || e.message);
            if (!e.friendly) console.error(`[${pattern}]`, e.response?.status || e.message);
            await box(`${react} ${pattern.toUpperCase()}`, [e.friendly || '❌ This service is not answering right now. Please try again in a few minutes.']);
        }
    });
}
/** Photo: command ke sath bheji hui, ya jis par reply kiya. */
async function photo({ mek, quoted }) {
    if (quoted?.type === 'image' || quoted?.type === 'sticker') { const b = await quoted.download(); if (b?.length) return b; }
    if (mek.message?.imageMessage) {
        const parts = []; for await (const c of await require('@whiskeysockets/baileys').downloadContentFromMessage(mek.message.imageMessage, 'image')) parts.push(c);
        if (parts.length) return Buffer.concat(parts);
    }
    throw oops('🖼️ Reply to a photo with this command.');
}
module.exports = { add, photo, oops, user, tag, bossBox, S, P, mishu };
