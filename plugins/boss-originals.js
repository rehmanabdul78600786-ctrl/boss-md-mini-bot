// BOSS ke apne plugins. In mein se koi bhi kisi API server par nahi chalta, is liye band hone wala kuch nahi.
//   .bosscard  .wanted  .duel  .raid + .hit  .heist + .in  .wrapped  .seal + .unseal
const crypto = require('crypto');
const { mishu } = require('../mishu');
const config = require('../config');
const { bold, top, sign, LINE } = require('../lib/design');
const { funPic } = require('../lib/brand');
const { face, bossCard, wantedPoster, groupPoster } = require('../lib/card'); // tasveer wali library sirf card bante waqt load hoti hai

const P = config.PREFIX || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + crypto.randomInt(b - a + 1);
const pick = a => a[crypto.randomInt(a.length)];
const at = j => `@${String(j).split('@')[0].split(':')[0]}`;
const plain = j => String(j || '').replace(/:\d+@/, '@');
const box = (title, lines, end = false) => `${top(bold(title))}\n${lines.map(l => (l ? `║ ${l}` : '║')).join('\n')}\n${LINE}${end ? `\n\n${sign()}` : ''}`;
const hp = (v, max, n = 10) => { const f = Math.ceil(Math.max(0, v) / max * n); return `${'▰'.repeat(f)}${'▱'.repeat(n - f)} ${Math.max(0, v)}`; };
const targetOf = m => plain(m.mentionedJid?.[0] || m.quoted?.participant) || null;
const add = (pattern, alias, desc, react, run, more) => mishu({ pattern, alias, desc, react, category: 'fun', own: true, filename: __filename, ...more }, run);
const scene = async (conn, from, mek, caption, mentions = []) => {
    const image = { url: funPic }, sent = await conn.sendMessage(from, { image, caption, mentions }, { quoted: mek });
    return (text, tags = mentions) => conn.sendMessage(from, { image, caption: text, mentions: tags, edit: sent.key }).catch(e => console.log('[Scene]', e.message));
};
const say = (conn, from, mek, title, lines, mentions = []) => conn.sendMessage(from, { text: box(title, lines, true), mentions }, { quoted: mek });

// ---------- Kaun kitna bolta hai: sirf ginti aur naam, message kabhi save nahi hota ----------
const names = new Map(), chats = new Map();
mishu({ on: 'body', dontAddCommandList: true, filename: __filename }, async (conn, mek, m, { from, sender, isGroup, body }) => {
    if (!body) return;
    const who = plain(sender);
    if (mek.pushName) { names.set(who, mek.pushName); if (names.size > 5000) names.delete(names.keys().next().value); }
    if (!isGroup) return;
    // Aik server par kai numbers aik hi group mein ho sakte hain: har bot apni ginti rakhta hai
    const id = `${conn.user?.id}|${from}`;
    if (!chats.has(id)) { if (chats.size > 500) chats.delete(chats.keys().next().value); chats.set(id, { since: Date.now(), people: new Map(), hours: Array(24).fill(0) }); }
    const c = chats.get(id);
    if (c.people.has(who) || c.people.size < 2000) c.people.set(who, (c.people.get(who) || 0) + 1);
    c.hours[Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false })) % 24]++;
});
const nameOf = (jid, sender, pushname) => (jid === plain(sender) && pushname !== 'User' && pushname) || names.get(jid) || `+${jid.split('@')[0]}`;

// ---------- Cards ----------
const RANKS = ['Street Rookie', 'Night Rider', 'Silent Shooter', 'Right Hand', 'Underboss', 'Godfather'];
add('bosscard', ['idcard', 'mycard'], 'Your own Boss ID card with your photo', '🪪', async (conn, mek, m, { from, sender, pushname, q }) => {
    const jid = targetOf(m) || plain(sender), h = crypto.createHash('sha256').update(jid).digest();
    const typed = targetOf(m) ? '' : q; // har shakhs ka number, rank aur power hamesha aik jaisi
    const image = bossCard({ photo: await face(conn, jid), name: typed || nameOf(jid, sender, pushname), number: jid.endsWith('@lid') ? 'Private' : `+${jid.split('@')[0]}`, rank: RANKS[h[0] % RANKS.length], power: 60 + h[1] % 41, id: `BMD-${h.readUInt16BE(2)}` });
    await conn.sendMessage(from, { image, caption: `🪪 ${at(jid)}, your card is ready.\n\n${sign()}`, mentions: [jid] }, { quoted: mek });
});
const CRIMES = ['stealing the last biryani', 'leaving messages on seen', 'sending 9 minute voice notes', 'saying 5 minutes for 2 hours', 'using WiFi without asking', 'liking a post from 2016', 'sleeping during the group call'];
add('wanted', ['wantedposter'], 'Wanted poster of a friend', '🤠', async (conn, mek, m, { from, sender, pushname }) => {
    const jid = targetOf(m) || plain(sender);
    const image = wantedPoster({ photo: await face(conn, jid), name: nameOf(jid, sender, pushname), crime: pick(CRIMES), reward: rnd(5, 990) * 1000 });
    await conn.sendMessage(from, { image, caption: `🤠 ${at(jid)} is wanted!\n\n${sign()}`, mentions: [jid] }, { quoted: mek });
});
add('wrapped', ['groupwrapped', 'toptalkers'], 'Group stats poster: who talks the most', '📊', async (conn, mek, m, { from, isGroup, groupName }) => {
    if (!isGroup) return say(conn, from, mek, '📊 WRAPPED', ['Use this in a group.']);
    const c = chats.get(`${conn.user?.id}|${from}`), total = c ? [...c.people.values()].reduce((a, b) => a + b, 0) : 0;
    if (total < 5) return say(conn, from, mek, '📊 WRAPPED', ['Not enough messages yet.', 'I count from the moment I start. Try again later.']);
    const best = c.hours.indexOf(Math.max(...c.hours)), list = [...c.people].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const image = groupPoster({ title: groupName, total, busiest: `${best % 12 || 12} ${best < 12 ? 'AM' : 'PM'}`, top: list.map(([jid, count]) => ({ name: nameOf(jid), count })) });
    const min = Math.round((Date.now() - c.since) / 60000);
    await conn.sendMessage(from, { image, caption: `📊 *Group Wrapped*\n👑 Top talker: ${at(list[0][0])}\n⏱️ Last ${min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${min % 60}m`}\n\n${sign()}`, mentions: [list[0][0]] }, { quoted: mek });
});

// ---------- Duel ----------
const MOVES = [['🔫', 'fires a clean shot'], ['🗡️', 'strikes from the shadows'], ['🥊', 'lands a heavy punch'], ['🪑', 'throws a chair'], ['🧨', 'sets off a trap'], ['🩴', 'throws the legendary chappal']];
add('duel', ['fight1v1', 'versus'], 'Live 1v1 fight with a friend', '⚔️', async (conn, mek, m, { from, sender }) => {
    const a = plain(sender), b = targetOf(m);
    if (!b || b === a) return say(conn, from, mek, '⚔️ DUEL', ['Tag a friend to fight.', `Example: ${P}duel @friend`]);
    const life = [100, 100], who = [a, b], view = l => box('⚔️ DUEL', [at(a), `❤️ ${hp(life[0], 100)}`, '', at(b), `❤️ ${hp(life[1], 100)}`, '', l]);
    const show = await scene(conn, from, mek, view('🔔 Ready... FIGHT!'), who);
    let turn = crypto.randomInt(2);
    while (life[0] > 0 && life[1] > 0) {
        await wait(1100);
        const [icon, act] = pick(MOVES), crit = crypto.randomInt(5) === 0, hit = rnd(16, 28) * (crit ? 2 : 1);
        life[1 - turn] -= hit;
        await show(view(`${icon} ${at(who[turn])} ${act}! -${hit}${crit ? ' 💥 CRITICAL' : ''}`));
        turn = 1 - turn;
    }
    await wait(900);
    const win = life[0] > 0 ? 0 : 1;
    await show(box('🏆 WINNER', [`👑 ${at(who[win])} wins with ${life[win]} HP left!`, `💀 ${at(who[1 - win])} goes home in a rickshaw.`], true));
});

// ---------- Raid: poora group aik villain se larta hai ----------
const raids = new Map(), heists = new Map(), room = (conn, from) => `${conn.user?.id}|${from}`;
const VILLAINS = ['Mr. Seen Zone', 'Don Load Shedding', 'The Slow Internet', 'Captain Homework', 'King Mosquito'];
const raidView = (r, l) => box(`👹 ${r.name}`, [`❤️ ${hp(r.hp, r.max)}`, `👥 Fighters: ${r.hits.size}`, '', l, `⚔️ Everyone type *${P}hit*`]);
add('raid', ['bossfight'], 'The whole group fights one villain', '👹', async (conn, mek, m, { from }) => {
    const id = room(conn, from);
    if (raids.has(id)) return say(conn, from, mek, '👹 RAID', [`A raid is already on. Type *${P}hit*`]);
    const r = { name: pick(VILLAINS).toUpperCase(), max: 300, hp: 300, hits: new Map(), last: new Map() };
    raids.set(id, r);
    try { r.show = await scene(conn, from, mek, raidView(r, '🔥 The villain has arrived!')); } catch (e) { raids.delete(id); throw e; }
    r.timer = setTimeout(() => { if (raids.get(id) !== r) return; raids.delete(id); r.show(box('💀 RAID LOST', [`${r.name} escaped with ${r.hp} HP.`, `Try again: *${P}raid*`], true)); }, 180000);
    r.timer.unref?.();
});
add('hit', ['attack'], 'Attack the raid villain', '⚔️', async (conn, mek, m, { from, sender }) => {
    const id = room(conn, from), r = raids.get(id), who = plain(sender);
    if (!r || !r.show) return say(conn, from, mek, '⚔️ HIT', [`No villain here. Start one with *${P}raid*`]);
    if (Date.now() - (r.last.get(who) || 0) < 3000) return conn.sendMessage(from, { react: { text: '⏳', key: mek.key } });
    r.last.set(who, Date.now());
    const crit = crypto.randomInt(6) === 0, dmg = Math.min(r.hp, rnd(12, 30) * (crit ? 2 : 1));
    r.hp -= dmg; r.hits.set(who, (r.hits.get(who) || 0) + dmg);
    if (r.hp > 0) return r.show(raidView(r, `${crit ? '💥 CRITICAL! ' : '⚔️ '}${at(who)} hits -${dmg}`), [who]);
    raids.delete(id); clearTimeout(r.timer);
    const rank = [...r.hits].sort((a, b) => b[1] - a[1]).slice(0, 5);
    await r.show(box('🏆 VILLAIN DOWN', [`${r.name} is finished!`, '', ...rank.map(([j, d], i) => `${['🥇', '🥈', '🥉', '🎖️', '🎖️'][i]} ${at(j)} ${d} damage`)], true), rank.map(x => x[0]));
});

// ---------- Heist ----------
const STEPS = ['🚐 The van stops outside the bank.', '📷 Cameras are off.', '🔐 Someone is working on the vault...', '🚨 Wait, was that a siren?'];
add('heist', ['robbery'], 'Build a crew and rob the bank (game)', '💰', async (conn, mek, m, { from, sender }) => {
    const id = room(conn, from);
    if (heists.has(id)) return say(conn, from, mek, '💰 HEIST', [`A crew is forming. Type *${P}in*`]);
    const crew = new Set([plain(sender)]), h = { crew };
    heists.set(id, h);
    try {
        const lobby = s => box('💰 HEIST', [`Type *${P}in* to join the crew`, `⏳ ${s} seconds left`, '', ...[...crew].map(j => `😎 ${at(j)}`)]);
        const show = await scene(conn, from, mek, lobby(30), [...crew]);
        for (let s = 25; s >= 0; s -= 5) { await wait(5000); await show(lobby(s), [...crew]); }
        h.closed = true;
        const list = [...crew], told = [];
        for (const step of STEPS) { told.push(step); await show(box('💰 HEIST', told), list); await wait(1500); }
        const caught = list.filter(() => crypto.randomInt(100) < Math.max(20, 55 - list.length * 7)), free = list.filter(j => !caught.includes(j)), loot = rnd(20, 90) * 10000;
        await show(box(free.length ? '💸 WE GOT AWAY' : '🚔 BUSTED', [
            ...free.map(j => `💰 ${at(j)} Rs ${Math.floor(loot / free.length).toLocaleString('en-US')}`), ...caught.map(j => `🚔 ${at(j)} got caught`), '', 'Game money only.'
        ], true), list);
    } finally { heists.delete(id); }
});
add('in', ['joinheist'], 'Join the heist crew', '😎', async (conn, mek, m, { from, sender }) => {
    const h = heists.get(room(conn, from));
    if (!h || h.closed) return say(conn, from, mek, '💰 HEIST', [`No crew right now. Start one with *${P}heist*`]);
    if (h.crew.size < 15) h.crew.add(plain(sender)); // lobby agli tick par khud naam dikha deti hai
});

// ---------- Seal: password wala khufia message ----------
const key = (pass, salt) => new Promise((ok, no) => crypto.scrypt(pass, salt, 32, (e, k) => (e ? no(e) : ok(k))));
add('seal', ['secretmsg', 'encrypt'], 'Turn a message into a password-locked code', '🔐', async (conn, mek, m, { from, q }) => {
    const [, pass, text] = q.match(/^([^|]+)\|([\s\S]+)$/) || [];
    if (!pass?.trim() || !text?.trim()) return say(conn, from, mek, '🔐 SEAL', [`Example: ${P}seal 7860 | meet me at 9`, '', 'Do this in a private chat, then forward the code.']);
    if (text.length > 1500) return say(conn, from, mek, '🔐 SEAL', ['Too long. Keep it under 1500 letters.']);
    const salt = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', await key(pass.trim(), salt), salt), data = Buffer.concat([c.update(text.trim(), 'utf8'), c.final()]);
    await say(conn, from, mek, '🔐 SEALED', [`To open: reply with *${P}unseal password*`]);
    await conn.sendMessage(from, { text: `BOSS:${Buffer.concat([salt, c.getAuthTag(), data]).toString('base64url')}` });
}, { category: 'tools' });
add('unseal', ['decrypt'], 'Open a sealed message with its password', '🔓', async (conn, mek, m, { from, q, quotedMessage }) => {
    const old = quotedMessage?.conversation || quotedMessage?.extendedTextMessage?.text || '', code = /BOSS:([\w-]{40,})/.exec(`${old} ${q}`), pass = q.replace(/BOSS:[\w-]+/, '').trim();
    if (!code || !pass) return say(conn, from, mek, '🔓 UNSEAL', [`Reply to the BOSS: code with *${P}unseal password*`]);
    try {
        const b = Buffer.from(code[1], 'base64url'), salt = b.subarray(0, 12), d = crypto.createDecipheriv('aes-256-gcm', await key(pass, salt), salt);
        d.setAuthTag(b.subarray(12, 28));
        await say(conn, from, mek, '🔓 OPENED', Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8').split('\n'));
    } catch (_) { await say(conn, from, mek, '🔓 UNSEAL', ['❌ Wrong password.']); }
}, { category: 'tools' });
