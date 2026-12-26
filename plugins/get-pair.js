// .pair: code isi bot se banta hai. Pehle number kisi aur ke server par bheja jata tha.
const axios = require('axios');
const { mishu } = require('../mishu');
const config = require('../config');
const { pic } = require('../lib/brand');
const { toWhatsApp } = require('../lib/phone');
const { sendInteractiveMessage } = require('../lib/buttons');

const site = () => (process.env.RENDER_EXTERNAL_URL || config.PAIR_SITE || '').replace(/\/$/, '');

mishu({
    pattern: 'pair', alias: ['getpair', 'clonebot', 'paircode'], desc: 'Apna bot jorne ka code', category: 'tools', react: '🔗', filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    const P = config.PREFIX;
    if (!q) return reply(`🔗 *Apna bot jorein*\n\n${P}pair 03001234567\n\nYa yahan se: ${site()}`);
    const number = toWhatsApp(q);
    if (!number) return reply(`Yeh number theek nahi lag raha. Aise likhein: *${P}pair 03001234567*`);
    let r;
    try {
        r = (await axios.get(`http://127.0.0.1:${process.env.PORT || 8000}/code`, { params: { number }, timeout: 60000, proxy: false, validateStatus: () => true })).data;
    } catch (_) { r = null; }
    if (r && r.status === 'already_connected') return reply(`✅ +${number} pehle se jura hua hai.`);
    if (!r || !r.code) return reply(`❌ ${(r && r.message) || 'Code nahi ban saka.'}\n\nYahan se koshish karein: ${site()}`);
    const code = String(r.code).replace(/(.{4})(.{4})/, '$1-$2');
    await sendInteractiveMessage(conn, from, {
        image: { url: pic() },
        text: `🔗 *${config.BOT_NAME} ka code*\n\n📱 Number: +${number}\n🔑 Code: *${code}*\n\n1. WhatsApp mein Linked devices kholein\n2. Link a device, phir Link with phone number instead\n3. Yeh code likhein\n\nCode thori der baad khatam ho jata hai.`,
        footer: `${config.BOT_NAME} by ${config.OWNER_NAME}`,
        interactiveButtons: [
            { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '📋 Code copy karein', copy_code: String(r.code) }) },
            { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🌐 Pairing site', url: site() }) }
        ]
    }, { quoted: mek });
});
