const { mishu } = require('../mishu');
const config = require('../config');
const { bossBox } = require('../lib/style');

mishu({
    pattern: 'runtime', alias: ['uptime', 'alive', 'status', 'botinfo'], desc: 'Bot kitni dair se chal raha hai', category: 'main', react: '⏱️', filename: __filename
}, async (conn, mek, m, { from }) => {
    const s = Math.floor(process.uptime());
    await conn.sendMessage(from, { image: { url: require('../lib/brand').pic() }, caption: bossBox(config.BOT_NAME, [
        ['🟢', 'Status', 'Chal raha hai'],
        ['⏱️', 'Uptime', `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s`],
        ['💾', 'Memory', `${Math.round(process.memoryUsage().rss / 1048576)} MB`],
        ['👑', 'Owner', config.OWNER_NAME]
    ]) }, { quoted: mek });
});
