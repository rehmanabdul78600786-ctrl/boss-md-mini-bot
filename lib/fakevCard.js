// Jawab ke upar wala chhota card: BOSS ka naam aur number.
const config = require('../config');
const number = [].concat(config.OWNER_NUMBER)[0];

module.exports = {
    fakevCard: {
        key: { fromMe: false, participant: `${number}@s.whatsapp.net`, remoteJid: 'status@broadcast', id: 'BOSSMDMINI' },
        message: {
            contactMessage: {
                displayName: `👑 ${config.BOT_NAME}`,
                vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${config.OWNER_NAME}\nORG:${config.BOT_NAME};\nTEL;type=CELL;type=VOICE;waid=${number}:+${number}\nEND:VCARD`
            }
        }
    }
};
