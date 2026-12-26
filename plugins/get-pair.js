// .pair: code isi bot se banta hai. Pehle number kisi aur ke server par bheja jata tha.
const axios = require('axios');
const { mishu } = require('../mishu');
const config = require('../config');
const { pic } = require('../lib/brand');
const { toWhatsApp } = require('../lib/phone');
const { sendInteractiveMessage } = require('../lib/buttons');

const site = () => (process.env.RENDER_EXTERNAL_URL || config.PAIR_SITE || '').replace(/\/$/, '');

mishu({
    pattern: 'pair', alias: ['getpair', 'clonebot', 'paircode'], desc: 'Get a code to link your own bot', category: 'tools', react: '🔗', filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    const P = config.PREFIX;
    if (!q) return reply(`🔗 *Link your own bot*\n\n${P}pair 03001234567\n\nOr use the site: ${site()}`);
    const number = toWhatsApp(q);
    if (!number) return reply(`❌ This number looks wrong. Example: *${P}pair 03001234567*`);
    let r;
    try {
        r = (await axios.get(`http://127.0.0.1:${process.env.PORT || 8000}/code`, { params: { number }, timeout: 60000, proxy: false, validateStatus: () => true })).data;
    } catch (_) { r = null; }
    if (r && r.status === 'already_connected') return reply(`✅ +${number} is already connected.`);
    if (!r || !r.code) return reply(`❌ Could not create a code. Try again in a minute.\n\nOr use the site: ${site()}`);
    const code = String(r.code).replace(/(.{4})(.{4})/, '$1-$2');
    await sendInteractiveMessage(conn, from, {
        image: { url: pic() },
        text: `🔗 *${config.BOT_NAME} pairing code*\n\n📱 Number: +${number}\n🔑 Code: *${code}*\n\n1. Open WhatsApp > Linked devices\n2. Link a device > Link with phone number instead\n3. Enter this code\n\nThe code expires soon.`,
        footer: `${config.BOT_NAME} by ${config.OWNER_NAME}`,
        interactiveButtons: [
            { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '📋 Copy code', copy_code: String(r.code) }) },
            { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🌐 Pairing site', url: site() }) }
        ]
    }, { quoted: mek });
});
