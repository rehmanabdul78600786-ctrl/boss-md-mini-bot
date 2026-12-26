// Menu: list hamesha bot ki asli commands se banti hai, is liye koi command jhooti ya bhooli hui nahi hoti.
const { mishu, commands } = require('../mishu');
const config = require('../config');
const { pic } = require('../lib/brand');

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

function home(name) {
    const time = new Date().toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });
    return [
        box(`👑 ${config.BOT_NAME}`, [`👤 ${name}`, `⚡ ${total()} commands`, `⏱️ Chal raha hai: ${uptime()}`, `🕒 ${time}`]),
        box('📂 MENU', GROUPS.map(g => `${g[1]} ${P()}menu ${g[0]} (${listOf(g).length})`)),
        `Sab aik sath: *${P()}menu all*\nMisaal: *${P()}audio Atif Aslam*`,
        `📢 ${config.CHANNEL_LINK}\n👥 ${config.GROUP_LINK}`, foot()
    ].join('\n\n');
}
const section = g => box(`${g[1]} ${g[2]}`, listOf(g).map(c => P() + c));

async function show(conn, mek, { from, pushname }, want) {
    const g = GROUPS.find(x => x[0] === want || x[2].toLowerCase() === want || x[3].includes(want));
    const caption = want === 'all' ? [...GROUPS.map(section), foot()].join('\n\n') : g ? [section(g), foot()].join('\n\n') : home(pushname || 'Boss');
    try { await conn.sendMessage(from, { image: { url: pic() }, caption }, { quoted: mek }); }
    catch (e) { await conn.sendMessage(from, { text: caption }, { quoted: mek }); }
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
