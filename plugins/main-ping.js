const { mishu } = require('../mishu');
const config = require('../config');

// Aik jawab. Pehle yeh 30 second tak har second tasveer dobara bhejta tha, jis se free server ruk jata tha.
mishu({
    pattern: 'ping', alias: ['ping2', 'ping3', 'speed', 'pong', 'latency'], desc: 'Bot ki raftaar', category: 'main', react: '⚡', filename: __filename
}, async (conn, mek, m, { from }) => {
    const start = Date.now();
    const sent = await conn.sendMessage(from, { text: '⚡ Check ho raha hai' }, { quoted: mek });
    const text = `👑 *${config.BOT_NAME}*\n⚡ Raftaar: *${Date.now() - start} ms*`;
    await conn.sendMessage(from, { text, edit: sent.key });
});
