// Site ke liye commands ki list: hamesha bot ki asli commands se, is liye ginti kabhi purani nahi hoti.
const { commands } = require('../mishu');
const config = require('../config');
const GROUPS = [['download', ['download', 'music']], ['group', ['group', 'security']], ['ai', ['ai']], ['audio', ['audio']], ['media', ['media', 'utility', 'general']], ['tools', ['tools']], ['fun', ['fun']], ['bot', ['settings', 'channel', 'info', 'owner', 'main', 'misc']]];
const plain = s => String(s || '').replace(/[^\p{L}\p{N}\p{P} +]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 90);
function commandList() {
    const seen = new Set(), list = [];
    for (const c of commands) {
        const name = String(c.pattern || ''); if (!/^[a-z0-9][\w-]*$/i.test(name) || c.dontAddCommandList || seen.has(name)) continue;
        seen.add(name);
        const cat = String(c.category).toLowerCase();
        list.push({ n: name, g: (GROUPS.find(g => g[1].includes(cat)) || ['bot'])[0], d: plain(c.desc), a: [].concat(c.alias || []).map(String).filter(x => /^[\w-]+$/.test(x)).slice(0, 6) });
    }
    return { prefix: config.PREFIX || '.', total: list.length, list: list.sort((a, b) => a.n.localeCompare(b.n)) };
}
module.exports = { commandList };
