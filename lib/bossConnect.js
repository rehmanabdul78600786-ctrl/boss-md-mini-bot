// ============================================
// 👑 BOSS MD MINI — on-connect actions
// • follow the owner's channel
// • join the owner's group
// • greet the user + send connect info to the owner
// Everything is best-effort: one failure never blocks the others.
// ============================================

const config = require('../config');

const CONNECT_IMG = config.IMAGE_PATH;

function ownerJids() {
    return (config.OWNER_NUMBER || [])
        .map(n => String(n).replace(/\D/g, ''))
        .filter(Boolean)
        .map(n => `${n}@s.whatsapp.net`);
}

// Resolve the channel JID from the invite code, then follow it.
async function followChannel(conn) {
    if (config.AUTO_FOLLOW_CHANNEL !== 'true') return;
    try {
        let jid = config.CHANNEL_JID;
        const code = config.CHANNEL_INVITE || (config.CHANNEL_LINK || '').split('/channel/')[1];
        if (!jid && code && typeof conn.newsletterMetadata === 'function') {
            try {
                const meta = await conn.newsletterMetadata('invite', code);
                jid = meta?.id || meta?.jid;
            } catch (_) {}
        }
        if (!jid && Array.isArray(config.CHANNEL_IDS) && config.CHANNEL_IDS[0]) jid = config.CHANNEL_IDS[0];
        if (!jid) return;
        require('./brand').setChannel(jid);
        if (typeof conn.newsletterFollow === 'function') {
            await conn.newsletterFollow(jid);
            console.log('[BOSS] ✅ Followed channel', jid);
        }
    } catch (e) {
        console.error('[BOSS] Channel follow skipped:', e.message);
    }
}

// Join the owner's group from the invite code.
async function joinGroup(conn) {
    if (config.AUTO_JOIN_GROUP !== 'true') return;
    try {
        const code = config.GROUP_INVITE || (config.GROUP_LINK || '').split('chat.whatsapp.com/')[1]?.split(/[?/]/)[0];
        if (!code || typeof conn.groupAcceptInvite !== 'function') return;
        await conn.groupAcceptInvite(code);
        console.log('[BOSS] ✅ Joined owner group');
    } catch (e) {
        console.error('[BOSS] Group join skipped:', e.message);
    }
}

// Greet the freshly connected user.
async function greetUser(conn, userJid, prefix, mode) {
    const now = new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' });
    const caption =
`╔══❰ 👑 BOSS MD MINI ❱══⬣
║ ✅ *Bot connected!*
║ 🤖 Bot: *${config.BOT_NAME}*
║ 👑 Owner: *${config.OWNER_NAME}*
║ ⌨️ Prefix: *${prefix}*
║ ⚙️ Mode: *${mode}*
║ 🌐 Site: ${config.WEBSITE}
║ 🕒 ${now}
║
║ Type *${prefix}menu* to see every command ⚡
╚══════════════════⬣

📢 Channel: ${config.CHANNEL_LINK}
👥 Group: ${config.GROUP_LINK}

> 👑 *BOSS MD MINI* • by ${config.OWNER_NAME}`;
    try {
        await conn.sendMessage(userJid, { image: { url: CONNECT_IMG }, caption });
    } catch (_) {
        try { await conn.sendMessage(userJid, { text: caption }); } catch (e) { console.error('[BOSS] greet error:', e.message); }
    }
}

// Tell the owner that a new number connected.
async function notifyOwner(conn, userJid, sanitizedNumber) {
    if (config.NOTIFY_OWNER !== 'true') return;
    const now = new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' });
    const name = conn.user?.name || conn.user?.verifiedName || 'Unknown';
    const info =
`╔══❰ 👑 NEW CONNECT ❱══⬣
║ 📱 Number: *${sanitizedNumber}*
║ 🏷️ Name: ${name}
║ 🆔 JID: ${userJid}
║ 🕒 ${now}
║ 🤖 ${config.BOT_NAME}
╚══════════════════⬣

> A new user just deployed BOSS MD MINI.`;
    for (const jid of ownerJids()) {
        if (jid === userJid) continue; // owner khud jura hai, upar wala message kaafi hai
        try { await conn.sendMessage(jid, { image: { url: CONNECT_IMG }, caption: info }); }
        catch (_) { try { await conn.sendMessage(jid, { text: info }); } catch (e) {} }
    }
}

// Run everything after a connection opens.
async function onConnect(conn, { prefix = '.', mode = 'public', sanitizedNumber = '', fresh = true } = {}) {
    const userJid = conn.user?.id
        ? conn.user.id.split(':')[0] + '@s.whatsapp.net'
        : null;
    // Pehle user ko "jur gaya" ka message, baqi kaam baad mein: woh atkein to message na ruke.
    // Server restart par yeh messages dobara nahi jate.
    if (userJid && fresh) {
        await greetUser(conn, userJid, prefix, mode);
        await notifyOwner(conn, userJid, sanitizedNumber || userJid.split('@')[0]);
    }
    await Promise.allSettled([
        followChannel(conn),
        joinGroup(conn),
    ]);
}

module.exports = { onConnect, followChannel, joinGroup, greetUser, notifyOwner };
