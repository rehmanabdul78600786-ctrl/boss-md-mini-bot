// Group commands. Har command ki ijazat yahan table mein hai: 'admin' = group admin ya Boss, 'boss' = sirf Boss, 'any' = sab. bot:true = bot ka admin hona zaroori.
const { mishu } = require('../mishu');
const config = require('../config');
const S = require('../lib/groupStore');
const { user } = require('../lib/groupWatch');
const { warn, RULES, BAD, tag, forget } = require('../lib/guard');
const { bossBox } = require('../lib/design');
const { pic } = require('../lib/brand');
const { toWhatsApp } = require('../lib/phone');

const P = config.PREFIX || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const owners = [].concat(config.OWNER_NUMBER || []).map(user);
const ids = p => [p.id, p.lid, p.phoneNumber].filter(Boolean).map(user);
const phone = p => [p.phoneNumber, p.id].find(x => x && !x.endsWith('@lid'));

function group(pattern, alias, desc, react, need, bot, run, category = 'group') {
    mishu({ pattern, alias, desc, react, category, filename: __filename }, async (conn, mek, m, ctx) => {
        const { from, reply, isGroup, isAdmins, isBotAdmins, isOwner, participants, botNumber } = ctx;
        if (!isGroup) return reply('👥 This command works in groups only.');
        if (need === 'admin' && !isAdmins && !isOwner) return reply('👑 Only group admins can use this.');
        if (need === 'boss' && !isOwner) return reply('👑 Only the Boss can use this.');
        if (bot && !isBotAdmins) return reply('🛡️ Make me a group admin first, then try again.');
        const number = String(botNumber).replace(/\D/g, ''), me = [conn.user?.id, conn.user?.lid, conn.authState?.creds?.me?.lid].filter(Boolean).map(user);
        // Bot aur Boss ko koi command nikal ya utaar nahi sakti, chahe WhatsApp unhein number se likhe ya lid se
        const safe = p => ids(p).some(x => me.includes(x) || owners.includes(x) || x === number);
        const find = jid => participants.find(p => ids(p).includes(user(jid))) || { id: jid };
        const targets = () => [...new Map([...(m.mentionedJid || []), ...(m.mentionedJid?.length || !m.quoted?.participant ? [] : [m.quoted.participant])].map(find).map(p => [p.id, p])).values()];
        const say = (title, lines, mentions = []) => conn.sendMessage(from, { text: bossBox(title, [].concat(lines)), mentions }, { quoted: mek });
        try { await run({ ...ctx, conn, mek, m, number, safe, find, targets, say, cfg: S.get(number, from), set: x => S.set(number, from, x) }); } catch (e) { if (!e.friendly) mek.bossFail = e.message;
            const why = String(e?.message || e);
            console.error(`[${pattern}]`, why);
            await reply(/not-authorized|forbidden|403/i.test(why) ? '🛡️ WhatsApp refused. Make me a group admin first.' : /rate|429/i.test(why) ? '⏳ Too fast for WhatsApp. Wait a minute and try again.' : `❌ ${why}`);
        }
    });
}
// WhatsApp har member ka alag jawab deta hai: kuch ho gaye, kuch nahi
async function change(conn, from, list, action) {
    const res = await conn.groupParticipantsUpdate(from, list.map(p => p.id), action), good = [], bad = [];
    list.forEach((p, i) => { const s = String(res?.[i]?.status || '200'); (s === '200' ? good : bad).push({ ...p, status: s }); });
    return { good, bad };
}
const act = (action, title, done) => async ({ conn, from, targets, safe, say, reply, command }) => {
    const all = targets(), list = action === 'promote' ? all : all.filter(p => !safe(p));
    if (!all.length) return reply(`👤 Tag someone or reply to their message.\nExample: ${P}${command} @user`);
    if (!list.length) return reply('👑 I will not do that to the Boss.');
    const { good, bad } = await change(conn, from, list, action);
    await say(title, [...good.map(p => `✅ ${tag(p.id)} ${done}`), ...bad.map(p => `❌ ${tag(p.id)} ${p.status === '409' ? 'already done' : 'WhatsApp refused'}`)], list.map(p => p.id));
};
group('kick', ['k', 'remove'], 'Remove a member', '🚪', 'admin', true, act('remove', '🚪 KICK', 'removed'));
group('promote', ['p', 'giveadmin', 'makeadmin'], 'Make a member admin', '⬆️', 'admin', true, act('promote', '⬆️ PROMOTE', 'is now an admin'));
group('demote', ['d', 'dismiss', 'removeadmin'], 'Remove admin rights', '⬇️', 'admin', true, act('demote', '⬇️ DEMOTE', 'is no longer an admin'));

group('add', ['adduser', 'addmember'], 'Add a number to the group', '➕', 'admin', true, async ({ conn, from, q, reply, say }) => {
    const nums = (q.match(/\+?\d[\d\s-]{8,16}\d/g) || []).map(x => toWhatsApp(x)).filter(Boolean);
    if (!nums.length) return reply(`📱 Write a number.\nExample: ${P}add 03001234567`);
    const list = nums.map(n => ({ id: `${n}@s.whatsapp.net` })), { good, bad } = await change(conn, from, list, 'add');
    const lines = [...good.map(p => `✅ ${tag(p.id)} added`), ...bad.map(p => `❌ ${tag(p.id)} ${p.status === '409' ? 'is already here' : p.status === '403' ? 'only allows invites' : 'could not be added'}`)];
    if (bad.some(p => p.status === '403')) lines.push('', '🔗 Send them this link:', `https://chat.whatsapp.com/${await conn.groupInviteCode(from)}`);
    await say('➕ ADD', lines, list.map(p => p.id));
});

// ---------- Tag ----------
group('tagall', ['gc_tagall', 'mentionall', 'everyone'], 'Tag every member', '📢', 'admin', false, ({ conn, from, mek, q, participants }) =>
    conn.sendMessage(from, { text: bossBox('📢 EVERYONE', [`📝 ${q || 'Attention please!'}`, '', ...participants.map(p => `${p.admin ? '👑' : '◈'} ${tag(p.id)}`), '', `👥 ${participants.length} members`]), mentions: participants.map(p => p.id) }, { quoted: mek }));
group('tagadmins', ['gc_tagadmins', 'admins'], 'Tag the admins', '👑', 'any', false, ({ q, participants, say }) => {
    const a = participants.filter(p => p.admin);
    return say('👑 ADMINS', [`📝 ${q || 'Admins, please check.'}`, '', ...a.map(p => `👑 ${tag(p.id)}`)], a.map(p => p.id));
});
group('hidetag', ['htag', 'notify'], 'Notify everyone without showing the tags', '🔔', 'admin', false, async ({ conn, from, q, participants, quotedMessage, reply }) => {
    const mentions = participants.map(p => p.id), text = q || quotedMessage?.conversation || quotedMessage?.extendedTextMessage?.text;
    if (!text) return reply(`📝 Write a message.\nExample: ${P}hidetag Meeting at 9`);
    await conn.sendMessage(from, { text, mentions });
});

// ---------- Group settings ----------
const setting = (value, title, line) => async ({ conn, from, say }) => { await conn.groupSettingUpdate(from, value); await say(title, line); };
group('mute', ['close', 'closegc'], 'Only admins can send messages', '🔇', 'admin', true, setting('announcement', '🔇 GROUP CLOSED', 'Only admins can send messages now.'));
group('unmute', ['open', 'opengc'], 'Everyone can send messages', '🔊', 'admin', true, setting('not_announcement', '🔊 GROUP OPEN', 'Everyone can send messages now.'));
group('lockgc', ['lock'], 'Only admins can edit group info', '🔒', 'admin', true, setting('locked', '🔒 INFO LOCKED', 'Only admins can change the name, photo and description.'));
group('unlockgc', ['unlock'], 'Everyone can edit group info', '🔓', 'admin', true, setting('unlocked', '🔓 INFO UNLOCKED', 'Everyone can change the name, photo and description.'));
group('updategname', ['upgname', 'gname', 'setname'], 'Change the group name', '📛', 'admin', true, async ({ conn, from, q, reply, say }) => { if (!q) return reply('📛 Write the new name.'); await conn.groupUpdateSubject(from, q.slice(0, 100)); await say('📛 NAME CHANGED', q.slice(0, 100)); });
group('updategdesc', ['upgdesc', 'gdesc', 'setdesc'], 'Change the group description', '📜', 'admin', true, async ({ conn, from, q, reply, say }) => { if (!q) return reply('📜 Write the new description.'); await conn.groupUpdateDescription(from, q); await say('📜 DESCRIPTION CHANGED', 'Saved.'); });
group('setgpic', ['setgcpp', 'gpic', 'setgpp'], 'Change the group photo (reply to a photo)', '🖼️', 'admin', true, async ({ conn, from, quoted, reply, say }) => {
    if (quoted?.type !== 'image') return reply('🖼️ Reply to a photo with this command.');
    const img = await quoted.download(); if (!img) return reply('❌ Could not open that photo.');
    await conn.updateProfilePicture(from, img); await say('🖼️ PHOTO CHANGED', 'The group has a new look.');
});
group('disappear', ['ephemeral', 'vanish'], 'Disappearing messages: off, 24h, 7d or 90d', '⏳', 'admin', true, async ({ conn, from, args, reply, say }) => {
    const t = { off: 0, '24h': 86400, '7d': 604800, '90d': 7776000 }[(args[0] || '').toLowerCase()];
    if (t === undefined) return reply(`⏳ Choose one:\n${P}disappear 24h\n${P}disappear 7d\n${P}disappear 90d\n${P}disappear off`);
    await conn.groupToggleEphemeral(from, t); await say('⏳ DISAPPEARING', t ? `Messages vanish after ${args[0]}.` : 'Turned off.');
});
group('invite', ['glink', 'grouplink', 'link'], 'Get the group link', '🔗', 'admin', true, async ({ conn, from, say }) => say('🔗 GROUP LINK', `https://chat.whatsapp.com/${await conn.groupInviteCode(from)}`));
group('revoke', ['revokegrouplink', 'resetglink', 'revokelink'], 'Reset the group link', '♻️', 'admin', true, async ({ conn, from, say }) => { const c = await conn.groupRevokeInvite(from); await say('♻️ LINK RESET', ['The old link is dead.', ...(c ? [`https://chat.whatsapp.com/${c}`] : [])]); });
group('ginfo', ['groupinfo', 'gcinfo'], 'Group information', 'ℹ️', 'any', false, async ({ conn, from, mek, participants, groupMetadata: g }) => {
    const admins = participants.filter(p => p.admin), boss = g.owner || admins[0]?.id;
    const caption = bossBox('👥 GROUP INFO', [`📛 *Name:* ${g.subject}`, `👥 *Members:* ${participants.length}`, ...(boss ? [`🤴 *Creator:* ${tag(boss)}`] : []), ...(g.creation ? [`📅 *Created:* ${new Date(g.creation * 1000).toLocaleDateString('en-GB', { timeZone: 'Asia/Karachi' })}`] : []), `💬 *Messages:* ${g.announce ? 'admins only' : 'everyone'}`, '', `👑 *Admins (${admins.length})*`, ...admins.slice(0, 30).map(p => `◈ ${tag(p.id)}`), ...(g.desc ? ['', `📜 ${String(g.desc).slice(0, 300)}`] : [])]);
    const url = await conn.profilePictureUrl(from, 'image').catch(() => null);
    await conn.sendMessage(from, { image: { url: url || pic() }, caption, mentions: [...admins.map(p => p.id), ...(boss ? [boss] : [])] }, { quoted: mek });
});
group('admincheck', ['checkadmin', 'admintest', 'botadmin'], 'Check who is admin', '🔍', 'any', false, ({ sender, isAdmins, isBotAdmins, isOwner, participants, say }) =>
    say('🔍 ADMIN CHECK', [`👤 You: ${tag(sender)}`, `👑 Boss: ${isOwner ? '✅' : '❌'}`, `🛡️ Bot Admin: ${isBotAdmins ? '✅' : '❌'}`, `⭐ You Admin: ${isAdmins ? '✅' : '❌'}`, `👥 Members: ${participants.length}`, ...(isBotAdmins ? [] : ['', 'To make me admin: Group info > my number > Make group admin'])], [sender]));

// ---------- Join requests ----------
group('requestlist', ['requests'], 'Pending join requests', '📋', 'admin', true, async ({ conn, from, reply, say }) => { const r = await conn.groupRequestParticipantsList(from); if (!r?.length) return reply('📋 No pending requests.'); await say(`📋 REQUESTS (${r.length})`, r.slice(0, 50).map((x, i) => `${i + 1}. ${tag(x.jid)}`), r.map(x => x.jid)); });
for (const [name, how, done, icon] of [['acceptall', 'approve', 'accepted', '✅'], ['rejectall', 'reject', 'rejected', '🚫']]) group(name, [], `${name === 'acceptall' ? 'Accept' : 'Reject'} every join request`, icon, 'admin', true, async ({ conn, from, reply, say }) => {
    const r = await conn.groupRequestParticipantsList(from); if (!r?.length) return reply('📋 No pending requests.');
    await conn.groupRequestParticipantsUpdate(from, r.map(x => x.jid), how); await say(`${icon} REQUESTS`, `${r.length} ${done}.`);
});

// ---------- Bari commands: pehle ginti dikhati hain, phir "confirm" mangti hain ----------
const purge = (title, pick) => async ctx => {
    const { conn, from, args, command, participants, safe, say, reply } = ctx, sure = args[args.length - 1]?.toLowerCase() === 'confirm', code = (args[0] || '').replace(/\D/g, '');
    if (command === 'out' && !code) return reply(`🌍 Write a country code.\nExample: ${P}out 92`);
    const list = participants.filter(p => !safe(p) && pick(p, code));
    if (!list.length) return reply('👥 Nobody to remove.');
    if (!sure) return say(title, [`⚠️ This removes *${list.length}* members.`, 'It cannot be undone.', '', `To go ahead: *${P}${command}${code ? ` ${code}` : ''} confirm*`]);
    await say(title, `Removing ${list.length} members...`);
    let done = 0;
    for (let i = 0; i < list.length; i += 5) { done += await change(conn, from, list.slice(i, i + 5), 'remove').then(r => r.good.length).catch(() => 0); await wait(2500); }
    await say(title, `✅ Removed ${done} of ${list.length}.`);
};
group('removemembers', ['kickall', 'endgc', 'endgroup'], 'Remove every non-admin', '⛔', 'boss', true, purge('⛔ REMOVE MEMBERS', p => !p.admin));
group('removeadmins', ['kickadmins', 'kickall3', 'deladmins'], 'Remove every other admin', '⛔', 'boss', true, purge('⛔ REMOVE ADMINS', p => p.admin));
group('removeall2', ['kickall2', 'endgc2', 'endgroup2'], 'Remove everyone except Boss and bot', '⛔', 'boss', true, purge('⛔ REMOVE ALL', () => true));
group('out', ['ck', 'countrykick'], 'Remove numbers of one country code', '🌍', 'boss', true, purge('🌍 COUNTRY KICK', (p, code) => !p.admin && phone(p) && user(phone(p)).startsWith(code)));

group('leave', ['left', 'leftgc', 'leavegc'], 'Bot leaves the group', '👋', 'boss', false, async ({ conn, from, say }) => { await say('👋 GOODBYE', 'The Boss calls. Take care everyone.'); await wait(1500); await conn.groupLeave(from); }, 'owner');
mishu({ pattern: 'join', alias: ['joinme', 'f_join'], desc: 'Join a group by link', category: 'owner', react: '🔗', filename: __filename }, async (conn, mek, m, { q, quotedMessage, isOwner, reply }) => {
    if (!isOwner) return reply('👑 Only the Boss can use this.');
    const code = /chat\.whatsapp\.com\/(?:invite\/)?([\w-]{15,})/.exec(`${q} ${quotedMessage?.conversation || quotedMessage?.extendedTextMessage?.text || ''}`)?.[1];
    if (!code) return reply(`🔗 Send a group link.\nExample: ${P}join https://chat.whatsapp.com/...`);
    try { await conn.groupAcceptInvite(code); await reply('✅ Joined the group.'); } catch (e) { await reply(`❌ Could not join: ${e.message}`); }
});
mishu({ pattern: 'newgc', alias: ['creategroup', 'makegc'], desc: 'Create a group', category: 'owner', react: '🏗️', filename: __filename }, async (conn, mek, m, { q, isOwner, reply }) => {
    if (!isOwner) return reply('👑 Only the Boss can use this.');
    const [name, list] = q.split(';'), nums = (list || '').split(',').map(x => toWhatsApp(x)).filter(Boolean);
    if (!name?.trim() || !nums.length) return reply(`🏗️ Example: ${P}newgc My Group;03001234567,03007654321`);
    try { const g = await conn.groupCreate(name.trim(), nums.map(n => `${n}@s.whatsapp.net`)); await reply(`✅ *${name.trim()}* is ready.\nhttps://chat.whatsapp.com/${await conn.groupInviteCode(g.id)}`); } catch (e) { await reply(`❌ ${e.message}`); }
});

// ---------- Hifazat: on / kick / off ----------
const toggles = { antilink: ['al', 'nolink'], antibad: ['antibadword', 'antib'], antisticker: ['nosticker'], antiviewonce: ['antivv', 'antionce'], antitag: ['antimention'], antispam: ['antiflood'] };
for (const [name, alias] of Object.entries(toggles)) group(name, alias, `${RULES[name][1]} (on, kick, off)`, RULES[name][0], 'admin', true, async ({ args, cfg, set, say, reply }) => {
    const [a, w] = args.map(x => x.toLowerCase());
    if (name === 'antibad' && ['add', 'remove', 'del'].includes(a)) {
        if (!w) return reply(`🤬 Example: ${P}antibad ${a} word`);
        const words = (cfg.words || []).filter(x => x !== w); if (a === 'add') words.push(w);
        set({ words }); return say('🤬 BAD WORDS', `${a === 'add' ? 'Added' : 'Removed'}. ${BAD.size + words.length} words in the list.`);
    }
    if (['on', 'kick', 'off'].includes(a)) set({ [name]: a === 'off' ? null : a });
    const now = ['on', 'kick', 'off'].includes(a) ? a : cfg[name] || 'off';
    await say(`${RULES[name][0]} ${name.toUpperCase()}`, [`${now === 'off' ? '🔴 Off' : now === 'kick' ? '🟢 On: delete and remove' : '🟢 On: delete and warn'}`, '', `${P}${name} on    delete + warning`, `${P}${name} kick  delete + remove`, `${P}${name} off`]);
});
group('guard', ['protection', 'groupsettings', 'antilinkstatus', 'alstatus'], 'See all protection in this group', '🛡️', 'any', false, ({ cfg, isBotAdmins, say }) =>
    say('🛡️ BOSS GUARD', [...Object.keys(toggles).map(k => `${cfg[k] ? '🟢' : '🔴'} ${RULES[k][0]} ${P}${k}${cfg[k] === 'kick' ? ' (kick)' : ''}`), '', `${cfg.welcome ? '🟢' : '🔴'} 👋 ${P}welcome`, `${cfg.goodbye ? '🟢' : '🔴'} 🚪 ${P}goodbye`, `⚠️ Members with warnings: ${Object.keys(cfg.warns || {}).length}`, ...(isBotAdmins ? [] : ['', '🛡️ Make me admin, or protection cannot work.'])]));

// ---------- Warnings, rules, welcome ----------
group('warn', ['warning'], 'Warn a member, third warning removes', '⚠️', 'admin', true, async ({ conn, number, from, targets, safe, q, reply }) => {
    const p = targets()[0]; if (!p) return reply(`⚠️ Example: ${P}warn @user reason`);
    if (safe(p) || p.admin) return reply('👑 I will not warn the Boss or an admin.');
    await warn(conn, number, from, p.id, `📝 ${q.replace(/@\S+/g, '').trim() || 'Break the rules, face the Boss.'}`);
});
group('unwarn', ['resetwarnings', 'resetwarn', 'clearwarn', 'rw'], 'Clear the warnings of a member', '🧹', 'admin', false, async ({ targets, cfg, set, say, reply }) => {
    const p = targets()[0]; if (!p) return reply(`🧹 Example: ${P}unwarn @user`);
    const warns = { ...(cfg.warns || {}) }; ids(p).forEach(x => delete warns[x]); set({ warns }); await say('🧹 CLEAN', `${tag(p.id)} has no warnings now.`, [p.id]);
});
group('warnings', ['warnlist'], 'Members with warnings', '📋', 'any', false, ({ cfg, participants, say }) => {
    const list = Object.entries(cfg.warns || {}).map(([id, n]) => [participants.find(p => ids(p).includes(id)), n]).filter(x => x[0]);
    return say('⚠️ WARNINGS', list.length ? list.map(([p, n]) => `${tag(p.id)} ${n}/3`) : 'Everyone is clean.', list.map(x => x[0].id));
});
group('rules', ['grules'], 'Show the group rules', '📜', 'any', false, ({ cfg, say }) => say('📜 RULES', cfg.rules ? cfg.rules.split('\n') : `No rules yet. Admins: ${P}setrules your rules`));
group('setrules', [], 'Write the group rules', '✍️', 'admin', false, async ({ body, set, say, reply }) => { const text = body.replace(/^\S+\s*/, '').trim(); if (!text) return reply(`✍️ Example: ${P}setrules 1. Respect everyone`); set({ rules: text.slice(0, 1500) }); await say('📜 RULES SAVED', text.slice(0, 1500).split('\n')); });
for (const [name, alias, icon] of [['welcome', ['setwelcome'], '👋'], ['goodbye', ['setgoodbye'], '🚪']]) group(name, alias, `${name === 'welcome' ? 'Welcome new members' : 'Say goodbye to members who leave'} (on, off or your text)`, icon, 'admin', false, async ({ q, body, cfg, set, say }) => {
    const a = q.trim().toLowerCase(), text = body.replace(/^\S+\s*/, '').trim();
    if (a) set({ [name]: a === 'off' ? null : a === 'on' ? true : text.slice(0, 600) });
    const now = a ? a !== 'off' : !!cfg[name];
    await say(`${icon} ${name.toUpperCase()}`, [now ? '🟢 On' : '🔴 Off', '', `${P}${name} on`, `${P}${name} off`, `${P}${name} Hello @user, this is @group`]);
});

// ---------- Anti-delete: sirf Boss, message us ki apni chat mein ate hain ----------
mishu({ pattern: 'antidelete', alias: ['antidel', 'ad'], desc: 'Send deleted messages to your own chat', category: 'settings', react: '🗑️', filename: __filename }, async (conn, mek, m, { args, isOwner, reply, botNumber }) => {
    if (!isOwner) return reply('👑 Only the Boss can use this.');
    const n = String(botNumber).replace(/\D/g, ''), a = (args[0] || '').toLowerCase();
    if (['on', 'off'].includes(a)) { S.set(n, '_bot', { antidelete: a === 'on' ? true : null }); if (a === 'off') forget(n); }
    await reply(`${S.get(n, '_bot').antidelete ? '🟢 On. Deleted messages come to your own chat ("Message yourself").' : '🔴 Off.'}\n\n${P}antidelete on\n${P}antidelete off`);
});
