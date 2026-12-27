// Menu: list hamesha bot ki asli commands se banti hai, is liye koi command jhooti ya bhooli hui nahi hoti.
const { mishu, commands } = require('../mishu');
const config = require('../config');
const { pic, menuPic, categoryPic } = require('../lib/brand');
const { sendInteractiveMessage } = require('../lib/buttons');
const { bold, top, sign, LINE, MID } = require('../lib/design');
const { theme } = require('../lib/themes');
const { menuSong } = require('../lib/menuSong');

const GROUPS = [
    ['download', '📥', 'Downloads', ['download', 'music']],
    ['group', '🛡️', 'Group', ['group', 'security']],
    ['ai', '🤖', 'AI', ['ai']],
    ['audio', '🎧', 'Audio Effects', ['audio']],
    ['media', '🖼️', 'Media', ['media', 'utility', 'general']],
    ['tools', '🧰', 'Tools', ['tools']],
    ['fun', '🎮', 'Fun', ['fun']],
    ['settings', '⚙️', 'Settings', ['settings']],
    ['channel', '📢', 'Channel', ['channel', 'info']],
    ['owner', '👑', 'Owner', ['owner']],
    ['main', '⚡', 'Bot', ['main', 'misc']]
];
const LINES = {
    download: 'You ask, it arrives.', group: 'Your group, your rules.', ai: 'A brain that never sleeps.', audio: 'Bend the sound.',
    media: 'Photos, videos, stickers.', tools: 'Tools that get it done.', fun: 'Be the villain, then pose.', settings: 'Your bot, your way.',
    channel: 'News before everyone else.', owner: 'For the Boss only.', main: 'The core of the bot.'
};
const known = new Set(GROUPS.flatMap(g => g[3]));
const P = () => config.PREFIX || '.';
function listOf([, , , cats]) {
    const has = c => { const k = String(c.category).toLowerCase(); return cats.includes(k) || (cats.includes('misc') && !known.has(k)); };
    return [...new Set(commands.filter(c => c.pattern && !c.dontAddCommandList && has(c)).map(c => String(c.pattern)))].sort();
}
const total = () => GROUPS.reduce((n, g) => n + listOf(g).length, 0);
function uptime() {
    const m = Math.floor(process.uptime() / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return d ? `${d}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
}
const box = (title, lines) => `${top(bold(title))}\n${lines.map(l => `║ ${l}`).join('\n')}\n${LINE}`;
// Do do commands aik line mein, taake list lambi na ho
const pairs = list => list.reduce((out, c, i) => { if (i % 2) out[out.length - 1] += `  ✦  ${c}`; else out.push(`◈ ${c}`); return out; }, []);

const hour = () => Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false })) % 24;
const greet = () => { const h = hour(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function home(name) {
    const time = new Date().toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });
    return [
        `${greet()}, *${name}*\n_Welcome to the Boss lounge._`,
        [box(`👑 ${config.BOT_NAME}`, [`🤴 *Boss:* ${config.OWNER_NAME}`, `⚔️ *Commands:* ${total()}`, `⏱️ *Uptime:* ${uptime()}`, `🕒 *Time:* ${time}`]).replace(LINE, MID),
            `║ 🎵 *${P()}song* Atif Aslam\n║ 🎬 *${P()}video* funny cat\n║ 🎭 *${P()}angry* show your mood\n║ 📜 *${P()}menu all* full list\n${LINE}`].join('\n'),
        sign()
    ].join('\n\n');
}
const row = x => { const n = listOf(x); return { title: `${x[1]} ${x[2]}`, description: `${n.length} commands: ${n.slice(0, 3).map(c => P() + c).join(', ')}`, id: `${x[0]}menu` }; };
const pickList = title => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [{ title: 'Choose a category', rows: GROUPS.map(row) }] }) });
const link = (display_text, url) => ({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text, url }) });
const section = g => theme(box(`${g[1]} ${g[2]}`, [`_${LINES[g[0]]}_`, '', ...pairs(listOf(g).map(c => P() + c)), '', `⚡ *${listOf(g).length} commands*`]), { category: g[0], react: g[1] });
const footer = () => `${config.BOT_NAME} by ${config.OWNER_NAME}`;

async function show(conn, mek, { from, pushname }, want) {
    if (want === 'all') return conn.sendMessage(from, { image: { url: pic() }, caption: [...GROUPS.map(section), sign()].join('\n\n') }, { quoted: mek });
    const g = GROUPS.find(x => x[0] === want || x[2].toLowerCase() === want || x[3].includes(want));
    if (g) {
        return sendInteractiveMessage(conn, from, {
            image: { url: categoryPic(g[0]) }, text: section(g), footer: footer(),
            interactiveButtons: [pickList('📂 More categories')]
        }, { quoted: mek });
    }
    await sendInteractiveMessage(conn, from, {
        image: { url: menuPic() }, text: home(pushname || 'Boss'), footer: footer(),
        interactiveButtons: [pickList('📂 Open menu'), link('📢 Channel', config.CHANNEL_LINK), link('👥 Group', config.GROUP_LINK), link('👑 Owner', `https://wa.me/${[].concat(config.OWNER_NUMBER)[0]}`)]
    }, { quoted: mek });
    const song = await menuSong();
    if (song) await conn.sendMessage(from, { audio: { url: song }, mimetype: 'audio/mpeg', ptt: false, branded: true }, { quoted: mek });
}
mishu({
    pattern: 'menu', alias: ['help', 'cmds', 'commands', 'list', 'listmenu', 'menu2', 'qmenu', 'start'],
    desc: 'All commands', category: 'main', own: true, react: '👑', filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, (ctx.args[0] || '').toLowerCase()));
mishu({
    pattern: 'allmenu', alias: ['menuall', 'fullmenu'], desc: 'Full command list', category: 'main', own: true, react: '👑', filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, 'all'));
// .downloadmenu, .groupmenu ... (list mein nahi dikhte, bas chalte hain)
for (const g of GROUPS) mishu({
    pattern: `${g[0]}menu`, alias: [`${g[0]}-menu`, `menu_${g[0]}`], dontAddCommandList: true, category: 'main', own: true, react: g[1], filename: __filename
}, (conn, mek, m, ctx) => show(conn, mek, ctx, g[0]));
module.exports = { total, listOf, GROUPS };
