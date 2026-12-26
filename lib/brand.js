// BOSS ki pehchan aik jagah: pics, channel aur naam.
//   assets/connect.jpg  bot jurne ka message
//   assets/menu-pics/   .menu (bari bari)
//   assets/boss.jpg     category menus
//   assets/fun.jpg      mazahiya commands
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
const MENU = path.join(ASSETS, 'menu-pics');
const menus = fs.readdirSync(MENU).filter(f => /\.(jpe?g|png)$/i.test(f)).sort().reverse();
let turn = 0, menuTurn = 0, channelJid = config.CHANNEL_JID || '';

module.exports = {
    // Jurte hi upload hone wali pics, taake pehla jawab bhi foran jaye
    warm: () => [...menus.map(f => path.join(MENU, f)), ...['boss.jpg', 'fun.jpg', 'owner.jpg', 'song.jpg'].map(f => path.join(ASSETS, f)), ...files.map(f => path.join(DIR, f))],
    pic: () => path.join(DIR, files[turn++ % files.length]),
    menuPic: () => path.join(MENU, menus[menuTurn++ % menus.length]),
    bossPic: path.join(ASSETS, 'boss.jpg'),
    funPic: path.join(ASSETS, 'fun.jpg'),
    ownerPic: path.join(ASSETS, 'owner.jpg'),
    songPic: path.join(ASSETS, 'song.jpg'),
    coverPic: path.join(ASSETS, 'cover.jpg'),
    categoryPic: name => path.join(ASSETS, name === 'fun' ? 'fun.jpg' : name === 'owner' ? 'owner.jpg' : 'boss.jpg'),
    setChannel(jid) {
        channelJid = jid;
        if (!config.CHANNEL_IDS.includes(jid)) config.CHANNEL_IDS.push(jid);
    },
    // Message ke upar "View channel" wali patti. Channel maloom na ho to patti nahi lagti.
    channel: () => channelJid ? { newsletterJid: channelJid, newsletterName: config.BOT_NAME, serverMessageId: 1 } : undefined
};
