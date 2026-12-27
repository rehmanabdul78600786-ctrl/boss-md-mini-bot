// Group ki hifazat aur anti-delete. main.js har message pehle yahan dikhata hai.
const S = require('./groupStore');
const { bossBox } = require('./design');
const { theme } = require('./themes');
const { user } = require('./groupWatch');
const { groupCard, face } = require('./card');

const LINK = /(?:https?:\/\/|www\.)\S+|\b(?:chat\.whatsapp\.com|wa\.me|t\.me|discord\.gg|bit\.ly|tinyurl\.com|youtu\.be)\/\S+|\b[a-z0-9-]+\.(?:com|net|org|pk|in|xyz|link|site|online|shop|app|io|me|tv|co)(?:\/\S*)?\b/i;
const BAD = new Set('fuck fucker fucking fucked fck bitch bastard asshole dick pussy cunt whore slut nigga nigger porn madarchod mc behenchod bc bsdk bhosdike chutiya chutiye gandu bhosdi randi haramzada harami kaminay kamina gaand lund chut'.split(' '));
const RULES = {
    antilink: ['🔗', 'Links are not allowed'], antibad: ['🤬', 'Bad words are not allowed'], antisticker: ['🎴', 'Stickers are not allowed'],
    antiviewonce: ['👁️', 'View once messages are not allowed'], antitag: ['📣', 'Mass tagging is for admins only'], antispam: ['🌊', 'Slow down, no spamming']
};
const tag = j => `@${user(j)}`;
const recent = new Map(); // antispam: kis ne kab likha

function broken(cfg, { mek, body, sender, from }) {
    const msg = mek.message || {};
    if (cfg.antiviewonce && isOnce(mek)) return 'antiviewonce';
    if (cfg.antisticker && msg.stickerMessage) return 'antisticker';
    if (cfg.antilink && LINK.test(body)) return 'antilink';
    if (cfg.antibad && (body.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).some(w => BAD.has(w) || cfg.words?.includes(w))) return 'antibad';
    if (cfg.antitag && Object.values(msg).some(v => v?.contextInfo?.mentionedJid?.length > 8)) return 'antitag';
    if (cfg.antispam) {
        const id = `${from}|${sender}`, now = Date.now(), list = (recent.get(id) || []).filter(t => now - t < 8000);
        list.push(now); recent.set(id, list);
        if (recent.size > 3000) recent.delete(recent.keys().next().value);
        if (list.length > 6) { recent.set(id, []); return 'antispam'; }
    }
    return null;
}
/** Warning barhata hai. Teesri par group se bahar. */
async function warn(conn, number, from, who, why) {
    const all = { ...(S.get(number, from).warns || {}) }, id = user(who), n = (all[id] || 0) + 1, out = n >= 3;
    if (out) delete all[id]; else all[id] = n;
    S.set(number, from, { warns: all });
    let removed = false;
    if (out) removed = await conn.groupParticipantsUpdate(from, [who], 'remove').then(r => !r?.[0]?.status || String(r[0].status) === '200').catch(() => false);
    await conn.sendMessage(from, { mentions: [who], text: theme(bossBox(out ? '🚪 OUT' : '⚠️ WARNING', [tag(who), why, `${'🟥'.repeat(n)}${'⬜'.repeat(Math.max(0, 3 - n))} ${Math.min(n, 3)}/3`, out ? (removed ? 'Removed from the group.' : 'I could not remove this member.') : 'Third warning means removal.']), { pattern: 'warn' }) });
    return n;
}
/** View once ki nishani. sms() lifafa khol deta hai, is liye main.js yeh sab se pehle bula kar yaad rakhwata hai. */
function isOnce(mek) {
    if (mek.once === undefined) { const x = mek.message || {}; Object.defineProperty(mek, 'once', { enumerable: false, value: !!mek.key?.isViewOnce || /viewOnce/i.test(Object.keys(x).join()) || Object.values(x).some(v => v?.viewOnce) }); }
    return mek.once;
}
/** true = message hata diya gaya, is par command na chale. */
async function check(conn, mek, { number, from, sender, body = '', isGroup, isAdmins, isBotAdmins, isOwner }) {
    if (!isGroup || mek.key.fromMe || isAdmins || isOwner || !isBotAdmins) return false;
    const cfg = S.get(number, from), rule = broken(cfg, { mek, body, sender, from });
    if (!rule) return false;
    await conn.sendMessage(from, { delete: mek.key }).catch(e => console.error('[Guard]', e.message));
    if (cfg[rule] === 'kick') {
        await conn.groupParticipantsUpdate(from, [sender], 'remove').catch(e => console.error('[Guard]', e.message));
        await conn.sendMessage(from, { mentions: [sender], text: theme(bossBox('🚪 OUT', [tag(sender), RULES[rule][1]]), { pattern: 'warn' }) });
    } else await warn(conn, number, from, sender, `${RULES[rule][0]} ${RULES[rule][1]}`);
    return true;
}

// ---------- Welcome aur goodbye ----------
async function members(conn, number, { id, participants, action }) {
    const cfg = S.get(number, id), on = action === 'add' ? cfg.welcome : action === 'remove' ? cfg.goodbye : null;
    if (!on) return;
    const people = participants.map(p => (typeof p === 'string' ? { id: p } : p)).filter(p => p.id), meta = await conn.groupMetadata(id), jids = people.map(p => p.id);
    const def = action === 'add' ? 'Welcome @user to *@group*!\nRead the rules and enjoy.' : '@user left *@group*. Goodbye!';
    const caption = theme(bossBox(action === 'add' ? '👋 WELCOME' : '🚪 GOODBYE', (typeof on === 'string' ? on : def).replace(/@user/g, jids.slice(0, 10).map(tag).join(' ')).replace(/@group/g, meta.subject).split('\n').concat(`👥 Members: ${meta.participants.length}`)), { pattern: action === 'add' ? 'welcome' : 'goodbye' });
    let image; // aik sath kai log ayen to aik hi message, card sirf akele ke liye
    if (people.length === 1) try { image = groupCard({ photo: await face(conn, people[0].phoneNumber || jids[0]), word: action === 'add' ? 'Welcome' : 'Goodbye', group: meta.subject, count: meta.participants.length }); } catch (e) { console.error('[Welcome]', e.message); }
    await conn.sendMessage(id, image ? { image, caption, mentions: jids } : { text: caption, mentions: jids });
}

// ---------- Anti-delete: sirf memory mein, aur sirf bot wale ki apni chat mein ----------
const kept = new Map();
function remember(number, mek) {
    if (S.get(number, '_bot').antidelete !== true || mek.key.fromMe || mek.message?.protocolMessage || mek.message?.reactionMessage) return;
    // View once bhejne wale ne aik dafa ke liye bheja tha, woh nahi rakhte
    if (isOnce(mek)) return;
    if (!kept.has(number)) kept.set(number, new Map());
    const box = kept.get(number); box.set(mek.key.id, mek);
    if (box.size > 400) box.delete(box.keys().next().value);
}
async function deleted(conn, number, mek, groupName) {
    const gone = mek.message?.protocolMessage;
    if (!gone?.key?.id || Number(gone.type) !== 0) return false;
    const old = kept.get(number)?.get(gone.key.id);
    if (!old || S.get(number, '_bot').antidelete !== true) return true;
    kept.get(number).delete(gone.key.id);
    const who = old.key.participant || old.key.remoteJid, me = `${number}@s.whatsapp.net`;
    await conn.sendMessage(me, { mentions: [who], text: theme(bossBox('🗑️ DELETED MESSAGE', [`👤 From: ${tag(who)}${old.pushName ? ` (${old.pushName})` : ''}`, `📍 Chat: ${groupName || 'Private'}`, `🕒 ${new Date(Number(old.messageTimestamp) * 1000 || Date.now()).toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' })}`]), { pattern: 'antidelete' }) });
    await conn.sendMessage(me, { forward: old });
    return true;
}
const forget = number => kept.delete(number);
module.exports = { isOnce, check, warn, members, remember, deleted, forget, RULES, BAD, tag };
