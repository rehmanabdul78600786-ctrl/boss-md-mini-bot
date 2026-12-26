// Menu ke sath gaana. Apne gaane lagane hon to assets/songs/ mein mp3 daal dein, pehle wahi bajte hain.
// Internet wala gaana aik dafa utarta hai, us par BOSS ka cover lagta hai, phir wahi file bar bar chalti hai.
const fs = require('fs');
const os = require('os');
const path = require('path');
const config = require('../config');
const { brandAudio } = require('./brandGuard');

const DIR = path.join(__dirname, '..', 'assets', 'songs');
const own = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.mp3$/i.test(f)).map(f => path.join(DIR, f)) : [];
const list = own.length ? own : config.MENU_SONGS;
const ready = new Map(); // gaana -> Promise(file ka pata)
let turn = Math.floor(Math.random() * (list.length || 1));

async function prepare(src, i) {
    const { audio } = await brandAudio({ audio: { url: src }, fileName: `${config.BOT_NAME}.mp3` });
    if (!Buffer.isBuffer(audio)) throw new Error('gaana nahi utra');
    const file = path.join(os.tmpdir(), `boss-menu-${process.pid}-${i}.mp3`);
    await fs.promises.writeFile(file, audio);
    return file;
}
async function menuSong() {
    for (let tries = 0; tries < list.length; tries++) {
        const i = turn++ % list.length;
        if (!ready.has(i)) ready.set(i, prepare(list[i], i));
        try { return await ready.get(i); }
        catch (e) { ready.delete(i); console.log('[Menu] gaana:', e.message); }
    }
    return null;
}
module.exports = { menuSong };
