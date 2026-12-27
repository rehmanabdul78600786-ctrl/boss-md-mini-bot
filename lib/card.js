// Tasveer wale card bot khud banata hai, kisi server ke baghair. SVG likhte hain, resvg usay JPEG/PNG bana deta hai.
const fs = require('fs');
const path = require('path');
const { client } = require('./qapi');
const { funPic, bossPic } = require('./brand');

const FONTS = path.join(__dirname, '..', 'assets', 'fonts');
const fontFiles = fs.readdirSync(FONTS).map(f => path.join(FONTS, f));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Emoji aur ajeeb nishan font mein nahi hote, khali dabbe bante hain
const clean = (s, max = 18) => String(s || '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim() || 'UNKNOWN';
const uri = buf => `data:${buf[0] === 0x89 ? 'image/png' : 'image/jpeg'};base64,${buf.toString('base64')}`;
// Naam lamba ho to likhai chhoti, taake card se bahar na jaye
const fit = (text, big, width, ratio = 0.5) => Math.min(big, Math.floor(width / (text.length * ratio)));

async function face(conn, jid) {
    try {
        const url = await Promise.race([conn.profilePictureUrl(jid, 'image'), new Promise((_, no) => setTimeout(() => no(new Error('der')), 5000))]);
        const { data } = await client.get(url, { responseType: 'arraybuffer', timeout: 8000 });
        const buf = Buffer.from(data);
        if (buf[0] === 0xff || buf[0] === 0x89) return buf;
    } catch (_) {}
    return fs.readFileSync(funPic); // DP chhupi ho to villain wali pic
}
// Card banate waqt load hoti hai: yeh library na chale to baqi commands phir bhi chalti hain
const render = svg => new (require('@resvg/resvg-js').Resvg)(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Anton' } }).render().asPng();

function bossCard({ photo, name, number, rank, power, id }) {
    const n = clean(name).toUpperCase();
    return render(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="680" viewBox="0 0 1080 680">
<defs><clipPath id="p"><rect x="56" y="150" width="330" height="410" rx="14"/></clipPath><clipPath id="c"><rect x="470" y="-95" width="590" height="636"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc9a"/><stop offset=".55" stop-color="#c9973f"/><stop offset="1" stop-color="#8a5f1f"/></linearGradient>
<linearGradient id="u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120c0a"/><stop offset=".4" stop-color="#120c0a"/><stop offset="1" stop-color="#120c0a" stop-opacity="0"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#120c0a"/><stop offset=".62" stop-color="#120c0a" stop-opacity=".9"/><stop offset="1" stop-color="#120c0a" stop-opacity=".25"/></linearGradient></defs>
<rect width="1080" height="680" fill="#120c0a"/><image xlink:href="${uri(fs.readFileSync(bossPic))}" x="470" y="-150" width="620" height="714" clip-path="url(#c)" transform="translate(0 118)"/><rect width="1080" height="680" fill="url(#s)"/><rect x="440" y="20" width="620" height="300" fill="url(#u)"/>
<rect x="18" y="18" width="1044" height="644" rx="26" fill="none" stroke="url(#g)" stroke-width="5"/>
<text x="56" y="108" font-family="Playfair Display" font-weight="900" font-size="58" fill="url(#g)">Boss MD Mini</text>
<image xlink:href="${uri(photo)}" x="56" y="150" width="330" height="410" preserveAspectRatio="xMidYMid slice" clip-path="url(#p)"/><rect x="56" y="150" width="330" height="410" rx="14" fill="none" stroke="#c9973f" stroke-width="4"/>
<g font-family="Anton, Noto Sans Arabic"><text x="426" y="236" font-size="${fit(n, 84, 590)}" fill="#fff">${esc(n)}</text>
<text x="426" y="304" font-size="38" fill="#e0453a">${esc(rank)}</text>
<text x="426" y="384" font-size="26" fill="#cdb98f">Number</text><text x="426" y="424" font-size="34" fill="#fff">${esc(number)}</text>
<text x="426" y="484" font-size="26" fill="#cdb98f">Power</text><text x="960" y="484" font-size="26" fill="#fff" text-anchor="end">${power}%</text>
<rect x="426" y="504" width="534" height="22" rx="11" fill="#3a2a20"/><rect x="426" y="504" width="${534 * power / 100}" height="22" rx="11" fill="url(#g)"/>
<text x="56" y="624" font-size="30" fill="#cdb98f">Card no. ${id}</text><text x="960" y="624" font-size="30" fill="#cdb98f" text-anchor="end">Issued by the Boss</text></g></svg>`);
}
function wantedPoster({ photo, name, crime, reward }) {
    const n = clean(name).toUpperCase(), c = clean(crime, 34);
    return render(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="900" height="1200" viewBox="0 0 900 1200">
<defs><radialGradient id="p" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ecd6a4"/><stop offset=".7" stop-color="#d5b577"/><stop offset="1" stop-color="#8d6632"/></radialGradient>
<filter id="t" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .18 0 0 0 0 .05 0 0 0 .9 -.32"/></filter>
<filter id="o" color-interpolation-filters="sRGB"><feColorMatrix values=".42 .56 .16 0 .02 .34 .48 .14 0 0 .22 .34 .1 0 0 0 0 0 1 0"/></filter></defs>
<rect width="900" height="1200" fill="url(#p)"/><rect width="900" height="1200" filter="url(#t)" opacity=".55"/>
<rect x="34" y="34" width="832" height="1132" fill="none" stroke="#3a2208" stroke-width="8"/><rect x="50" y="50" width="800" height="1100" fill="none" stroke="#3a2208" stroke-width="2"/>
<g font-family="Rye, Noto Sans Arabic" fill="#2e1a06" text-anchor="middle"><text x="450" y="196" font-size="148">WANTED</text><text x="450" y="256" font-size="38">Dead or online</text>
<rect x="190" y="290" width="520" height="520" fill="#2e1a06"/><image xlink:href="${uri(photo)}" x="202" y="302" width="496" height="496" preserveAspectRatio="xMidYMin slice" filter="url(#o)"/>
<text x="450" y="892" font-size="${fit(n, 74, 760, 0.72)}">${esc(n)}</text><text x="450" y="946" font-size="${fit(c, 34, 760, 0.62)}">For ${esc(c)}</text>
<text x="450" y="1052" font-size="88">Rs ${reward.toLocaleString('en-US')}</text><text x="450" y="1118" font-size="26">Just a joke by Boss MD Mini</text></g></svg>`);
}
function groupPoster({ title, top, total, busiest }) {
    const max = top[0].count, t = clean(title, 26);
    const rows = top.map((x, i) => `<text x="70" y="${402 + i * 118}" font-size="40" fill="#fff">${i + 1}. ${esc(clean(x.name, 20))}</text><text x="830" y="${402 + i * 118}" font-size="40" fill="#f6dc9a" text-anchor="end">${x.count}</text><rect x="70" y="${420 + i * 118}" width="760" height="20" rx="10" fill="#33251d"/><rect x="70" y="${420 + i * 118}" width="${Math.max(20, 760 * x.count / max)}" height="20" rx="10" fill="${i ? '#c9973f' : '#e0453a'}"/>`).join('');
    return render(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125"><rect width="900" height="1125" fill="#120c0a"/><rect x="20" y="20" width="860" height="1085" rx="26" fill="none" stroke="#c9973f" stroke-width="4"/>
<g font-family="Anton, Noto Sans Arabic"><text x="70" y="140" font-size="${fit(t, 76, 760)}" fill="#fff">${esc(t)}</text><text x="70" y="220" font-size="44" fill="#f6dc9a">${total} messages, busiest hour ${busiest}</text><text x="70" y="310" font-size="34" fill="#cdb98f">Top talkers</text>${rows}</g>
<text x="70" y="1050" font-family="Playfair Display" font-weight="900" font-size="44" fill="#c9973f">Boss MD Mini</text></svg>`);
}
function groupCard({ photo, word, group, count }) {
    const g = clean(group, 30);
    return render(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="608" viewBox="0 0 1080 608"><defs><clipPath id="c"><circle cx="250" cy="304" r="164"/></clipPath><filter id="b" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="36"/></filter><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc9a"/><stop offset="1" stop-color="#b98a37"/></linearGradient></defs>
<image xlink:href="${uri(photo)}" x="-60" y="-300" width="1200" height="1200" preserveAspectRatio="xMidYMid slice" filter="url(#b)"/><rect width="1080" height="608" fill="#0d0807" opacity=".74"/><rect x="18" y="18" width="1044" height="572" rx="26" fill="none" stroke="url(#g)" stroke-width="4"/>
<image xlink:href="${uri(photo)}" x="86" y="140" width="328" height="328" preserveAspectRatio="xMidYMid slice" clip-path="url(#c)"/><circle cx="250" cy="304" r="168" fill="none" stroke="url(#g)" stroke-width="8"/>
<text x="476" y="286" font-family="Playfair Display" font-weight="900" font-size="100" fill="url(#g)">${esc(word)}</text><text x="476" y="368" font-family="${/\p{Script=Arabic}/u.test(g) ? 'Noto Sans Arabic, Anton' : 'Anton, Noto Sans Arabic'}" font-size="${fit(g, 58, 540)}" fill="#fff">${esc(g)}</text>
<text x="476" y="428" font-family="Anton" font-size="34" fill="#cdb98f">${count} members</text><text x="1024" y="560" font-family="Playfair Display" font-weight="900" font-size="28" fill="#c9973f" text-anchor="end">Boss MD Mini</text></svg>`);
}
function aliveCard({ name, up, mb, total }) {
    const n = clean(name, 16), stat = (x, big, small) => `<text x="${x}" y="1000" font-family="Anton" font-size="58" fill="#fff">${esc(big)}</text><text x="${x}" y="1044" font-family="Anton" font-size="28" fill="#cdb98f">${small}</text>`;
    return render(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1230" viewBox="0 0 1080 1230"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc9a"/><stop offset="1" stop-color="#b98a37"/></linearGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0807" stop-opacity="0"/><stop offset=".45" stop-color="#0d0807" stop-opacity=".92"/><stop offset="1" stop-color="#0d0807"/></linearGradient></defs>
<rect width="1080" height="1230" fill="#0d0807"/><image xlink:href="${uri(fs.readFileSync(bossPic))}" x="0" y="-22" width="1080" height="1244"/><rect y="670" width="1080" height="560" fill="url(#d)"/><rect x="18" y="18" width="1044" height="1194" rx="26" fill="none" stroke="url(#g)" stroke-width="4"/>
<g transform="translate(0 110)"><circle cx="94" cy="790" r="14" fill="#3ddc84"/><circle cx="94" cy="790" r="26" fill="none" stroke="#3ddc84" stroke-width="4" opacity=".5"/><text x="140" y="806" font-family="Anton" font-size="44" fill="#3ddc84">Online</text>
<text x="66" y="908" font-family="${/\p{Script=Arabic}/u.test(n) ? 'Noto Sans Arabic, Anton' : 'Playfair Display, Noto Sans Arabic'}" font-weight="900" font-size="${fit(`At your service, ${n}`, 74, 940, 0.55)}" fill="url(#g)">At your service, ${esc(n)}</text>${stat(66, up, 'awake')}${stat(420, String(total), 'commands')}${stat(720, `${mb} MB`, 'memory')}</g></svg>`);
}
/** Likhai se sticker (saaf background). */
function textSticker(text) {
    const lines = twoLines(clean(text, 60), 12).slice(0, 2), size = Math.min(150, ...lines.map(l => fit(l, 150, 480, 0.5)));
    const y = 256 + size * 0.36 - (lines.length - 1) * size * 0.55, ar = /\p{Script=Arabic}/u.test(text);
    return render(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#d99b2b"/></linearGradient></defs><g font-family="${ar ? 'Noto Sans Arabic, Anton' : 'Anton, Noto Sans Arabic'}" font-size="${size}" text-anchor="middle" stroke-linejoin="round">${lines.map((l, i) => { const t = `x="256" y="${y + i * size * 1.1}"`; return `<text ${t} stroke="#120c0a" stroke-width="${size * 0.2}">${esc(l)}</text><text ${t} fill="url(#g)">${esc(l)}</text>`; }).join('')}</g></svg>`);
}
// Lamba naam do lines mein
function twoLines(text, max) {
    const out = ['']; for (const w of text.split(' ')) { if ((out[out.length - 1] + ' ' + w).trim().length > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); }
    if (out.length > 2) { out.length = 2; out[1] = `${out[1].slice(0, max - 1)}...`; }
    return out;
}
// Jis zaban mein likha hai us ka font pehle, warna harf aur khali jagah gadbad ho jati hai
const font = t => (/\p{Script=Arabic}/u.test(t) ? 'Noto Sans Arabic, Anton' : 'Anton, Noto Sans Arabic');
async function songCard({ title, artist, timestamp, thumbnail }) {
    // resvg Hindi harf jor nahi pata, is liye card par baqi likhai; poora naam caption mein hota hai
    const latin = t => String(t || '').replace(/[\p{Script=Devanagari}\p{M}]+/gu, ' ').trim();
    title = /[\p{L}]{2}/u.test(latin(title)) ? latin(title) : 'Now playing'; artist = latin(artist);
    const { data } = await client.get(thumbnail, { responseType: 'arraybuffer', timeout: 12000 }), buf = Buffer.from(data);
    if (buf[0] !== 0xff && buf[0] !== 0x89) throw new Error('pic nahi mili');
    const pic = uri(buf), lines = twoLines(clean(title.replace(/[|:/\[\]()]+/g, ' '), 90), 36), size = Math.min(62, ...lines.map(l => fit(l, 62, 900, 0.47)));
    return render(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1080" viewBox="0 0 1080 1080">
<defs><filter id="b" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="38"/></filter><clipPath id="p"><rect x="90" y="150" width="900" height="506" rx="24"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc9a"/><stop offset="1" stop-color="#b98a37"/></linearGradient></defs>
<image xlink:href="${pic}" x="-200" y="-60" width="1480" height="1200" preserveAspectRatio="xMidYMid slice" filter="url(#b)"/><rect width="1080" height="1080" fill="#0d0807" opacity=".72"/>
<text x="90" y="104" font-family="Playfair Display" font-weight="900" font-size="50" fill="url(#g)">Boss MD Mini</text>
<image xlink:href="${pic}" x="90" y="150" width="900" height="506" preserveAspectRatio="xMidYMid slice" clip-path="url(#p)"/><rect x="90" y="150" width="900" height="506" rx="24" fill="none" stroke="#c9973f" stroke-width="4"/>
<g font-family="Anton, Noto Sans Arabic"><text font-size="${size}" fill="#fff" font-family="${font(lines.join(' '))}">${lines.map((l, i) => `<tspan x="90" y="${746 + i * (size + 14)}">${esc(l)}</tspan>`).join('')}</text>
<text x="90" y="${764 + lines.length * (size + 8)}" font-size="34" fill="#e9c877" font-family="${font(artist || '')}">${esc(clean(artist || 'Unknown artist', 40))}</text>
<rect x="90" y="944" width="900" height="8" rx="4" fill="#fff" opacity=".28"/><rect x="90" y="944" width="250" height="8" rx="4" fill="url(#g)"/><circle cx="340" cy="948" r="13" fill="#f6dc9a"/>
<text x="90" y="1006" font-size="30" fill="#fff">0:00</text><text x="990" y="1006" font-size="30" fill="#fff" text-anchor="end">${esc(timestamp || '')}</text><path d="M524 978v40M556 978v40" stroke="#fff" stroke-width="12" stroke-linecap="round"/></g></svg>`);
}
module.exports = { aliveCard, groupCard, textSticker, songCard, face, bossCard, wantedPoster, groupPoster, clean };
