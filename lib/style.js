// ============================================
// 👑 BOSS MD MINI — STYLE HELPER
// 🧑‍💻 Owner: Abdul Rehman
// ⚡ One consistent design for every plugin
// ============================================

let config;
try { config = require('../config'); } catch (_) { config = {}; }

const BRAND = config.BOT_NAME || 'BOSS MD MINI';
const SITE = config.WEBSITE || 'https://boss-abdul-rehman.vercel.app';

// the signature line printed under every reply
const FOOTER = `> 👑 *${BRAND}* • ${SITE}`;

const topLine = '╔══❰ 👑 %T ❱══⬣';
const botLine = '╚══════════════════⬣';

/**
 * Boxed list message.
 * @param {string} title
 * @param {Array<[emoji,label,value]>} rows
 * @param {string|null} footer
 */
function bossBox(title, rows = [], footer = FOOTER) {
    // Kuch plugins (title, 'text', '✅') bhejte hain
    if (typeof rows === 'string') { rows = [[footer === FOOTER ? '•' : footer, rows]]; footer = FOOTER; }
    const body = rows
        .map(([emoji, label, value]) =>
            value === undefined || value === '' || value === null
                ? `║ ${emoji} ${label}`
                : `║ ${emoji} *${label}:* ${value}`)
        .join('\n');
    return [
        topLine.replace('%T', title),
        body,
        botLine,
        '',
        footer,
    ].filter(x => x !== undefined).join('\n');
}

/** Plain text wrapped in the brand frame. */
function bossText(text, title = null) {
    const head = title ? topLine.replace('%T', title) + '\n' : `${topLine.replace('%T', BRAND)}\n`;
    const body = String(text).split('\n').map(l => `║ ${l}`).join('\n');
    return `${head}${body}\n${botLine}\n\n${FOOTER}`;
}

const bossSuccess = (m) => bossText(`✅ ${m}`, 'Sᴜᴄᴄᴇss');
const bossError   = (m) => bossText(`❌ ${m}`, 'Eʀʀᴏʀ');
const bossWarning = (m) => bossText(`⚠️ ${m}`, 'Wᴀʀɴɪɴɢ');
const bossInfo    = (m) => bossText(`💡 ${m}`, 'Iɴꜰᴏ');

// ── backward-compatible aliases (old plugins call girl*) ──
module.exports = {
    FOOTER, BRAND, SITE,
    bossBox, bossText, bossSuccess, bossError, bossWarning, bossInfo,
    bossBox:     bossBox,
    bossBoxAlt:  bossBox,
    bossBox:    bossBox,
    bossText: bossText,
    bossSuccess: bossSuccess,
    bossError:   bossError,
    bossWarning: bossWarning,
    bossInfo:    bossInfo,
};
