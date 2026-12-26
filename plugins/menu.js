// Menu: list hamesha bot ki asli commands se banti hai, is liye koi command jhooti ya bhooli hui nahi hoti.
const { mishu, commands } = require('../mishu');
const config = require('../config');
const { pic, menuPic, categoryPic } = require('../lib/brand');
const { sendInteractiveMessage } = require('../lib/buttons');
const { menuSong } = require('../lib/menuSong');

const GROUPS = [
    ['download', '📥', 'Downloads', ['download', 'music']],
    ['group', '🛡️', 'Group', ['group', 'security']],
    ['ai', '🤖', 'AI', ['ai']],
    ['audio', '🎧', 'Audio asar', ['audio']],
    ['media', '🖼️', 'Media', ['media', 'utility', 'general']],
    ['tools', '🧰', 'Tools', ['tools']],
    ['fun', '🎮', 'Mazay', ['fun']],
    ['settings', '⚙️', 'Settings', ['settings']],
    ['channel', '📢', 'Channel', ['channel', 'info']],
    ['owner', '👑', 'Owner', ['owner']],
    ['main', '⚡', 'Bot', ['main', 'misc']]
];
const known = new Set(GROUPS.flatMap(g => g[3]));
const P = () => config.PREFIX || '.';
function listOf([, , , cats]) {
    const has = c => { const k = String(c.category).toLowerCase(); return cats.includes(k) || (cats.includes('misc') && !known.has(k)); };
    return [...new Set(commands.filter(c => c.pattern && !c.dontAddCommandList && has(c)).map(c => String(c.pattern)))].sort();
}
const total = () => GROUPS.reduce((n, g) => n + listOf(g).length, 0);
function uptime() {
    const m = Math.floor(process.uptime() / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return d ? `${d} din ${h % 24} ghante` : h ? `${h} ghante ${m % 60} minute` : `${m} minute`;
}
const box = (title, lines) => `╭━━〔 ${title} 〕━━⬣\n${lines.map(l => `┃ ${l}`).join('\n')}\n╰━━━━━━━━━━━━━⬣`;
const foot = () => `> 👑 *${config.BOT_NAME}* by ${config.OWNER_NAME}`;

const hour = () => Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false })) % 24;
const greet = () => { const h = hour(); return h < 5 ? 'Shab bakhair' : h < 12 ? 'Subah bakhair' : h < 17 ? 'Assalam o Alaikum' : h < 20 ? 'Shaam bakhair' : 'Shab bakhair'; };

function home(name) {
    const time = new Date().toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });
    return [
        `${greet()}, *${name}* 👑`,
        box(`👑 ${config.BOT_NAME}`, [`⚡ *Commands:* ${total()}`, `⏱️ *Uptime:* ${uptime()}`, `🕒 *Waqt:* ${time}`, `🤴 *Owner:* ${config.OWNER_NAME}`]),
        `🎵 *${P()}song* Atif Aslam\n🎬 *${P()}video* funny cat\n📜 *${P()}menu all* sari commands aik sath`
    ].join('\n\n');
}
const row = x => { const n = listOf(x); return { title: `${x[1]} ${x[2]}`, description: `${n.length} commands: ${n.slice(0, 3).map(c => P() + c).join(', ')}`, id: `${x[0]}menu` }; };
const pickList = title => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [{ title: 'Category chunein', rows: GROUPS.map(row) }] }) });
const link = (display_text, url) => ({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text, url }) });
const section = g => box(`${g[1]} ${g[2]}`, listOf(g).map(c => P() + c));
const footer = () => `${config.BOT_NAME} by ${config.OWNER_NAME}`;

async function show(conn, mek, { from, pushname }, want) {
    if (want === 'all') return conn.sendMessage(from, { image: { url: pic() }, caption: [...GROUPS.map(section), foot()].join('\n\n') }, { quoted: mek });
    const g = GROUPS.find(x => x[0] === want || x[2].toLowerCase() === want || x[3].includes(want));
    if (g) {
        return sendInteractiveMessage(conn, from, {
            image: { url: categoryPic(g[0]) }, text: section(g), footer: footer(),
            interactiveButtons: [pickList('📂 Doosri category')]
        }, { quoted: mek });
    }
    await sendInteractiveMessage(conn, from, {
        image: { url: menuPic }, text: home(pushname || 'Boss'), footer: footer(),
        interactiveButtons: [pickList('📂 Menu kholein'), link('📢 Channel', config.CHANNEL_LINK), link('👥 Group', config.GROUP_LINK), link('👑 Owner', `https://wa.me/${[].concat(config.OWNER_NUMBER)[0]}`)]
    }, { quoted: mek });
    const song = await menuSong();
    if (song) await conn.sendMessage(from, { audio: { url: song }, mimetype: 'audio/mpeg', ptt: false, branded: true }, { quoted: mek });
}
mishu({
    pattern: 'menu', alias: ['help', 'cmds', 'commands', 'list', 'listmenu', 'menu2', 'qmenu', 'start'],
    desc: 'Sari commands', category: 'main', react: '👑', filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, (ctx.args[0] || '').toLowerCase()));
mishu({
    pattern: 'allmenu', alias: ['menuall', 'fullmenu'], desc: 'Sari commands aik sath', category: 'main', react: '👑', filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, 'all'));
// .downloadmenu, .groupmenu ... (list mein nahi dikhte, bas chalte hain)
for (const g of GROUPS) mishu({
    pattern: `${g[0]}menu`, alias: [`${g[0]}-menu`, `menu_${g[0]}`], dontAddCommandList: true, category: 'main', react: g[1], filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, g[0]));
module.exports = { total, listOf, GROUPS };
