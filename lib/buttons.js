// WhatsApp buttons. Kisi wajah se button na ja sakein to wahi cheez saaf text mein chali jati hai,
// is liye command kabhi khali hath nahi lauti.
const gifted = require('gifted-btns');
const events = require('../mishu');
const config = require('../config');
const mediaCache = require('./mediaCache');
const { dress } = require('./design');
const { theme } = require('./themes');
const { prepareWAMessageMedia } = require('@whiskeysockets/baileys');

// Button library pic har dafa naye sire se upload karti thi, isi liye menu der se ata tha.
// Yahan pic cache se lagti hai: aik dafa upload, phir aik ghanta foran.
async function withPic(conn, content) {
    if (!content.image || !content.image.url || !content.interactiveButtons) return [conn, content];
    const { imageMessage } = await prepareWAMessageMedia({ image: content.image }, { upload: conn.waUploadToServer, mediaCache });
    const { image, ...rest } = content, sock = Object.create(conn);
    sock.relayMessage = (jid, message, options) => {
        const i = message.interactiveMessage || message.viewOnceMessage?.message?.interactiveMessage;
        if (i) i.header = { hasMediaAttachment: true, imageMessage };
        return conn.relayMessage(jid, message, options);
    };
    return [sock, rest];
}

function asCommand(id) {
    const s = String(id || ''), word = s.replace(/^[^a-z0-9]/i, '').split(' ')[0].toLowerCase();
    const known = events.commands.some(c => c.pattern === word || (c.alias || []).includes(word));
    return known && !s.startsWith(config.PREFIX) ? config.PREFIX + s : s;
}
function lineOf(btn) {
    let p = {};
    try { p = JSON.parse(btn.buttonParamsJson || '{}'); } catch (_) {}
    if (btn.name === 'single_select') {
        return (p.sections || []).flatMap(s => (s.rows || []).map(r => `║ ${r.title}: *${asCommand(r.id)}*`)).join('\n');
    }
    const title = p.display_text || btn.text || '';
    if (p.url) return `🔗 ${title}: ${p.url}`;
    if (p.copy_code) return `📋 ${title}:\n${p.copy_code}`;
    const id = p.id || btn.id;
    return id ? `║ ${title}: *${asCommand(id)}*` : title;
}
async function asText(conn, jid, { title, text, footer, image, buttons, interactiveButtons }, options) {
    const body = [title, text, (interactiveButtons || buttons || []).map(lineOf).filter(Boolean).join('\n'), footer && `> ${footer}`].filter(Boolean).join('\n\n');
    return conn.sendMessage(jid, image ? { image, caption: body } : { text: body }, options);
}
const safe = send => async (conn, jid, content = {}, options = {}) => {
    if (typeof content.text === 'string') content = { ...content, text: theme(dress(content.text), conn.bossCmd) };
    try { const [sock, c] = await withPic(conn, content); return await send(sock, jid, c, options); }
    catch (e) { console.log('[Buttons] text bheja:', e.message); return asText(conn, jid, content, options); }
};
/** Jurne ke baad apni pics pehle se upload kar deta hai. */
async function warmPics(conn, list) {
    for (const url of list) if (!mediaCache.get(`image:${url}`)) await prepareWAMessageMedia({ image: { url } }, { upload: conn.waUploadToServer, mediaCache }).catch(() => {});
}
module.exports = { warmPics, sendButtons: safe(gifted.sendButtons), sendInteractiveMessage: safe(gifted.sendInteractiveMessage) };
