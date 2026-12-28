// `npm run audit`: har command chalata hai aur jo kuch bahar jata hai us mein doosre bots ka naam, link ya tasveer dhoondta hai.
const { startBot, newDb, seed, sleep } = require('./helpers');
const fs = require('fs'), path = require('path');
const { cleanText } = require('../lib/brandGuard');
const SKIP = new Set(['shutdown', 'leave']);
const names = [...new Set(fs.readdirSync(path.join(__dirname, '../plugins')).flatMap(f => {
    const s = fs.readFileSync(path.join(__dirname, '../plugins', f), 'utf8');
    return [...s.matchAll(/pattern:\s*['"`]([a-z0-9_-]+)['"`]/gi), ...s.matchAll(/(?:add|tool|fun|cmd)\(\s*['"]([a-z0-9_-]+)['"]/gi)].map(m => m[1]);
}).concat((process.argv[2] || '').split(',').filter(Boolean)))].filter(n => !SKIP.has(n));
const OK = /^https?:\/\/(raw\.githubusercontent\.com\/rehmanabdul78600786-ctrl|github\.com\/rehmanabdul78600786-ctrl|boss-abdul-rehman\.vercel\.app|boss-md-pairing\.onrender\.com|whatsapp\.com\/channel\/(0029VbC210i2P59dHYVlXW1K|x|ID)|chat\.whatsapp\.com\/(BVsM31RAp4QBXZCd8SEiIN|x)|wa\.me\/923076411099)/i;
const { commands } = require('../mishu');
for (const f of ['boss-fun', 'boss-extras', 'boss-photo', 'boss-brain', 'emotional-tools', 'menu', 'audio-editor']) require(`../plugins/${f}`);
for (const c of commands) if (c.pattern && !SKIP.has(String(c.pattern)) && !names.includes(String(c.pattern))) names.push(String(c.pattern));
if (process.env.ONLY) names.splice(0, names.length, ...names.filter(n => process.env.ONLY.split(',').includes(n)));
(async () => {
    const report = { chali: 0, chup: [], latki: [], purana: [], naam: [], link: [], pic: {} };
    const work = [...names], n = 6;
    await Promise.all(Array.from({ length: n }, async (_, w) => {
        const { files, nums: [num] } = seed(1), bot = await startBot(newDb(files), 19100 + w, { OWNER_NUMBER: num });
        await bot.login(); await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: num });
        while (work.length) {
            const c = work.shift(); bot.sent.length = 0;
            await bot.tell({ cmd: 'message', number: num, text: `.${c}` });
            const arg = { menu: 'all' }[c]; if (arg) await bot.tell({ cmd: 'message', number: num, text: `.${c} ${arg}` });
            for (let i = 0; i < 25 && !bot.sent.some(s => !s.react); i++) await sleep(100);
            await bot.still(1300);
            const out = bot.screen(); out.forEach(o => { delete o._id; }); report.chali++;
            if (!out.length) report.chup.push(c);
            if (out.some(o => /^╔[^\n]*\n║ [▰▱]*▱/u.test(o.text || o.caption || ''))) report.latki.push(c);
            if (out.some(o => /[╭┏┃│]/u.test(o.text || o.caption || '') && !/^ping/.test(c))) report.purana.push(c);
            const text = JSON.stringify(out);
            if (cleanText(text.replace(/https?:\/\/\S+/g, '')) !== text.replace(/https?:\/\/\S+/g, '') || /arslan|mishu|queen/i.test(text)) report.naam.push(c);
            for (const u of text.match(/https?:\/\/[^\s"'\\)]+/g) || []) if (!OK.test(u)) report.link.push(`${c}: ${u.slice(0, 80)}`);
            for (const m of text.matchAll(/assets\/([\w/]+\.jpg)/g)) (report.pic[m[1]] ||= new Set()).add(c);
        }
        await bot.stop();
    }));
    console.log(`Commands chalayin: ${report.chali}`);
    console.log(`Doosre bot ka naam: ${report.naam.length ? report.naam.join(' ') : 'kahin nahi'}`);
    console.log(`Bahar ke link:\n  ${[...new Set(report.link)].join('\n  ') || 'koi nahi'}`);
    console.log(`Chup rahin: ${report.chup.join(' ') || 'koi nahi'}`);
    console.log(`Purana frame: ${report.purana.join(' ') || 'koi nahi'}`);
    console.log(`Loader latka raha: ${report.latki.join(' ') || 'koi nahi'}`);
    for (const [p, c] of Object.entries(report.pic)) console.log(`${p}: ${[...c].join(' ')}`);
    process.exit(report.naam.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
