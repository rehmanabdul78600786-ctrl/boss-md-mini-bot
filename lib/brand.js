// BOSS ki pehchan aik jagah: pics, channel aur naam.
//   assets/connect.jpg  bot jurne ka message
//   assets/menu.jpg     .menu
//   assets/owner.jpg    .owner
//   assets/pics/        baqi sab commands (zyada pics daalein to bari bari lagti hain)
//   assets/song.jpg     .song, .spotify, .lyrics
//   assets/cover.jpg    mp3 ke andar ka cover (chakor)
const fs = require('fs');
const path = require('path');
const config = require('../config');

const ASSETS = path.join(__dirname, '..', 'assets');
const DIR = path.join(ASSETS, 'pics');
const files = fs.readdirSync(DIR).filter(f => /\.(jpe?g|png)$/i.test(f)).sort();
let turn = 0, channelJid = config.CHANNEL_JID || '';

module.exports = {
    pic: () => path.join(DIR, files[turn++ % files.length]),
    menuPic: path.join(ASSETS, 'menu.jpg'),
    ownerPic: path.join(ASSETS, 'owner.jpg'),
    songPic: path.join(ASSETS, 'song.jpg'),
    coverPic: path.join(ASSETS, 'cover.jpg'),
    categoryPic: name => path.join(ASSETS, 'menu', `${name}.jpg`),
    setChannel(jid) {
        channelJid = jid;
        if (!config.CHANNEL_IDS.includes(jid)) config.CHANNEL_IDS.push(jid);
    },
    // Message ke upar "View channel" wali patti. Channel maloom na ho to patti nahi lagti.
    channel: () => channelJid ? { newsletterJid: channelJid, newsletterName: config.BOT_NAME, serverMessageId: 1 } : undefined
};
