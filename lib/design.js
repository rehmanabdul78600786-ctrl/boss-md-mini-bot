// ============================================
// lib/design.js - BOSS ka aik hi andaz, har message par
//
// Plugins ke andar purane 5-6 qisam ke frame hain. dress() unhein jate waqt aik hi design mein badal deta hai,
// is liye har plugin alag se badalne ki zaroorat nahi, aur naya plugin bhi khud isi design mein ata hai.
// ============================================
const config = require('../config');

const LINE = '╚══════════════════⬣';
const MID = '╠══════════════════';
const SAYINGS = ['The name is enough.', 'Silent work, loud results.', 'You command, it gets done.', 'Boss work, Boss style.', 'Where Boss stands, Boss rules.', 'Different style, different speed.'];
let turn = Math.floor(Math.random() * SAYINGS.length);
const sign = () => `> 👑 *${config.BOT_NAME}*\n> _${SAYINGS[turn++ % SAYINGS.length]}_`;

// A-Z aur 0-9 ko mota likhna. Links aur commands par nahi lagta, warna woh copy nahi hote.
const bold = s => [...String(s)].map(c => {
    const n = c.codePointAt(0);
    if (n >= 65 && n <= 90) return String.fromCodePoint(0x1D5D4 + n - 65);
    if (n >= 97 && n <= 122) return String.fromCodePoint(0x1D5EE + n - 97);
    if (n >= 48 && n <= 57) return String.fromCodePoint(0x1D7EC + n - 48);
    return c;
}).join('');
const top = title => `╔══❰ ${title} ❱══⬣`;

const TOP = /^\s*\*?\s*[╭┏╔┌]/u, END = /^\s*\*?\s*[╰┗╚└]/u, SIDE = /^\s*\*?\s*[│┃║|]/u;
const RULES = /[╭╮╰╯┏┓┗┛╔╗╚╝┌┐└┘│┃║━─═╠╣⬣◇○⊷✿❰❱〔〕]/gu;
const isRule = l => /[━─═]{4,}/u.test(l) && !l.replace(RULES, '').trim();
const isSign = l => {
    const s = l.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().replace(/^poweredby/, '');
    return s === 'bossmdmini' || s === 'bossmdminibossmdmini' || (/^\s*>/.test(l) && s.startsWith('bossmdmini')) || /^> _.*_$/.test(l) && SAYINGS.some(x => l.includes(x));
};
const strip = l => (/^\s*\*\s*[│┃║|]/u.test(l) ? '*' : '') + l.replace(SIDE, '').replace(/^[\s✿❀]+/u, '').replace(/[\s✿❀]+$/u, '');
// Purane plugins ke phool aur gulabi dil BOSS ke andaz se nahi milte
const tidy = s => s.replace(/💕⃝🕊️/gu, '').replace(/🌸/gu, '⚜️').replace(/^([^\S\n]*[│┃║]?[\s✿]*)[💖💕]\s*/gmu, '$1⚜️ ').replace(/[ \t]*[💕💖]+[ \t]*$/gmu, '');

function framed(text) { return String(text).split('\n').some(l => TOP.test(l)); }

/** Kisi bhi purane frame ko BOSS design mein badalta hai. Jis likhai mein frame nahi, use nahi chherta. */
function dress(text) {
    if (String(text)[0] === '\u2063' || !framed(text)) return String(text); // \u2063: apna libaas pehne hue hai (lib/themes.js)
    const src = tidy(String(text));
    const lines = src.split('\n'), out = [];
    let inside = false;
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (TOP.test(l)) {
            let title = l.replace(RULES, '').replace(/^\s*\*|\*\s*$/g, '').trim();
            // Unwaan aksar agli line mein hota hai, us ke neeche lakeer
            if (!title && SIDE.test(lines[i + 1] || '') && isRule((lines[i + 2] || '').replace(SIDE, ''))) { title = strip(lines[i + 1]); i += 2; }
            if (isSign(title) || /^b.?o.?s.?s.?m.?d$/.test(title.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, ''))) title = '';
            out.push(top(bold((title || `👑 ${config.BOT_NAME}`).replace(/\*/g, '').trim()))); inside = true;
        } else if (END.test(l)) { out.push(LINE); inside = false; }
        else if (isRule(l)) { if (inside) out.push(MID); }
        else if (inside && SIDE.test(l)) {
            const s = strip(l);
            if (!isSign(s)) out.push(s ? `║ ${s}` : '║');
        } else if (!isSign(l)) out.push(inside && l.trim() ? `║ ${l.trim()}` : l);
    }
    if (inside) out.push(LINE);
    return `${out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/(\n║[ \t]*){2,}(?=\n)/g, '\n║').trim()}\n\n${sign()}`;
}

/** Saadi likhai ko frame mein rakhta hai; pehle se frame ho to bas design badalta hai. */
function frame(text, title = `👑 ${config.BOT_NAME}`) {
    const s = tidy(String(text)).trim();
    if (!s || s[0] === '\u2063') return String(text);
    if (framed(s)) return dress(s);
    const lines = s.split('\n').filter(l => !isSign(l));
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const head = top(bold(title));
    // Lambi likhai par har line ke aage lakeer parhna mushkil kar deti hai.
    if (lines.length > 16 || s.length > 700) return `${head}\n\n${lines.join('\n')}\n\n${LINE}\n\n${sign()}`;
    return `${head}\n║\n${lines.map(l => (l.trim() ? `║ ${l}` : '║')).join('\n')}\n║\n${LINE}\n\n${sign()}`;
}
/** Unwaan aur lines se poora box. */
const bossBox = (title, lines) => `${top(bold(title))}\n${[].concat(lines).map(l => (l ? `║ ${l}` : '║')).join('\n')}\n${LINE}\n\n${sign()}`;
module.exports = { bossBox, dress, frame, framed, bold, top, sign, LINE, MID };
