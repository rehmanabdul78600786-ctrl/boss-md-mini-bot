// Main bot ki achi cheezein mini mein: reactions, photo mazaq, likhai ke auzaar.
const { execFile } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;
const { add, photo, oops, tag, P } = require('../lib/bossKit');
const { client, firstOf, isUrl, mediaFrom } = require('../lib/qapi');

async function ff(buf, ext, args) {
    const base = path.join(os.tmpdir(), `ex-${Date.now()}-${Math.random().toString(36).slice(2)}`), out = `${base}.${ext}`;
    await fs.promises.writeFile(base, buf);
    try { await new Promise((ok, no) => execFile(ffmpeg, ['-y', '-v', 'error', '-i', base, ...args, out], { timeout: 60000 }, (e, _, err) => (e ? no(new Error(String(err || e.message).slice(0, 150))) : ok()))); return await fs.promises.readFile(out); }
    finally { fs.unlink(base, () => {}); fs.unlink(out, () => {}); }
}

// ---------- Reactions (.hug @dost). Do servers, warna sirf likhai ----------
const best = type => async () => (await client.get(`https://nekos.best/api/v2/${type}`, { timeout: 12000 })).data?.results?.[0]?.url;
for (const [name, alias, icon, act, kind = name] of [
    ['hug', [], '🤗', 'hugs'], ['pat', ['headpat'], '🖐️', 'pats'], ['cuddle', [], '🧸', 'cuddles'], ['slap', ['thappar'], '👋', 'slaps'], ['cry', ['rona'], '😢', 'cries with'], ['wave', [], '🙋', 'waves at'], ['smile', [], '😄', 'smiles at'], ['wink', [], '😉', 'winks at'], ['poke', [], '👉', 'pokes'], ['dance', ['nacho'], '💃', 'dances with'], ['highfive', [], '✋', 'high fives'], ['handshake', [], '🤝', 'shakes hands with'], ['punch', ['ghoonsa'], '👊', 'punches'], ['yeet', [], '🚀', 'throws away'], ['blush', [], '😊', 'blushes at'], ['smug', [], '😏', 'looks proudly at'], ['bonk', [], '🔨', 'bonks'], ['laughat', ['hansi'], '😂', 'laughs with', 'laugh'], ['sleepy', ['neend'], '😴', 'falls asleep on', 'sleep'], ['facepalm', [], '🤦', 'facepalms at'], ['thumbsup', [], '👍', 'approves of'], ['bored', [], '🥱', 'is bored of'], ['runaway', ['bhago'], '🏃', 'runs from', 'run']
]) add(name, alias, 'fun', `React: ${act} a friend`, icon, '', async ({ send, sender, target, box }) => {
    const text = `${icon} ${tag(sender)} ${act} ${target ? tag(target) : 'everyone'}!`, mentions = [sender, target].filter(Boolean);
    try {
        const url = await firstOf(best(kind), mediaFrom(`/fun/waifu/${kind}`, {}, 'image')); if (!isUrl(url)) throw new Error('khali');
        const { data } = await client.get(url, { responseType: 'arraybuffer', timeout: 20000, maxContentLength: 15e6 });
        const video = await ff(Buffer.from(data), 'mp4', ['-movflags', '+faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-an']);
        await send({ video, gifPlayback: true, caption: text, mentions });
    } catch (e) { console.log(`[${name}]`, e.message); await box(`${icon} ${name.toUpperCase()}`, [text], mentions); }
});

// ---------- Photo mazaq: bot khud banata hai ----------
const bars = Array.from({ length: 9 }, (_, i) => `drawbox=x=iw*${(i + 0.5) / 9}-9:y=0:w=18:h=ih:color=0x2b2b2b:t=fill`).join(',');
for (const [name, alias, desc, icon, vf] of [
    ['blur', ['blurimg'], 'Blur a photo', '🌫️', 'gblur=sigma=14'], ['grey', ['gray', 'blackwhite'], 'Black and white photo', '⚫', 'hue=s=0,eq=contrast=1.1'], ['invert', ['negative'], 'Negative of a photo', '🔄', 'negate'],
    ['jail', ['jailimg'], 'Put a photo behind bars', '🚔', `hue=s=0.3,${bars}`], ['nokia', ['oldphone'], 'Old phone screen look', '📟', 'scale=120:-2:flags=area,format=gray,eq=contrast=1.5,lutyuv=y=if(gt(val\\,128)\\,200\\,60),scale=720:-2:flags=neighbor,format=rgb24,colorchannelmixer=.62:0:0:0:0:.78:0:0:0:0:.35']
]) add(name, alias, 'media', `${desc} (reply to a photo)`, icon, '', async ctx => { const b = await photo(ctx); await ctx.mark('⏳'); await ctx.send({ image: await ff(b, 'png', ['-frames:v', '1', '-vf', `scale='min(1280,iw)':-2,${vf}`]), caption: `${icon} *${name}* ready` }); });

// ---------- Likhai ke auzaar ----------
const small = q => { if (q.length > 2000) throw oops('Too long. Keep it under 2000 letters.'); return q; };
const bad = icon => oops(`${icon} I could not read that code.`);
add('binary', ['tobinary'], 'tools', 'Text to binary', '0️⃣', 'boss', ({ q, box }) => box('0️⃣ BINARY', [[...Buffer.from(small(q).slice(0, 300))].map(b => b.toString(2).padStart(8, '0')).join(' ')]));
add('dbinary', ['unbinary'], 'tools', 'Binary to text', '1️⃣', '01100010 01101111', ({ q, box }) => { const a = q.match(/[01]{8}/g); if (!a) throw bad('1️⃣'); return box('1️⃣ TEXT', [Buffer.from(a.map(x => parseInt(x, 2))).toString('utf8')]); });
add('base64', ['tobase64'], 'tools', 'Text to Base64', '🔒', 'boss', ({ q, box }) => box('🔒 BASE64', [Buffer.from(small(q)).toString('base64')]));
add('unbase64', ['debase64'], 'tools', 'Base64 to text', '🔓', 'Ym9zcw==', ({ q, box }) => { const t = Buffer.from(q, 'base64').toString('utf8'); if (!t || /\ufffd/.test(t)) throw bad('🔓'); return box('🔓 TEXT', [t]); });
add('urlencode', [], 'tools', 'Make text safe for a link', '🔗', 'boss md', ({ q, box }) => box('🔗 URL ENCODE', [encodeURIComponent(small(q))]));
add('urldecode', [], 'tools', 'Read an encoded link', '🔗', 'boss%20md', ({ q, box }) => { let t; try { t = decodeURIComponent(q); } catch (_) { throw bad('🔗'); } return box('🔗 URL DECODE', [t]); });
add('readmore', ['rmore'], 'tools', 'Hide text behind Read more', '📃', 'first part | hidden part', ({ q, send }) => { const [a, ...b] = q.split('|'); if (!b.length) throw oops(`📃 Example: ${P}readmore first part | hidden part`); return send({ text: `${a.trim()}\n${'\u200e'.repeat(4001)}\n${b.join('|').trim()}` }); });
add('pickone', ['luckyone'], 'fun', 'Pick a random member of the group', '🎯', '', async ({ isGroup, participants, box, q }) => { const l = (participants || []).map(p => p.id).filter(Boolean); if (!isGroup || !l.length) throw oops('🎯 Use this in a group.'); const j = l[Math.floor(Math.random() * l.length)]; await box('🎯 THE CHOSEN ONE', [tag(j), q.replace(/@\d+/g, '').trim() || 'The Boss has spoken.'], [j]); });
add('tinyurl', ['tiny', 'shorturl2'], 'tools', 'Make a link short', '✂️', 'https://example.com/long', async ({ q, box }) => { if (!isUrl(q)) throw oops('✂️ Please send a full link with https://'); const { data } = await client.get('https://tinyurl.com/api-create.php', { params: { url: q }, timeout: 15000 }); if (!isUrl(data)) throw new Error('khali'); await box('✂️ SHORT LINK', [String(data).trim()]); });
add('npm', ['npmsearch'], 'tools', 'Find a Node.js package', '📦', 'axios', async ({ q, box }) => { let d; try { d = (await client.get(`https://registry.npmjs.org/${encodeURIComponent(q.toLowerCase())}/latest`, { timeout: 15000 })).data; } catch (e) { if (e.response?.status === 404) throw oops('📦 No package with that name.'); throw e; } await box('📦 NPM', [`*${d.name}* ${d.version}`, d.description || '', `License: ${d.license || 'Unknown'}`, `https://www.npmjs.com/package/${d.name}`]); });
const HOUR = () => Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false })) % 24;
add('greet', ['salam', 'goodmorning', 'goodnight', 'goodevening'], 'fun', 'A greeting for the time of day', '🌅', '', ({ box, sender, target }) => { const h = HOUR(), w = target || sender, [t, l] = h < 5 ? ['🌙 GOOD NIGHT', 'Sleep well. Tomorrow is yours.'] : h < 12 ? ['🌅 GOOD MORNING', 'New day, same Boss energy.'] : h < 17 ? ['☀️ GOOD AFTERNOON', 'Half the day done. Finish strong.'] : ['🌆 GOOD EVENING', 'Time for chai, Boss.']; return box(t, [`Assalam o Alaikum ${tag(w)}`, l], [w]); });
