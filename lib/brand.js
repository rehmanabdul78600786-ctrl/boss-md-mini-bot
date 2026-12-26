// BOSS ki pehchan aik jagah: pics aur channel.
// Nayi pic lagani ho to assets/pics/ mein jpg ya png daal dein. Zyada hon to bot bari bari lagata hai.
const fs = require('fs');
const path = require('path');
const config = require('../config');

const DIR = path.join(__dirname, '..', 'assets', 'pics');
const RAW = 'https://raw.githubusercontent.com/rehmanabdul78600786-ctrl/boss-md-mini-bot/main/assets/pics/';
const files = fs.readdirSync(DIR).filter(f => /\.(jpe?g|png)$/i.test(f)).sort();
let turn = 0, channelJid = config.CHANNEL_JID || '';

const next = () => files[turn++ % files.length];

module.exports = {
    pic: () => path.join(DIR, next()),            // image: { url: pic() }
    picUrl: () => RAW + encodeURIComponent(next()), // jahan internet ka link zaroori ho
    setChannel(jid) {
        channelJid = jid;
        if (!config.CHANNEL_IDS.includes(jid)) config.CHANNEL_IDS.push(jid);
    },
    // Message ke upar "View channel" wali patti. Channel maloom na ho to patti nahi lagti.
    channel: () => channelJid ? { newsletterJid: channelJid, newsletterName: config.BOT_NAME, serverMessageId: 1 } : undefined
};
