// Khel aur khel ke sikkay. Koi API nahi, is liye kabhi band nahi hota. Sikkay asli paisa nahi.
const crypto = require('crypto');
const { add, user, tag, bossBox, S, P, mishu, oops } = require('../lib/bossKit');
const { theme } = require('../lib/themes');

const pick = a => a[crypto.randomInt(a.length)], rnd = (a, b) => a + crypto.randomInt(b - a + 1), n = x => Number(x).toLocaleString('en-US');

// ---------- Batwa ----------
const acc = (num, who) => ({ coins: 0, ...(S.get(num, '_bank')[user(who)] || {}) });
const put = (num, who, a) => S.set(num, '_bank', { [user(who)]: a });
const give = (num, who, coins) => { const a = acc(num, who); a.coins = Math.max(0, a.coins + coins); put(num, who, a); return a.coins; };
const left = ms => { const m = Math.ceil(ms / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
function cool(num, who, key, ms) {
    const a = acc(num, who), wait = (a[key] || 0) + ms - Date.now();
    if (wait > 0) throw oops(`⏳ Too soon, Boss. Come back in ${left(wait)}.`);
    a[key] = Date.now(); put(num, who, a);
}
add('wallet', ['coins', 'mycoins'], 'fun', 'See your game coins', '👛', '', async ({ number, sender, target, box }) => { const w = target || sender; await box('👛 WALLET', [tag(w), `🪙 *${n(acc(number, w).coins)}* coins`, '', `Earn: ${P}daily ${P}work ${P}fish`, `Play: ${P}guess ${P}hangman ${P}mathgame`, 'Game coins only, not real money.'], [w]); });
add('daily', ['claim'], 'fun', 'Free coins every day', '🎁', '', async ({ number, sender, box }) => { cool(number, sender, 'daily', 864e5); const c = rnd(300, 700); await box('🎁 DAILY GIFT', [`${tag(sender)} got *${c}* coins`, `🪙 Total: ${n(give(number, sender, c))}`], [sender]); });
const JOBS = ['drove a rickshaw across the city', 'sold samosas outside the stadium', 'fixed a phone with one screwdriver', 'guarded the chai stall all night', 'coded a bot before breakfast', 'delivered biryani in the rain', 'won an argument with a shopkeeper'];
add('work', ['job'], 'fun', 'Work and earn coins', '🛠️', '', async ({ number, sender, box }) => { cool(number, sender, 'work', 18e5); const c = rnd(80, 260); await box('🛠️ WORK', [`${tag(sender)} ${pick(JOBS)}.`, `💵 Paid: *${c}* coins`, `🪙 Total: ${n(give(number, sender, c))}`], [sender]); });
const SEA = [['👢 an old boot', 5], ['🦐 a tiny shrimp', 30], ['🐟 a fish', 80], ['🐠 a golden fish', 180], ['🦈 a shark', 400], ['💰 a treasure box', 800]];
add('fish', ['fishing'], 'fun', 'Go fishing for coins', '🎣', '', async ({ number, sender, box }) => { cool(number, sender, 'fish', 6e5); const r = crypto.randomInt(100), [what, c] = SEA[r < 15 ? 0 : r < 45 ? 1 : r < 75 ? 2 : r < 90 ? 3 : r < 98 ? 4 : 5]; await box('🎣 FISHING', [`${tag(sender)} caught ${what}!`, `💵 Sold for *${c}* coins`, `🪙 Total: ${n(give(number, sender, c))}`], [sender]); });
add('rob', ['loot'], 'fun', 'Try to rob a friend (game)', '🥷', '', async ({ number, sender, target, box }) => {
    if (!target || user(target) === user(sender)) throw oops(`🥷 Tag a friend.\nExample: ${P}rob @friend`);
    const rich = acc(number, target).coins; if (rich < 100) throw oops('🥷 That pocket is empty. Pick someone richer.');
    cool(number, sender, 'rob', 36e5);
    if (crypto.randomInt(100) < 45) { const c = Math.floor(rich * rnd(5, 20) / 100); give(number, target, -c); await box('🥷 ROBBERY', [`${tag(sender)} took *${n(c)}* coins from ${tag(target)}!`, `🪙 Total: ${n(give(number, sender, c))}`], [sender, target]); }
    else { const c = Math.min(acc(number, sender).coins, rnd(50, 200)); give(number, target, c); give(number, sender, -c); await box('🚔 BUSTED', [`${tag(sender)} got caught!`, `💸 Paid ${n(c)} coins to ${tag(target)}`], [sender, target]); }
});
add('pay', ['givecoins'], 'fun', 'Give coins to a friend', '🤝', '', async ({ number, sender, target, q, box }) => {
    const c = Number((q.replace(/@\d+/g, '').match(/\d+/) || [])[0]); if (!target || !c || user(target) === user(sender)) throw oops(`🤝 Example: ${P}pay @friend 100`);
    if (acc(number, sender).coins < c) throw oops('🪙 You do not have that many coins.');
    give(number, sender, -c); give(number, target, c); await box('🤝 PAID', [`${tag(sender)} gave *${n(c)}* coins to ${tag(target)}`], [sender, target]);
});
add('leaderboard', ['richlist', 'toprich'], 'fun', 'Richest players', '🏆', '', async ({ number, box, sender, isGroup, participants }) => {
    const here = isGroup ? new Set((participants || []).flatMap(p => [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(user))) : new Set([user(sender)]);
    const top = Object.entries(S.get(number, '_bank')).filter(([w, a]) => here.has(w) && a.coins > 0).sort((a, b) => b[1].coins - a[1].coins).slice(0, 10);
    if (!top.length) throw oops(`🏆 Nobody has coins yet. Start with ${P}daily`);
    const ids = top.map(([w]) => (participants || []).flatMap(p => [p.id, p.lid, p.phoneNumber, p.jid]).find(j => j && user(j) === w) || sender);
    await box('🏆 RICHEST BOSSES', top.map(([w, a], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} @${w} 🪙 ${n(a.coins)}`), ids);
});

// ---------- Jawab dene wale khel ----------
const WORDS = 'planet mango cricket pakistan computer elephant mountain football keyboard diamond kitchen library monsoon rainbow bicycle dolphin airport journey thunder village teacher chocolate volcano umbrella hospital captain museum lantern shadow engine'.split(' ');
const CAPS = { Pakistan: 'Islamabad', Turkey: 'Ankara', Japan: 'Tokyo', Egypt: 'Cairo', France: 'Paris', Canada: 'Ottawa', Australia: 'Canberra', Brazil: 'Brasilia', 'Saudi Arabia': 'Riyadh', Iran: 'Tehran', Germany: 'Berlin', Spain: 'Madrid', Italy: 'Rome', Russia: 'Moscow', China: 'Beijing', Kenya: 'Nairobi', Indonesia: 'Jakarta', Bangladesh: 'Dhaka', Afghanistan: 'Kabul', Iraq: 'Baghdad', Qatar: 'Doha', Oman: 'Muscat', Norway: 'Oslo', Greece: 'Athens', Portugal: 'Lisbon', Nepal: 'Kathmandu', Thailand: 'Bangkok', Morocco: 'Rabat', Malaysia: 'Kuala Lumpur', 'South Korea': 'Seoul' };
const FLAGS = { Pakistan: '🇵🇰', Turkey: '🇹🇷', Japan: '🇯🇵', Egypt: '🇪🇬', France: '🇫🇷', Canada: '🇨🇦', Australia: '🇦🇺', Brazil: '🇧🇷', 'Saudi Arabia': '🇸🇦', Iran: '🇮🇷', Germany: '🇩🇪', Spain: '🇪🇸', Italy: '🇮🇹', China: '🇨🇳', Kenya: '🇰🇪', Bangladesh: '🇧🇩', Afghanistan: '🇦🇫', Iraq: '🇮🇶', Qatar: '🇶🇦', Oman: '🇴🇲', Norway: '🇳🇴', Greece: '🇬🇷', Portugal: '🇵🇹', Nepal: '🇳🇵', Thailand: '🇹🇭', Morocco: '🇲🇦', Malaysia: '🇲🇾', Argentina: '🇦🇷', Mexico: '🇲🇽', India: '🇮🇳' };
const games = new Map(), room = (conn, from) => `${user(conn.user?.id)}|${from}`, plain = s => String(s).toLowerCase().replace(/[^a-z0-9-]/g, '');
const mix = w => { const a = [...w]; for (let i = a.length - 1; i; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.join('') === w ? mix(w) : a.join(''); };
const mask = g => [...g.word].map(c => (g.seen.has(c) ? c.toUpperCase() : '_')).join(' ');
const GALLOWS = ['😎', '🙂', '😐', '😟', '😨', '😱', '💀'];
async function start(ctx, g) {
    const id = room(ctx.conn, ctx.from); if (games.has(id)) throw oops(`🎮 A game is already running here. Finish it or type ${P}endgame`);
    g.timer = setTimeout(() => { if (games.get(id) !== g) return; games.delete(id); ctx.conn.sendMessage(ctx.from, { text: theme(bossBox('⌛ TIME UP', [`The answer was *${g.show}*`, `Play again: ${P}${g.cmd}`]), { category: 'fun' }) }).catch(() => {}); }, g.time || 90000);
    g.timer.unref?.(); games.set(id, g); // pehle darj, phir message: warna jaldi wala jawab chhoot jata hai
    try { await ctx.box(g.title, g.ask); } catch (e) { clearTimeout(g.timer); games.delete(id); throw e; }
}
add('guess', ['guessnumber'], 'fun', 'Guess the number from 1 to 100', '🔢', '', ctx => { const x = rnd(1, 100); return start(ctx, { cmd: 'guess', kind: 'num', x, show: String(x), prize: 120, tries: 0, time: 180000, title: '🔢 GUESS THE NUMBER', ask: ['I am thinking of a number from 1 to 100.', 'Just type your guess.', '🎁 Win up to 120 coins'] }); });
add('hangman', ['wordguess'], 'fun', 'Guess the hidden word letter by letter', '🪢', '', ctx => { const word = pick(WORDS), g = { cmd: 'hangman', kind: 'hang', word, show: word, prize: 150, seen: new Set(), bad: 0, time: 300000, title: '🪢 HANGMAN' }; g.ask = [mask(g), '', `${word.length} letters. Type one letter or the full word.`, '6 mistakes and it is over.']; return start(ctx, g); });
add('mathgame', ['mathrace'], 'fun', 'First correct answer wins', '➗', '', ctx => { const a = rnd(12, 60), b = rnd(3, 19), c = rnd(5, 90), x = a * b + c; return start(ctx, { cmd: 'mathgame', kind: 'num1', x, show: String(x), prize: 100, time: 60000, title: '➗ MATH RACE', ask: [`*${a} × ${b} + ${c} = ?*`, '', 'First correct answer wins. 60 seconds.'] }); });
add('scramble', ['jumble'], 'fun', 'Put the mixed letters in order', '🔤', '', ctx => { const w = pick(WORDS); return start(ctx, { cmd: 'scramble', kind: 'word', ok: [w], show: w, prize: 90, title: '🔤 SCRAMBLE', ask: [`*${mix(w).toUpperCase().split('').join(' ')}*`, '', 'What is the word?'] }); });
add('capital', ['capitalquiz'], 'fun', 'Name the capital city', '🏛️', '', ctx => { const c = pick(Object.keys(CAPS)); return start(ctx, { cmd: 'capital', kind: 'word', ok: [CAPS[c]], show: CAPS[c], prize: 70, title: '🏛️ CAPITAL QUIZ', ask: [`What is the capital of *${c}*?`] }); });
add('flagquiz', ['guessflag'], 'fun', 'Which country is this flag', '🚩', '', ctx => { const c = pick(Object.keys(FLAGS)); return start(ctx, { cmd: 'flagquiz', kind: 'word', ok: [c], show: c, prize: 60, title: '🚩 FLAG QUIZ', ask: [FLAGS[c], '', 'Which country is this?'] }); });
add('endgame', ['stopgame'], 'fun', 'Stop the running game', '🛑', '', async ({ conn, from, box }) => { const id = room(conn, from), g = games.get(id); if (!g) throw oops('🎮 No game is running here.'); clearTimeout(g.timer); games.delete(id); await box('🛑 GAME OVER', [`The answer was *${g.show}*`]); });
mishu({ on: 'body', dontAddCommandList: true, filename: __filename }, async (conn, mek, m, { from, sender, body, botNumber }) => {
    const id = room(conn, from), g = games.get(id), text = String(body || '').trim();
    if (!g || !text || text.length > 30 || /[║╔╭┃┏]/u.test(text)) return;
    const say = (title, lines, mentions = [sender]) => conn.sendMessage(from, { text: theme(bossBox(title, lines), { pattern: g.cmd, category: 'fun' }), mentions }, { quoted: mek });
    const win = () => { clearTimeout(g.timer); games.delete(id); const c = Math.max(20, g.prize - (g.tries || 0) * 10); return say('🏆 WINNER', [`${tag(sender)} got it: *${g.show}*`, `🪙 +${c} coins, total ${n(give(String(botNumber || user(conn.user?.id)).replace(/\D/g, ''), sender, c))}`]); };
    if (g.kind.startsWith('num')) {
        if (!/^\d{1,6}$/.test(text)) return;
        if (Number(text) === g.x) return win();
        if (g.kind === 'num1') return conn.sendMessage(from, { react: { text: '❌', key: mek.key } });
        g.tries++; return say(Number(text) < g.x ? '⬆️ HIGHER' : '⬇️ LOWER', [`${tag(sender)} guessed ${text}`]);
    }
    if (g.kind === 'word') { if (g.ok.some(o => plain(o) === plain(text))) return win(); return; }
    const l = text.toLowerCase(); if (l === g.word) return win();
    if (!/^[a-z]$/.test(l) || g.seen.has(l)) return;
    g.seen.add(l);
    if (!g.word.includes(l) && ++g.bad >= 6) { clearTimeout(g.timer); games.delete(id); return say('💀 GAME OVER', [`The word was *${g.word}*`]); }
    if ([...g.word].every(c => g.seen.has(c))) return win();
    return say(`${GALLOWS[g.bad]} HANGMAN`, [mask(g), '', `Mistakes: ${g.bad}/6`, `Used: ${[...g.seen].join(' ')}`]);
});
