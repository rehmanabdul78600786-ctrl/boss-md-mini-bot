// Har category ka apna frame aur dialogue, khaas commands ka bilkul apna, aur har command ka apna nishan (react emoji) frame mein.
// Andar likhai ek hi "house" frame mein banti hai (lib/design.js); bhejte waqt yahan us ka libaas badalta hai.
const MARK = '\u2063'; // nazar nahi aata: batata hai ke libaas lag chuka, dobara na lage

// t = unwaan, i = command ka nishan
const THEMES = {
    download: { top: t => `┏━━━━━━━━━━━━━━━━➤\n┃ ${t}\n┣━━━━━━━━━━━━━━━━➤`, side: '┃', mid: '┣━━━━━━━━━━━━━━━━➤', end: i => `┗━━━━━━━ ${i} ━━━━━➤`, say: ['You ask, it lands.', 'Fast hands, clean files.', 'Delivered by the Boss.'] },
    music: { top: t => `╭┈┈ ♪ ┈┈ ♫ ┈┈ ♬ ┈┈\n┊ ${t}\n├┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈`, side: '┊', mid: '├┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈', end: i => `╰┈┈ ♪ ┈┈ ${i} ┈┈ ♬ ┈┈`, say: ['Volume up, world off.', 'Every Boss has a theme song.'] },
    group: { top: t => `╔═══════════════════╗\n    ${t}\n╠═══════════════════╝`, side: '║', mid: '╠════════════════════', end: i => `╚═══════ ${i} ═══════╝`, say: ['One group, one law.', 'Order comes from the top.', 'Respect is not optional.'] },
    ai: { top: t => `╭──────────────────◇\n│ ${t}\n├─ ─ ─ ─ ─ ─ ─ ─ ─ ─`, side: '│', mid: '├─ ─ ─ ─ ─ ─ ─ ─ ─ ─', end: i => `╰─────── ${i} ───────◇`, say: ['Thinking is my hobby.', 'Ask big, think bigger.'] },
    audio: { top: t => `▁▂▃▄▅▆▇█▇▆▅▄▃▂▁\n  ${t}\n`, side: '▏', mid: '▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁', end: i => `▁▂▃▄▅▆ ${i} ▆▅▄▃▂▁`, say: ['Same voice, new face.', 'Bend it till it bangs.'] },
    media: { top: t => `┌─ ● REC ──────────┐\n   ${t}\n├──────────────────`, side: '│', mid: '├──────────────────', end: i => `└────── ${i} ────── ▣`, say: ['Shot, cut, sent.', 'Every frame counts.'] },
    tools: { top: t => `┌──[ ${t} ]\n│`, side: '│', mid: '├──────────────────', end: i => `└──[ ${i} ]──────── ✔`, say: ['Right tool, right now.', 'Work smart, look calm.'] },
    fun: { top: t => `╭•°•°•°•°•°•°•°•°•°•\n┋ ${t}\n├•°•°•°•°•°•°•°•°•°•`, side: '┋', mid: '├•°•°•°•°•°•°•°•°•°•', end: i => `╰•°•°•°• ${i} •°•°•°•°•`, say: ['If they paint you a villain, pose.', 'Too cool to be serious.', 'Main character energy.'] },
    settings: { top: t => `┍━━━━━━━━━━━━━━━━ ⚙\n│ ${t}\n┝━━━━━━━━━━━━━━━━`, side: '│', mid: '┝━━━━━━━━━━━━━━━━', end: i => `┕━━━━━━ ${i} ━━━━━━ ⚙`, say: ['Tuned the Boss way.', 'Your bot, your rules.'] },
    channel: { top: t => `▛▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀\n▌ ${t}\n▌`, side: '▌', mid: '▌▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄', end: i => `▙▄▄▄▄▄▄ ${i} ▄▄▄▄▄▄▄`, say: ['On air, always.', 'First here, then everywhere.'] },
    owner: { top: t => `♛━━━━━━━━━━━━━━━━━♛\n    ${t}\n♛━━━━━━━━━━━━━━━━━♛`, side: ' ', mid: '♛━━━━━━━━━━━━━━━━━♛', end: i => `♛━━━━━━━ ${i} ━━━━━━━♛`, say: ['Only one crown here.', 'The throne is taken.'] }
};
// Khaas commands
const OWN = {
    alive: { top: t => `◢◤◢◤◢◤◢◤◢◤◢◤◢◤\n   ${t}\n◢◤◢◤◢◤◢◤◢◤◢◤◢◤`, side: '▸', mid: '◢◤◢◤◢◤◢◤◢◤◢◤◢◤', end: () => '◢◤◢◤◢◤◢◤◢◤◢◤◢◤', say: ['Still standing. Still the Boss.', 'Never off duty.'] },
    owner: { top: t => `✦━━━━━━━━━━━━━━━━━✦\n      ${t}\n✦━━━━━━━━━━━━━━━━━✦`, side: '✧', mid: '✦━━━━━━━━━━━━━━━━━✦', end: () => '✦━━━━━━━ 🥃 ━━━━━━━✦', say: ['Behind every bot, a Boss.'] },
    runtime: { top: t => `⏱ ${t}\n▰▰▰▰▰▰▰▰▰▰▰▰▱▱`, side: '◷', mid: '▰▰▰▰▰▰▰▰▰▰▰▰▱▱', end: () => '▰▰▰▰▰▰▰▰▰▰▰▰▱▱', say: ['Time respects the Boss.'] },
    guard: { top: t => `▟█████████████████▙\n      ${t}\n▜█████████████████▛`, side: '▐', mid: '▐ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬', end: () => '▀▀▀▀▀▀▀ 🛡️ ▀▀▀▀▀▀▀', say: ['Nothing gets past the gate.'] },
    warn: { top: t => `⚠️ ▬▬▬▬▬▬▬▬▬▬▬▬▬ ⚠️\n    ${t}\n`, side: '🟥', mid: '▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬', end: () => '⚠️ ▬▬▬▬▬▬▬▬▬▬▬▬▬ ⚠️', say: ['Three strikes. No fourth.'] },
    rules: { top: t => `╭──────────────────╮\n)   ${t}\n│`, side: '│ ', mid: '│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄', end: () => '╰──────────── 🖋️ ──╯', say: ['Written once. Followed always.'] },
    welcome: { top: t => `❀━━━━━━━━━━━━━━━━━❀\n     ${t}\n❀━━━━━━━━━━━━━━━━━❀`, side: '➺', mid: '❀━━━━━━━━━━━━━━━━━❀', end: () => '❀━━━━━━━ 🥂 ━━━━━━━❀', say: ['New face, same family.'] },
    goodbye: { top: t => `·  ˚  ✦  ·  ˚  ✦  ·\n     ${t}\n`, side: '│', mid: '·  ˚  ·  ˚  ·  ˚  ·', end: () => '·  ˚  ✦  ·  ˚  ✦  ·', say: ['Doors open both ways.'] },
    afk: { top: t => `☾ ･ ｡ﾟ ☆ ･ ｡ﾟ ☾\n   ${t}\n`, side: '☁', mid: '･ ｡ﾟ ･ ｡ﾟ ･ ｡ﾟ ･ ｡ﾟ', end: () => '☾ ･ ｡ﾟ ☆ ･ ｡ﾟ ☾', say: ['Even a Boss needs rest.'] },
    remind: { top: t => `⏰ ┅┅┅┅┅┅┅┅┅┅┅┅┅\n   ${t}\n`, side: '┇', mid: '┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅', end: () => '┅┅┅┅┅┅┅┅┅┅┅┅┅ ⏰', say: ['The Boss never forgets.'] },
    calc: { top: t => `┌──────────────────┐\n│ ${t}\n├──┬──┬──┬──┬──┬──┤`, side: '│', mid: '├──┼──┼──┼──┼──┼──┤', end: () => '└──┴──┴──┴──┴──┴──┘', say: ['Numbers do not lie.'] },
    ginfo: { top: t => `▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀\n   ${t}\n`, side: '▪', mid: '▪ ▪ ▪ ▪ ▪ ▪ ▪ ▪ ▪ ▪', end: () => '▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄', say: ['Know your people.'] },
    tagall: { top: t => `📣 ❯❯❯❯❯❯❯❯❯❯❯❯❯\n   ${t}\n`, side: '❯', mid: '❯❯❯❯❯❯❯❯❯❯❯❯❯❯❯', end: () => '❮❮❮❮❮❮❮❮❮❮❮❮❮ 📣', say: ['When the Boss calls, you show up.'] },
    duel: { top: t => `⚔️ ══════╬══════ ⚔️\n      ${t}\n`, side: '┃', mid: '═══════╬═══════', end: () => '⚔️ ══════╬══════ ⚔️', say: ['Only one walks out.'] },
    raid: { top: t => `👹 ▓▒░▒▓▒░▒▓▒░▒▓ 👹\n    ${t}\n`, side: '▓', mid: '▓▒░▒▓▒░▒▓▒░▒▓▒░', end: () => '▓▒░▒▓▒░ ⚔️ ░▒▓▒░▒▓', say: ['Big villain, bigger crew.'] },
    heist: { top: t => `💵 $ $ $ $ $ $ $ $ 💵\n    ${t}\n`, side: '＄', mid: '$ $ $ $ $ $ $ $ $ $', end: () => '💵 $ $ $ $ $ $ $ $ 💵', say: ['In and out. No noise.'] },
    ttt: { top: t => `╋━━━╋━━━╋━━━╋━━━╋\n   ${t}\n`, side: '┃', mid: '╋━━━╋━━━╋━━━╋━━━╋', end: () => '╋━━━╋━━━╋━━━╋━━━╋', say: ['Think two moves ahead.'] },
    seal: { top: t => `┌┄┄┄┄┄┄ 🔐 ┄┄┄┄┄┄┐\n   ${t}\n`, side: '┆', mid: '├┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┤', end: () => '└┄┄┄┄┄┄ 🗝️ ┄┄┄┄┄┄┘', say: ['Secrets stay with the Boss.'] },
    weather: { top: t => `☁️ ･ ☀️ ･ ☁️ ･ 🌧️ ･ ☁️\n   ${t}\n`, side: '≋', mid: '≋≋≋≋≋≋≋≋≋≋≋≋≋≋≋', end: () => '≋≋≋≋≋≋≋ 🌍 ≋≋≋≋≋≋≋', say: ['Rain or shine, on time.'] },
    antidelete: { top: t => `✂┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n   ${t}\n`, side: '┆', mid: '✂┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄', end: () => '┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄✂', say: ['Deleted is not forgotten.'] }
};
Object.assign(OWN, { unseal: OWN.seal, hit: OWN.raid, in: OWN.heist, unwarn: OWN.warn, warnings: OWN.warn, setrules: OWN.rules });
const SAME = { security: 'group', utility: 'media', general: 'media', info: 'channel' };
const of = cmd => OWN[cmd?.pattern] || THEMES[SAME[String(cmd?.category).toLowerCase()] || String(cmd?.category).toLowerCase()];

const DULL = /^(🌸|💕|💖|🎀|❤️|🦋)?$/u; // purane plugins ka ek jaisa phool nishan nahi ginte
const ICONS = { download: '📥', music: '🎵', ai: '🤖', audio: '🎧', group: '🛡️', fun: '🎭', media: '🖼️', owner: '👑', tools: '🧰', settings: '⚙️', channel: '📢' };
const iconOf = cmd => (cmd && !DULL.test(cmd.react || '') ? cmd.react : ICONS[SAME[String(cmd?.category).toLowerCase()] || String(cmd?.category).toLowerCase()] || '⚡');

let turn = 0;
/** House frame wali likhai ko command ka apna libaas pehnata hai. Jis likhai mein house frame nahi, use nahi chherta. */
function theme(text, cmd) {
    const src = String(text), t = of(cmd);
    if (!t || src.startsWith(MARK) || !/^╔══❰ .* ❱══⬣$/mu.test(src)) return src;
    const out = src.split('\n').map(l => {
        const head = /^╔══❰ (.*) ❱══⬣$/u.exec(l);
        if (head) return t.top(head[1]);
        if (/^╠═+$/u.test(l)) return t.mid;
        if (/^╚═+⬣$/u.test(l)) return t.end(iconOf(cmd));
        if (/^> _.*_$/.test(l)) return `> _${t.say[turn++ % t.say.length]}_`;
        if (l.startsWith('║') && !l.slice(1).trim()) return /[┃│║┊┆┋┇▌▐▏▓]/u.test(t.side) ? t.side.trim() : ''; // khali line par akela emoji ajeeb lagta hai
        return l.startsWith('║') ? (t.side + l.slice(1)).trimEnd() : l;
    });
    return MARK + out.join('\n');
}
module.exports = { theme, iconOf, MARK, THEMES, OWN };
