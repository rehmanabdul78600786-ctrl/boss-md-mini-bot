// ============================================
// 👑 BOSS MD MINI — TOOLKIT
// ⚡ Fast, free, keyless APIs (same engine as
//    https://abdul-rehman-tools.vercel.app)
// 🧑‍💻 Owner: Abdul Rehman
// ============================================

const { mishu } = require('../mishu');
const axios = require('axios');
const { bossBox, bossText, FOOTER } = require('../lib/style');

const UA = { 'User-Agent': 'BossMdMini/1.0 (+https://boss-abdul-rehman.vercel.app)' };
const get = (url, opts = {}) => axios.get(url, { timeout: 15000, headers: UA, ...opts }).then(r => r.data);
const enc = encodeURIComponent;

const WX = {
    0:'☀️ Clear sky',1:'🌤️ Mainly clear',2:'⛅ Partly cloudy',3:'☁️ Overcast',
    45:'🌫️ Fog',48:'🌫️ Rime fog',51:'🌦️ Light drizzle',53:'🌦️ Drizzle',55:'🌧️ Heavy drizzle',
    61:'🌦️ Light rain',63:'🌧️ Rain',65:'🌧️ Heavy rain',66:'🌧️ Freezing rain',67:'🌧️ Freezing rain',
    71:'🌨️ Light snow',73:'❄️ Snow',75:'❄️ Heavy snow',77:'🌨️ Snow grains',
    80:'🌦️ Showers',81:'🌧️ Showers',82:'⛈️ Violent showers',85:'🌨️ Snow showers',86:'❄️ Snow showers',
    95:'⛈️ Thunderstorm',96:'⛈️ Thunderstorm + hail',99:'⛈️ Severe thunderstorm'
};

// ─────────────────────────── WEATHER ───────────────────────────
mishu({
    pattern: "weather",
    alias: ["mausam", "wx", "climate"],
    desc: "Live weather + 3-day forecast for any city",
    category: "tools",
    react: "🌦️",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type a city.\nExample: *.weather Gujrat*', 'Weather'));
    try {
        const g = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${enc(q)}&count=1&language=en&format=json`);
        if (!g.results || !g.results[0]) return reply(bossText('No city found with that name.', 'Weather'));
        const c = g.results[0];
        const d = await get(`https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4`);
        const cur = d.current;
        const rows = [
            ['📍','Place', `${c.name}, ${c.country}`],
            ['🌡️','Now', `${Math.round(cur.temperature_2m)}°C (feels ${Math.round(cur.apparent_temperature)}°C)`],
            ['🌥️','Sky', (WX[cur.weather_code] || 'Unknown')],
            ['💧','Humidity', `${cur.relative_humidity_2m}%`],
            ['💨','Wind', `${Math.round(cur.wind_speed_10m)} km/h`],
        ];
        const days = d.daily.time.map((t,i)=>{
            const day = new Date(t).toLocaleDateString('en-GB',{weekday:'short'});
            return ['📅', day, `${Math.round(d.daily.temperature_2m_min[i])}–${Math.round(d.daily.temperature_2m_max[i])}°C · ☔ ${d.daily.precipitation_probability_max[i]??0}%`];
        });
        await reply(bossBox(`Weather — ${c.name}`, [...rows, ...days]));
    } catch (e) { reply(bossText('Could not fetch the weather. Try again in a moment.', 'Weather')); }
});

// ─────────────────────────── PRAYER TIMES ───────────────────────────
mishu({
    pattern: "pray",
    alias: ["praytime", "namaz", "salah", "prayer"],
    desc: "Today's prayer times for any city",
    category: "tools",
    react: "🕌",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type a city and country.\nExample: *.pray Gujrat, Pakistan*', 'Prayer Times'));
    try {
        const d = (await get(`https://api.aladhan.com/v1/timingsByAddress?address=${enc(q)}&method=1&school=1`)).data;
        const want = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
        const icon = {Fajr:'🌙',Sunrise:'🌅',Dhuhr:'☀️',Asr:'🌇',Maghrib:'🌆',Isha:'🌃'};
        const rows = [
            ['📍','City', q],
            ['📅','Date', d.date.readable],
            ['🕋','Hijri', `${d.date.hijri.day} ${d.date.hijri.month.en} ${d.date.hijri.year}`],
            ...want.map(k => [icon[k], k, d.timings[k].slice(0,5)]),
        ];
        await reply(bossBox('Prayer Times', rows));
    } catch (e) { reply(bossText('Could not fetch prayer times. Check the city name.', 'Prayer Times')); }
});

// ─────────────────────────── QR (whatsapp link) ───────────────────────────
mishu({
    pattern: "qr",
    alias: ["waqr", "qrcode"],
    desc: "Make a WhatsApp QR code for a number",
    category: "tools",
    react: "🔳",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    const n = (q||'').replace(/\D/g,'');
    if (n.length < 9 || n.length > 15) return reply(bossText('Type a number with country code.\nExample: *.qr 923001234567*', 'QR Code'));
    const link = 'https://wa.me/' + n.replace(/^0(3\d{9})$/, '92$1');
    const img = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=16&data=${enc(link)}`;
    try {
        await conn.sendMessage(from, { image: { url: img }, caption: bossBox('WhatsApp QR', [['🔗','Link', link],['📷','Scan','to open the chat']]) }, { quoted: mek });
    } catch (e) { reply(bossText(link, 'WhatsApp Link')); }
});

// ─────────────────────────── TRANSLATE ───────────────────────────
mishu({
    pattern: "trt",
    alias: ["translate", "tr"],
    desc: "Translate text (.trt <lang> <text>)",
    category: "tools",
    react: "🌍",
    filename: __filename
}, async (conn, mek, m, { from, args, q, reply }) => {
    if (!q) return reply(bossText('Example: *.trt ur Hello, how are you*\nLanguages: ur ar hi pa es fr de tr zh en', 'Translate'));
    let to = 'ur', text = q;
    if (/^(ur|ar|hi|pa|es|fr|de|tr|zh|en)$/i.test(args[0])) { to = args[0].toLowerCase(); text = args.slice(1).join(' '); }
    if (!text) return reply(bossText('Add the text to translate.', 'Translate'));
    const from2 = /[\u0600-\u06ff]/.test(text) ? 'ur' : /[\u0900-\u097f]/.test(text) ? 'hi' : 'en';
    try {
        const d = await get(`https://api.mymemory.translated.net/get?q=${enc(text.slice(0,450))}&langpair=${from2}|${to}`);
        await reply(bossBox('Translation', [['🗣️','From', from2],['🎯','To', to],['📝','Result', d.responseData.translatedText]]));
    } catch (e) { reply(bossText('Translation failed. Try shorter text.', 'Translate')); }
});

// ─────────────────────────── WIKIPEDIA ───────────────────────────
mishu({
    pattern: "wiki",
    alias: ["wikipedia"],
    desc: "Wikipedia summary for a topic",
    category: "tools",
    react: "📚",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type a topic.\nExample: *.wiki Pakistan*', 'Wikipedia'));
    try {
        const s = (await get(`https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=${enc(q)}`)).query.search[0];
        if (!s) return reply(bossText('No article found for that.', 'Wikipedia'));
        const d = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${enc(s.title)}`);
        const cap = `╭━━〔 📚 ${d.title} 〕━━⬣\n┃ ${d.extract}\n╰━━━━━━━━━━━━━⬣\n🔗 ${d.content_urls?.desktop?.page || ''}\n\n${FOOTER}`;
        if (d.thumbnail?.source) {
            await conn.sendMessage(from, { image: { url: d.thumbnail.source }, caption: cap }, { quoted: mek });
        } else await reply(cap);
    } catch (e) { reply(bossText('Could not fetch the article.', 'Wikipedia')); }
});

// ─────────────────────────── DICTIONARY ───────────────────────────
mishu({
    pattern: "define",
    alias: ["dict", "meaning"],
    desc: "English dictionary meaning of a word",
    category: "tools",
    react: "📖",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type one word.\nExample: *.define success*', 'Dictionary'));
    const w = q.trim().split(/\s+/)[0];
    try {
        const d = await get(`https://api.dictionaryapi.dev/api/v2/entries/en/${enc(w)}`);
        const rows = [['🔤','Word', d[0].word]];
        if (d[0].phonetic) rows.push(['🗣️','Say', d[0].phonetic]);
        d[0].meanings.slice(0,3).forEach(mn => rows.push(['•', mn.partOfSpeech, mn.definitions[0].definition]));
        await reply(bossBox('Dictionary', rows));
    } catch (e) {
        reply(bossText(e?.response?.status === 404 ? 'That word is not in the dictionary.' : 'Lookup failed.', 'Dictionary'));
    }
});

// ─────────────────────────── GITHUB ───────────────────────────
mishu({
    pattern: "github",
    alias: ["gh", "git"],
    desc: "GitHub profile + recent repos",
    category: "tools",
    react: "💻",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type a GitHub username.\nExample: *.github rehmanabdul78600786-ctrl*', 'GitHub'));
    const u = q.replace(/^.*github\.com\//,'').split('/')[0].trim();
    try {
        const d = await get(`https://api.github.com/users/${enc(u)}`);
        const r = await get(`https://api.github.com/users/${enc(u)}/repos?sort=pushed&per_page=20`);
        const rows = [
            ['👤','Name', d.name || d.login],
            ['🔗','Profile', d.html_url],
            ['📦','Repos', d.public_repos],
            ['👥','Followers', d.followers],
            ['📅','Since', d.created_at.slice(0,4)],
        ];
        r.filter(x=>!x.fork).slice(0,5).forEach(x => rows.push(['⭐', x.name, `${x.language||'—'} · ${x.pushed_at.slice(0,10)}`]));
        const cap = bossBox(`GitHub — ${d.login}`, rows);
        if (d.avatar_url) await conn.sendMessage(from, { image: { url: d.avatar_url }, caption: cap }, { quoted: mek });
        else await reply(cap);
    } catch (e) {
        reply(bossText(e?.response?.status === 404 ? 'No GitHub user with that name.' : 'Lookup failed.', 'GitHub'));
    }
});

// ─────────────────────────── CURRENCY ───────────────────────────
mishu({
    pattern: "rate",
    alias: ["currency", "usd", "forex", "convert"],
    desc: "Convert US dollars to any currency (.rate 35 PKR)",
    category: "tools",
    react: "💵",
    filename: __filename
}, async (conn, mek, m, { from, args, q, reply }) => {
    const n = parseFloat((args[0]||'1').replace(/,/g,'')) || 1;
    const to = /^[A-Za-z]{3}$/.test(args[1]||'') ? args[1].toUpperCase() : 'PKR';
    try {
        const d = await get('https://open.er-api.com/v6/latest/USD');
        if (!d.rates[to]) return reply(bossText('That currency code is not listed. Example: *.rate 35 PKR*', 'Currency'));
        const val = (n * d.rates[to]).toLocaleString('en-US',{maximumFractionDigits:2});
        await reply(bossBox('Currency', [
            ['💵','Amount', `$${n} USD`],
            ['🔁','Equals', `${val} ${to}`],
            ['📈','1 USD', `${d.rates[to]} ${to}`],
            ['🕒','Updated', (d.time_last_update_utc||'').slice(5,16)],
        ]));
    } catch (e) { reply(bossText('Could not fetch the rate.', 'Currency')); }
});

// ─────────────────────────── QUOTE ───────────────────────────
mishu({
    pattern: "quote",
    alias: ["quotes", "motivation"],
    desc: "A random motivational quote",
    category: "tools",
    react: "✨",
    filename: __filename
}, async (conn, mek, m, { from, reply }) => {
    try {
        const d = await get('https://zenquotes.io/api/random');
        await reply(bossText(`“${d[0].q}”\n\n— ${d[0].a}`, 'Quote'));
    } catch (e) { reply(bossText('Could not fetch a quote.', 'Quote')); }
});

// ─────────────────────────── SCREENSHOT ───────────────────────────
mishu({
    pattern: "ss",
    alias: ["screenshot", "webshot"],
    desc: "Screenshot of any website",
    category: "tools",
    react: "📸",
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    if (!q) return reply(bossText('Type a website.\nExample: *.ss boss-abdul-rehman.vercel.app*', 'Screenshot'));
    let url = q.trim(); if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    const img = `https://image.thum.io/get/width/1200/crop/800/noanimate/${url}`;
    try {
        await conn.sendMessage(from, { image: { url: img }, caption: bossBox('Screenshot', [['🌐','Site', url]]) }, { quoted: mek });
    } catch (e) { reply(bossText('Could not capture that site.', 'Screenshot')); }
});

console.log('👑 BOSS MD MINI — Toolkit (weather, pray, qr, trt, wiki, define, github, rate, quote, ss) loaded!');
