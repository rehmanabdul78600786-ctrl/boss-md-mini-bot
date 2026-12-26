// WhatsApp buttons. Kisi wajah se button na ja sakein to wahi cheez saaf text mein chali jati hai,
// is liye command kabhi khali hath nahi lauti.
const gifted = require('gifted-btns');
const events = require('../mishu');
const config = require('../config');

function asCommand(id) {
    const s = String(id || ''), word = s.replace(/^[^a-z0-9]/i, '').split(' ')[0].toLowerCase();
    const known = events.commands.some(c => c.pattern === word || (c.alias || []).includes(word));
    return known && !s.startsWith(config.PREFIX) ? config.PREFIX + s : s;
}
function lineOf(btn) {
    let p = {};
    try { p = JSON.parse(btn.buttonParamsJson || '{}'); } catch (_) {}
    if (btn.name === 'single_select') {
        return (p.sections || []).flatMap(s => (s.rows || []).map(r => `┃ ${r.title}: *${asCommand(r.id)}*`)).join('\n');
    }
    const title = p.display_text || btn.text || '';
    if (p.url) return `🔗 ${title}: ${p.url}`;
    if (p.copy_code) return `📋 ${title}:\n${p.copy_code}`;
    const id = p.id || btn.id;
    return id ? `┃ ${title}: *${asCommand(id)}*` : title;
}
async function asText(conn, jid, { title, text, footer, image, buttons, interactiveButtons }, options) {
    const body = [title, text, (interactiveButtons || buttons || []).map(lineOf).filter(Boolean).join('\n'), footer && `> ${footer}`].filter(Boolean).join('\n\n');
    return conn.sendMessage(jid, image ? { image, caption: body } : { text: body }, options);
}
const safe = send => async (conn, jid, content = {}, options = {}) => {
    try { return await send(conn, jid, content, options); }
    catch (e) { console.log('[Buttons] text bheja:', e.message); return asText(conn, jid, content, options); }
};
module.exports = { sendButtons: safe(gifted.sendButtons), sendInteractiveMessage: safe(gifted.sendInteractiveMessage) };
