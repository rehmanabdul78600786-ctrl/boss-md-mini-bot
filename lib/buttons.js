// "gifted-btns" ki jagah. Woh nayi Baileys ke sath toot chuka tha aur command crash hoti thi.
// Buttons ki cheezein yahan saaf text ban kar jati hain, jo har phone par dikhta hai.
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
    const title = p.display_text || btn.text || (btn.buttonText && btn.buttonText.displayText) || '';
    if (p.url) return `🔗 ${title}: ${p.url}`;
    if (p.copy_code) return `📋 ${title}:\n${p.copy_code}`;
    const id = p.id || btn.id || btn.buttonId;
    return id ? `┃ ${title}: *${asCommand(id)}*` : title;
}
async function send(conn, jid, { title, text, caption, footer, image, buttons, interactiveButtons } = {}, options = {}) {
    const body = [title, text || caption, (interactiveButtons || buttons || []).map(lineOf).filter(Boolean).join('\n'), footer && `> ${footer}`].filter(Boolean).join('\n\n');
    return conn.sendMessage(jid, image ? { image, caption: body } : { text: body }, options);
}
module.exports = { sendButtons: send, sendInteractiveMessage: send };
