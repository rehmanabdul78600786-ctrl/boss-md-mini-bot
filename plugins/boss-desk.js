// Rozana ke kaam: notes, todo, umar, qist, hissa, waqt, QR waghera. Sab bot ke andar hi banta hai, koi API nahi.
const crypto = require('crypto');
const { add, oops, S, P } = require('../lib/bossKit');

const n = (x, d = 2) => Number(x).toLocaleString('en-US', { maximumFractionDigits: d });
const nums = q => (q.replace(/,/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number);
const me = s => String(s).split('@')[0].split(':')[0];

// ---------- Notes aur todo: har shakhs ke apne ----------
const book = (number, sender, key) => S.get(number, key)[me(sender)] || [];
const keep = (number, sender, key, list) => S.set(number, key, { [me(sender)]: list.length ? list : null });
const priv = isGroup => (isGroup ? ['', '👀 Everyone here can see this. Use it in private for secrets.'] : []);
add('note', ['addnote', 'savenote'], 'tools', 'Save a note', '📝', 'Ali phone number 0300...', async ({ q, number, sender, box }) => { const l = book(number, sender, '_notes'); if (l.length >= 50) throw oops('📝 You already have 50 notes. Delete one first.'); l.push(q.slice(0, 500)); keep(number, sender, '_notes', l); await box('📝 NOTE SAVED', [`Note ${l.length} is saved.`, `See all: ${P}notes`]); });
add('notes', ['mynotes'], 'tools', 'See your notes', '🗒️', '', async ({ number, sender, box, isGroup }) => { const l = book(number, sender, '_notes'); await box('🗒️ YOUR NOTES', l.length ? [...l.map((x, i) => `*${i + 1}.* ${x}`), '', `Delete: ${P}delnote 1`, ...priv(isGroup)] : ['No notes yet.', `Save one: ${P}note buy milk`]); });
add('delnote', ['removenote'], 'tools', 'Delete a note by its number', '🧽', '1', async ({ q, number, sender, box }) => { const l = book(number, sender, '_notes'), i = nums(q)[0] - 1; if (!l[i]) throw oops(`🧽 No note with that number. See ${P}notes`); l.splice(i, 1); keep(number, sender, '_notes', l); await box('🧽 NOTE DELETED', [`${l.length} notes left.`]); });
add('todo', ['task'], 'tools', 'Add a task, or see your tasks', '✅', '', async ({ q, number, sender, box }) => {
    const l = book(number, sender, '_todo'); if (q) { if (l.length >= 50) throw oops('✅ 50 tasks is the limit. Finish some first.'); l.push(q.slice(0, 200)); keep(number, sender, '_todo', l); }
    await box('✅ TO DO', l.length ? [...l.map((x, i) => `⬜ *${i + 1}.* ${x}`), '', `Finished one: ${P}done 1`] : ['Nothing to do. Relax, Boss.', `Add: ${P}todo call the bank`]);
});
add('done', ['finish'], 'tools', 'Mark a task as done', '☑️', '1', async ({ q, number, sender, box }) => { const l = book(number, sender, '_todo'), i = nums(q)[0] - 1; if (!l[i]) throw oops(`☑️ No task with that number. See ${P}todo`); const [x] = l.splice(i, 1); keep(number, sender, '_todo', l); await box('☑️ DONE', [`~${x}~`, l.length ? `${l.length} left.` : '🎉 All finished!']); });

// ---------- Hisab ----------
function date(q) {
    const a = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(q), b = /(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(q), [y, mo, d] = a ? [a[1], a[2], a[3]] : b ? [b[3], b[2], b[1]] : [];
    const t = new Date(Date.UTC(y, mo - 1, d)); if (!y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== +d) throw oops('📅 Write the date as day-month-year, like 25-12-2005'); return t;
}
const today = () => { const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date()).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
add('age', ['myage'], 'tools', 'Exact age from a birth date', '🎂', '25-12-2005', async ({ q, box }) => {
    const b = date(q), t = today(); if (b > t) throw oops('🎂 That date is in the future.');
    let y = t.getUTCFullYear() - b.getUTCFullYear(), m = t.getUTCMonth() - b.getUTCMonth(), d = t.getUTCDate() - b.getUTCDate();
    if (d < 0) { m--; d += new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 0)).getUTCDate(); } if (m < 0) { y--; m += 12; }
    const next = new Date(Date.UTC(t.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate())); if (next < t) next.setUTCFullYear(next.getUTCFullYear() + 1); const left = Math.round((next - t) / 864e5);
    await box('🎂 AGE', [`*${y}* years, *${m}* months, *${d}* days`, `📆 ${n((t - b) / 864e5, 0)} days in total`, left ? `🎁 Next birthday in ${left} days` : '🎉 Happy birthday, today is the day!']);
});
add('countdown', ['daysleft'], 'tools', 'Days until a date', '⏳', '14-08-2027 Independence Day', async ({ q, box }) => { const t = Math.round((date(q) - today()) / 864e5), name = q.replace(/\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/, '').trim() || 'that day'; await box('⏳ COUNTDOWN', [t > 0 ? `*${n(t, 0)}* days until ${name}` : t ? `${name} was ${n(-t, 0)} days ago` : `🎉 ${name} is today!`]); });
add('percent', ['percentage'], 'tools', 'Percentage: 15% of 2000, or 450 of 600', '💯', '15% of 2000', async ({ q, box }) => { const [a, b] = nums(q); if (a === undefined || b === undefined || (!/%/.test(q) && !b)) throw oops(`💯 Example: ${P}percent 15% of 2000\nor ${P}percent 450 of 600`); await box('💯 PERCENT', /%/.test(q) ? [`${a}% of ${n(b)} = *${n(a * b / 100)}*`, `After discount: ${n(b - a * b / 100)}`, `After adding: ${n(b + a * b / 100)}`] : [`${n(a)} of ${n(b)} = *${n(a / b * 100)}%*`]); });
add('emi', ['installment', 'qist'], 'tools', 'Monthly payment of a loan', '🏦', '500000 12 24', async ({ q, box }) => { const [p, r, m] = nums(q); if (!(p > 0 && r >= 0 && m > 0 && m <= 600)) throw oops(`🏦 Example: ${P}emi 500000 12 24\n(amount, yearly rate %, months)`); const i = r / 1200, e = i ? p * i * (1 + i) ** m / ((1 + i) ** m - 1) : p / m; await box('🏦 MONTHLY PAYMENT', [`*${n(e)}* per month`, `Total paid: ${n(e * m)}`, `Extra over the loan: ${n(e * m - p)}`, '', 'Bank fees are not included.']); });
add('splitbill', ['split', 'hissa'], 'tools', 'Split a bill between friends', '🧾', '4500 3', async ({ q, box }) => { const [t, p, tip = 0] = nums(q); if (!(t > 0 && p > 0 && Number.isInteger(p))) throw oops(`🧾 Example: ${P}splitbill 4500 3\nWith 10% tip: ${P}splitbill 4500 3 10`); const all = t * (1 + tip / 100); await box('🧾 SPLIT', [`Total: ${n(all)}`, `👥 ${p} people`, `Each pays *${n(all / p)}*`]); });
const UNITS = { km: ['len', 1000], m: ['len', 1], cm: ['len', .01], mm: ['len', .001], mile: ['len', 1609.344], ft: ['len', .3048], inch: ['len', .0254], yard: ['len', .9144], kg: ['kg', 1], g: ['kg', .001], lb: ['kg', .45359237], oz: ['kg', .028349523125], tola: ['kg', .0116638038], maund: ['kg', 37.3242], l: ['vol', 1], ml: ['vol', .001], gallon: ['vol', 3.785411784], marla: ['area', 25.29285264], kanal: ['area', 505.8570528], acre: ['area', 4046.8564224], sqft: ['area', .09290304], sqm: ['area', 1], sqyd: ['area', .83612736], gb: ['data', 1024], mb: ['data', 1], tb: ['data', 1048576], kb: ['data', 1 / 1024] };
const U = u => ({ miles: 'mile', mi: 'mile', feet: 'ft', foot: 'ft', inches: 'inch', in: 'inch', yards: 'yard', pound: 'lb', pounds: 'lb', lbs: 'lb', litre: 'l', liter: 'l', gram: 'g', grams: 'g', acres: 'acre' }[u] || u);
add('unit', ['unitconvert', 'naap'], 'tools', 'Convert units: km, mile, tola, marla, kg...', '📐', '5 marla sqft', async ({ q, box }) => {
    const [, v, a0, b0] = /^(-?[\d.,]+)\s*([a-z°]+)\s+(?:to\s+|in\s+)?([a-z°]+)$/i.exec(q) || [], v1 = Number(String(v).replace(/,/g, '')), a = U((a0 || '').toLowerCase()), b = U((b0 || '').toLowerCase());
    if (/^(c|f)$/.test(a) && /^(c|f)$/.test(b) && a !== b) return box('🌡️ TEMPERATURE', [`${v1}°${a.toUpperCase()} = *${n(a === 'c' ? v1 * 9 / 5 + 32 : (v1 - 32) * 5 / 9)}°${b.toUpperCase()}*`]);
    if (!UNITS[a] || !UNITS[b] || UNITS[a][0] !== UNITS[b][0] || !Number.isFinite(v1)) throw oops(`📐 Example: ${P}unit 5 marla sqft\n\nUnits: ${Object.keys(UNITS).join(', ')}, c, f`);
    await box('📐 CONVERT', [`${n(v1)} ${a} = *${n(v1 * UNITS[a][1] / UNITS[b][1], 4)} ${b}*`, ...([a, b].some(x => x === 'marla' || x === 'kanal') ? ['', '1 marla = 272.25 sqft here. Some cities use 225 or 250.'] : [])]);
});
const ZONES = { pakistan: 'Asia/Karachi', karachi: 'Asia/Karachi', lahore: 'Asia/Karachi', dubai: 'Asia/Dubai', uae: 'Asia/Dubai', saudi: 'Asia/Riyadh', riyadh: 'Asia/Riyadh', makkah: 'Asia/Riyadh', london: 'Europe/London', uk: 'Europe/London', 'new york': 'America/New_York', usa: 'America/New_York', california: 'America/Los_Angeles', toronto: 'America/Toronto', canada: 'America/Toronto', istanbul: 'Europe/Istanbul', turkey: 'Europe/Istanbul', india: 'Asia/Kolkata', delhi: 'Asia/Kolkata', tokyo: 'Asia/Tokyo', japan: 'Asia/Tokyo', sydney: 'Australia/Sydney', australia: 'Australia/Sydney', berlin: 'Europe/Berlin', germany: 'Europe/Berlin', paris: 'Europe/Paris', malaysia: 'Asia/Kuala_Lumpur', qatar: 'Asia/Qatar', china: 'Asia/Shanghai', bangladesh: 'Asia/Dhaka' };
const clock = z => new Date().toLocaleString('en-US', { timeZone: z, weekday: 'short', hour: 'numeric', minute: '2-digit' });
add('worldtime', ['timein', 'worldclock'], 'tools', 'Time in other countries', '🌍', '', async ({ q, box }) => { const z = ZONES[q.toLowerCase()]; if (q && !z) throw oops(`🌍 I do not know that place.\nTry: ${Object.keys(ZONES).slice(0, 16).join(', ')}`); await box('🌍 WORLD TIME', z ? [`${q}: *${clock(z)}*`] : [['🇵🇰', 'Karachi'], ['🇦🇪', 'Dubai'], ['🇸🇦', 'Riyadh'], ['🇹🇷', 'Istanbul'], ['🇬🇧', 'London'], ['🇺🇸', 'New York'], ['🇯🇵', 'Tokyo'], ['🇦🇺', 'Sydney']].map(([f, c]) => `${f} ${c}: *${clock(ZONES[c.toLowerCase()])}*`)); });

// ---------- Likhai ----------
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '?': '..--..', '.': '.-.-.-', ',': '--..--' };
const BACK = Object.fromEntries(Object.entries(MORSE).map(([a, b]) => [b, a]));
add('morse', ['tomorse'], 'tools', 'Text to Morse code and back', '📡', 'SOS boss', async ({ q, box }) => { const code = /^[.\-\s/]+$/.test(q); await box('📡 MORSE', [code ? q.trim().split(/\s*\/\s*/).map(w => w.split(/\s+/).map(c => BACK[c] || '?').join('')).join(' ').toUpperCase() : q.toLowerCase().slice(0, 300).split(/\s+/).map(w => [...w].map(c => MORSE[c] || '').filter(Boolean).join(' ')).filter(Boolean).join(' / ') || 'Only English letters and numbers work.']); });
add('upper', ['uppercase'], 'tools', 'Text in CAPITAL letters', '🔠', 'hello boss', ({ q, box }) => box('🔠 UPPER', [q.toUpperCase()]));
add('lower', ['lowercase'], 'tools', 'Text in small letters', '🔡', 'HELLO BOSS', ({ q, box }) => box('🔡 LOWER', [q.toLowerCase()]));
add('wordcount', ['countwords'], 'tools', 'Count words and letters', '🧮', 'some long text', ({ q, box }) => { const w = q.split(/\s+/).length; return box('🧮 WORD COUNT', [`Words: *${w}*`, `Letters: *${[...q.replace(/\s/g, '')].length}*`, `Lines: *${q.split('\n').length}*`, `Reading time: about ${Math.max(1, Math.round(w / 200))} min`]); });
add('hash', ['sha256'], 'tools', 'SHA-256 fingerprint of a text', '#️⃣', 'boss', ({ q, box }) => box('#️⃣ SHA-256', [crypto.createHash('sha256').update(q).digest('hex')]));
add('uuid', ['guid'], 'tools', 'Make a random ID', '🆔', '', ({ box }) => box('🆔 UUID', [crypto.randomUUID()]));
add('choose', ['decide', 'chunno'], 'tools', 'Let the Boss decide for you', '🎯', 'pizza, biryani, burger', ({ q, box }) => { const a = q.split(/\s*(?:,|\||\n|\bor\b|\bya\b)\s*/i).filter(Boolean); if (a.length < 2) throw oops(`🎯 Give me two or more choices.\nExample: ${P}choose pizza, biryani`); return box('🎯 THE BOSS SAYS', [`*${a[crypto.randomInt(a.length)]}*`, '', 'Final. No arguments.']); });
add('makeqr', ['qrtext', 'qrmaker'], 'tools', 'QR code of any text or link', '🔳', 'https://example.com', async ({ q, send }) => { if (Buffer.byteLength(q) > 1200) throw oops('🔳 Too long for a QR code. Keep it short.'); const image = await require('qrcode').toBuffer(q, { width: 900, margin: 2, errorCorrectionLevel: 'M' }); await send({ image, caption: `🔳 *QR ready*\n${q.slice(0, 200)}` }); });
