// ============================================
// 👑 BOSS MD MINI — FUN PACK (extra)
// 🎮 ship, meters, truth/dare, rps, mock, slot,
//    hack, pickup, cat/dog/meme and more
// 🧑‍💻 Owner: Abdul Rehman
// ============================================

const { mishu } = require('../mishu');
const axios = require('axios');
const config = require('../config');

const FOOT = `> 👑 *BOSS MD MINI* • ${config.WEBSITE || 'https://boss-abdul-rehman.vercel.app'}`;
function box(title, body, status = '🎮') {
    return `╭━━〔 🎮 ${title} 〕━━⬣\n┃ ${String(body).split('\n').join('\n┃ ')}${/[a-z]/i.test(status) ? `\n┃ ${status}` : ''}\n╰━━━━━━━━━━━━━⬣\n\n${FOOT}`;
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const bar = p => { const n = Math.round(p / 10); return '█'.repeat(n) + '░'.repeat(10 - n) + ` ${p}%`; };
const tagName = j => '@' + j.split('@')[0];
const target = (m) => m.mentionedJid?.[0] || (m.quoted && m.quoted.participant) || null;

// ─────────── generic % meters (iq, simp, cool, beauty, brain, stupid) ───────────
const METERS = {
    iq:     { emoji: '🧠', title: 'IQ Level',   unit: '', max: 200 },
    simp:   { emoji: '😳', title: 'Simp Meter', unit: '%', max: 100 },
    cool:   { emoji: '😎', title: 'Coolness',   unit: '%', max: 100 },
    beauty: { emoji: '✨', title: 'Beauty',     unit: '%', max: 100 },
    brain:  { emoji: '🧩', title: 'Brain Cells',unit: '', max: 100 },
    stupid: { emoji: '🤡', title: 'Stupidity',  unit: '%', max: 100 },
    rich:   { emoji: '💰', title: 'Rich Meter', unit: '%', max: 100 },
};
for (const key of Object.keys(METERS)) {
    const cfg = METERS[key];
    mishu({
        pattern: key, alias: [key + 'check', key + 'meter'], desc: `${cfg.title} of a user (fun)`,
        category: 'fun', react: cfg.emoji, filename: __filename, use: '@tag'
    }, async (conn, mek, m, { from, reply }) => {
        const u = target(m) || mek.sender;
        const score = rnd(cfg.max > 100 ? 40 : 1, cfg.max);
        await conn.sendMessage(from, {
            text: box(cfg.title, `${cfg.emoji} ${tagName(u)}\n\n📊 Score: *${score}${cfg.unit}*\n${cfg.unit === '%' ? bar(score) : ''}\n\n😄 Just for fun — don't take it seriously!`, cfg.emoji),
            mentions: [u]
        }, { quoted: mek });
    });
}

// ─────────── SHIP ───────────
mishu({ pattern: 'ship', alias: ['shipp'], desc: 'Ship two users with a couple name', category: 'fun', react: '💘', filename: __filename, use: '@a @b' },
async (conn, mek, m, { from, reply }) => {
    const a = m.mentionedJid?.[0], b = m.mentionedJid?.[1];
    if (!a || !b) return reply(box('Ship', 'Tag two people.\nExample: .ship @a @b', '❌'));
    const na = a.split('@')[0], nb = b.split('@')[0];
    const name = na.slice(0, Math.ceil(na.length / 2)) + nb.slice(Math.floor(nb.length / 2));
    const love = rnd(1, 100);
    const verdict = love > 85 ? '💖 Made for each other!' : love > 60 ? '😍 Great match!' : love > 40 ? '🙂 Could work!' : love > 20 ? '😅 Just friends?' : '💔 Run!';
    await conn.sendMessage(from, { text: box('Love Ship', `${tagName(a)} 💕 ${tagName(b)}\n\n💞 Ship name: *${name}*\n${bar(love)}\n${verdict}`, '💘'), mentions: [a, b] }, { quoted: mek });
});

// ─────────── ROCK PAPER SCISSORS ───────────
mishu({ pattern: 'rps', alias: ['rockpaperscissors'], desc: 'Play rock-paper-scissors vs the bot', category: 'fun', react: '✊', filename: __filename, use: 'rock|paper|scissors' },
async (conn, mek, m, { q, reply }) => {
    const map = { rock: '✊', paper: '✋', scissors: '✌️', r: '✊', p: '✋', s: '✌️' };
    const you = (q || '').toLowerCase().trim();
    if (!map[you]) return reply(box('RPS', 'Play: .rps rock | paper | scissors', '❌'));
    const opts = ['rock', 'paper', 'scissors'];
    const my = pick(opts);
    const yourMove = you[0] === 'r' ? 'rock' : you[0] === 'p' ? 'paper' : 'scissors';
    const win = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
    const res = yourMove === my ? '🤝 Draw!' : win[yourMove] === my ? '🎉 You win!' : '😏 I win!';
    reply(box('Rock Paper Scissors', `You: ${map[yourMove]}\nBot: ${map[my]}\n\n${res}`, '✊'));
});

// ─────────── TRUTH / DARE / WYR / PICKUP ───────────
const TRUTH = ['What is your biggest fear?','Who was your first crush?','What is a secret no one knows?','Last lie you told?','Your most embarrassing moment?','Have you ever cheated in an exam?','Who do you text the most?','Biggest regret of your life?'];
const DARE = ['Send your last photo in the gallery.','Text your crush "hi" right now.','Talk in a funny voice for 1 minute.','Post an embarrassing status for 10 minutes.','Call a random contact and sing.','Change your DP to a meme for 1 hour.'];
const WYR = ['be invisible or be able to fly?','never use WhatsApp or never use YouTube again?','have unlimited money or unlimited time?','read minds or see the future?','be famous or be rich?','live without music or without movies?'];
const PICKUP = ['Are you WiFi? Because I feel a connection. 📶','Do you have a map? I keep getting lost in your eyes. 🗺️','Are you a charger? Because without you I\'m dying. 🔋','Is your name Google? You have everything I\'m searching for. 🔎','Are you a bank loan? Because you have my interest. 💰'];
mishu({ pattern: 'truth', alias: ['truthq'], desc: 'Random truth question', category: 'fun', react: '🤔', filename: __filename }, async (c,k,m,{reply}) => reply(box('Truth', pick(TRUTH), '🤔')));
mishu({ pattern: 'dare', alias: ['dareq'], desc: 'Random dare', category: 'fun', react: '😈', filename: __filename }, async (c,k,m,{reply}) => reply(box('Dare', pick(DARE), '😈')));
mishu({ pattern: 'wyr', alias: ['wouldyourather'], desc: 'Would you rather...', category: 'fun', react: '🤷', filename: __filename }, async (c,k,m,{reply}) => reply(box('Would You Rather', 'Would you rather ' + pick(WYR), '🤷')));
mishu({ pattern: 'pickup', alias: ['pickupline','flirt'], desc: 'A cheesy pickup line', category: 'fun', react: '😘', filename: __filename }, async (c,k,m,{reply}) => reply(box('Pickup Line', pick(PICKUP), '😘')));

// ─────────── TEXT TOYS: reverse, mock, spaceout ───────────
mishu({ pattern: 'reversetext', alias: ['revtext'], desc: 'Reverse your text', category: 'fun', react: '🔁', filename: __filename, use: '<text>' },
async (c,k,m,{q,reply}) => q ? reply(box('Reversed', [...q].reverse().join(''), '🔁')) : reply(box('Reverse','Give text. Example: .reverse hello','❌')));
mishu({ pattern: 'mock', alias: ['spongebob'], desc: 'sPoNgEbOb mOcK text', category: 'fun', react: '🧽', filename: __filename, use: '<text>' },
async (c,k,m,{q,reply}) => q ? reply(box('Mocking', [...q].map((ch,i)=>i%2?ch.toUpperCase():ch.toLowerCase()).join(''), '🧽')) : reply(box('Mock','Give text. Example: .mock stop copying me','❌')));

// ─────────── SLOT MACHINE ───────────
mishu({ pattern: 'slot', alias: ['slots','jackpot'], desc: 'Spin the slot machine', category: 'fun', react: '🎰', filename: __filename },
async (c,k,m,{reply}) => {
    const s = ['🍒','🍋','🍇','🔔','💎','7️⃣','⭐'];
    const r = [pick(s), pick(s), pick(s)];
    const win = r[0]===r[1] && r[1]===r[2] ? '🎉 JACKPOT!!! 🎉' : (r[0]===r[1]||r[1]===r[2]||r[0]===r[2]) ? '😀 Nice, two match!' : '😔 Try again!';
    reply(box('Slot Machine', `［ ${r.join(' | ')} ］\n\n${win}`, '🎰'));
});

// ─────────── COLOR ───────────
mishu({ pattern: 'color', alias: ['randomcolor','hex'], desc: 'Random color with preview', category: 'fun', react: '🎨', filename: __filename },
async (conn, mek, m, { from }) => {
    const hex = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
    const img = `https://singlecolorimage.com/get/${hex.slice(1)}/600x600`;
    try { await conn.sendMessage(from, { image: { url: img }, caption: box('Random Color', `🎨 HEX: *${hex}*`, '🎨') }, { quoted: mek }); }
    catch { await conn.sendMessage(from, { text: box('Random Color', `🎨 HEX: *${hex}*`, '🎨') }, { quoted: mek }); }
});

// ─────────── FAKE HACK (animation) ───────────
mishu({ pattern: 'hack', alias: ['fakehack'], desc: 'Fake hacking animation (prank)', category: 'fun', react: '💻', filename: __filename, use: '@tag' },
async (conn, mek, m, { from }) => {
    const u = target(m) || mek.sender;
    const steps = [
        '💻 Initializing hack on '+tagName(u)+'...',
        '🔓 [■□□□□□□□□□] 10% — bypassing firewall',
        '🔓 [■■■■□□□□□□] 40% — stealing cookies 🍪',
        '🔓 [■■■■■■■□□□] 70% — reading WhatsApp chats',
        '🔓 [■■■■■■■■■■] 100% — done!',
        '✅ Just kidding 😂 — this is only a prank!',
    ];
    const sent = await conn.sendMessage(from, { text: steps[0], mentions: [u] }, { quoted: mek });
    for (let i = 1; i < steps.length; i++) {
        await new Promise(r => setTimeout(r, 1200));
        try { await conn.sendMessage(from, { text: steps[i], edit: sent.key, mentions: [u] }); }
        catch { await conn.sendMessage(from, { text: steps[i], mentions: [u] }); }
    }
});

// ─────────── IMAGE FUN: cat / dog / meme ───────────
mishu({ pattern: 'cat', alias: ['catpic'], desc: 'Random cat picture', category: 'fun', react: '🐱', filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try { await conn.sendMessage(from, { image: { url: 'https://cataas.com/cat?' + Date.now() }, caption: box('Cat', '🐱 Meow!', '🐱') }, { quoted: mek }); }
    catch { reply(box('Cat','Could not fetch a cat right now.','❌')); }
});
mishu({ pattern: 'dog', alias: ['dogpic'], desc: 'Random dog picture', category: 'fun', react: '🐶', filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try { const d = await axios.get('https://dog.ceo/api/breeds/image/random', { timeout: 12000 });
        await conn.sendMessage(from, { image: { url: d.data.message }, caption: box('Dog', '🐶 Woof!', '🐶') }, { quoted: mek }); }
    catch { reply(box('Dog','Could not fetch a dog right now.','❌')); }
});
mishu({ pattern: 'meme', alias: ['memes'], desc: 'Random meme', category: 'fun', react: '😹', filename: __filename },
async (conn, mek, m, { from, reply }) => {
    try { const d = await axios.get('https://meme-api.com/gimme', { timeout: 12000 });
        await conn.sendMessage(from, { image: { url: d.data.url }, caption: box('Meme', d.data.title || '😹', '😹') }, { quoted: mek }); }
    catch { reply(box('Meme','Could not fetch a meme right now.','❌')); }
});

console.log('👑 BOSS MD MINI — Fun Pack (ship, meters, rps, truth/dare, slot, hack, cat/dog/meme...) loaded!');
