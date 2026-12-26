// Gaane, videos aur AI. Har kaam ke liye kai servers hain: aik band ho to agla khud try hota hai.
const { mishu } = require('../mishu');
const config = require('../config');
const { qapi, client, firstOf, pickUrl, mediaFrom, ytVideo, isUrl } = require('../lib/qapi');
const { bossBox } = require('../lib/style');
const { songPic } = require('../lib/brand');
const { brandAudio } = require('../lib/brandGuard');
const { songCard } = require('../lib/card');
const music = require('../lib/music');
const P = config.PREFIX || '.';

const old = (url, params, kind, find) => async () => { const { data } = await client.get(url, { params, timeout: 25000 }); return find ? find(data) : pickUrl(data && (data.result || data.data || data.BK9 || data), kind); };
const DC = 'https://apis.davidcyriltech.my.id';
const videoOf = url => firstOf(() => ytVideo(url), old(`${DC}/download/ytmp4`, { url }, 'video'), old('https://eliteprotech-apis.zone.id/ytdown', { url, format: 'mp4' }, 'video'), old('https://api.giftedtech.co.ke/api/download/ytmp4', { apikey: 'gifted', url }, 'video'));

const fileName = s => String(s || 'boss-md-mini').replace(/[<>:"/\\|?*\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

function add(pattern, alias, react, category, desc, example, run) {
    mishu({ pattern, alias, react, category, desc, filename: __filename }, async (conn, mek, m, ctx) => {
        const q = (ctx.q || '').trim() || (typeof m.quoted?.message?.conversation === 'string' ? m.quoted.message.conversation.trim() : '');
        const mark = text => conn.sendMessage(ctx.from, { react: { text, key: mek.key } }).catch(() => {});
        if (!q) return ctx.reply(`${react} *Usage:*\n${P}${pattern} ${example}`);
        try {
            await mark('⏳');
            await run({ q, send: c => conn.sendMessage(ctx.from, c, { quoted: mek }) });
            await mark('✅');
        } catch (e) {
            console.error(`[${pattern}]`, e.message);
            await mark('❌');
            await ctx.reply(e.friendly || `❌ *${P}${pattern}* failed. All servers are busy, please try again in a moment.`);
        }
    });
}
const need = (q, re, name) => { if (!isUrl(q) || !re.test(q)) throw Object.assign(new Error('link'), { friendly: `🔗 Please send a valid ${name} link.` }); };
const about = v => bossBox((v.title || 'Your song').slice(0, 70), [['🎤', 'Artist', v.artist || 'Unknown'], ['⏱️', 'Duration', v.timestamp || 'Unknown'], ...(v.views ? [['👁️', 'Views', v.views.toLocaleString('en-US')]] : []), ['🔗', 'Link', v.url]]);
// Card: isi gaane ki pic, naam aur gaane wala. Card na ban sake to seedhi YouTube wali pic, warna BOSS wali.
async function showSong(send, v) {
    const caption = about(v), tries = [async () => ({ image: await songCard(v), caption }), async () => ({ image: { url: v.thumbnail }, caption }), async () => ({ image: { url: songPic }, caption })];
    for (const t of tries) try { return await send(await t()); } catch (e) { console.error('[song card]', e.message); }
}
async function getSong(q, send) {
    const v = await music.find(q), wait = music.download(v);
    wait.catch(() => {});
    if (v.title) await showSong(send, v); // naam aur pic foran, gaana peeche ata hai
    const got = await wait;
    if (!v.title) { v.title = 'YouTube audio'; v.timestamp = music.clock(got.seconds); await showSong(send, v); }
    return { v, data: got.data, name: `${fileName(v.title)}.mp3` };
}

// ---------- Gaana ----------
add('song', ['audio', 'play', 'mp3', 'gana', 'gaana', 'ytmp3', 'music'], '🎵', 'download', 'Download a song by name or link', 'Atif Aslam Tera Hone Laga Hoon', async ({ q, send }) => {
    const s = await getSong(q, send);
    await send({ audio: s.data, mimetype: 'audio/mpeg', fileName: s.name });
});
add('songdoc', ['audiodoc', 'mp3doc'], '🎼', 'download', 'Song as a file', 'Atif Aslam', async ({ q, send }) => {
    const s = await getSong(q, send), { audio } = await brandAudio({ audio: s.data, fileName: s.name });
    await send({ document: audio, mimetype: 'audio/mpeg', fileName: s.name });
});
add('video', ['ytv', 'ytmp4', 'vid'], '🎬', 'download', 'Download a video by name or link', 'funny cat', async ({ q, send }) => {
    const v = await music.find(q);
    await send({ video: { url: await videoOf(v.url) }, mimetype: 'video/mp4', caption: about(v) });
});
add('videodoc', ['vdoc'], '🎞️', 'download', 'Video as a file', 'funny cat', async ({ q, send }) => {
    const v = await music.find(q);
    await send({ document: { url: await videoOf(v.url) }, mimetype: 'video/mp4', fileName: `${fileName(v.title)}.mp4` });
});
add('spotify', ['spdl', 'spoti'], '🎧', 'download', 'Download from Spotify', 'Pasoori', async ({ q, send }) => {
    // Spotify link se gaane ka naam nikalta hai, phir wahi jaancha hua rasta
    if (/open\.spotify\.com/i.test(q)) {
        const { data } = await client.get('https://open.spotify.com/oembed', { params: { url: q }, timeout: 15000 });
        if (!data?.title) throw new Error('Spotify ne naam nahi diya');
        q = [data.title, data.author_name].filter(Boolean).join(' ');
    }
    const s = await getSong(q, send);
    await send({ audio: s.data, mimetype: 'audio/mpeg', fileName: s.name });
});

// ---------- Social ----------
const cap = title => `${title}\n\n> 👑 *${config.BOT_NAME}*`;
add('tiktok', ['tt', 'ttdl', 'tiktokdl'], '🎵', 'download', 'TikTok video without watermark', 'https://vt.tiktok.com/...', async ({ q, send }) => {
    need(q, /tiktok\.com/i, 'TikTok');
    const url = await firstOf(
        async () => { const { data } = await client.post('https://www.tikwm.com/api/', new URLSearchParams({ url: q, hd: '1' }), { timeout: 20000 }); return data?.data?.play; },
        async () => { const r = await qapi('/downloader/tiktok', { url: q }); return pickUrl(r.videos || r.media || r, 'video'); },
        mediaFrom('/downloader/tiktokv2', { url: q }, 'video')
    );
    await send({ video: { url }, mimetype: 'video/mp4', caption: cap('🎵 *TikTok*') });
});
add('fb', ['facebook', 'fbdl'], '📘', 'download', 'Facebook video', 'https://facebook.com/...', async ({ q, send }) => {
    need(q, /facebook\.com|fb\.watch/i, 'Facebook');
    const url = await firstOf(...['/downloader/facebook', '/downloader/facebookv2', '/media/facebook', '/downloader/facebookv3'].map(p => mediaFrom(p, { url: q }, 'video')), old('https://bk9.fun/download/fb', { url: q }, 'video'));
    await send({ video: { url }, mimetype: 'video/mp4', caption: cap('📘 *Facebook*') });
});
add('igdl', ['ig', 'insta', 'instagram', 'reel'], '📸', 'download', 'Instagram reel or post', 'https://instagram.com/reel/...', async ({ q, send }) => {
    need(q, /instagram\.com/i, 'Instagram');
    const items = r => {
        const list = Array.isArray(r) ? r : [r.media, r.medias, r.data, r.urls, r.downloads, r.items, r.links].find(Array.isArray) || [r];
        return list.map(v => {
            const url = isUrl(v) ? v : v?.downloadUrl || v?.download_url || v?.url || v?.video || v?.image, kind = String(v?.kind || v?.type || '');
            return { url, image: /image|photo/i.test(kind) || (!/video/i.test(kind) && /\.(jpe?g|png|webp)(\?|$)/i.test(url || '')) };
        }).filter(v => isUrl(v.url) && !/instagram\.com\/(p|reel|tv|stories)\//i.test(v.url));
    };
    const got = await firstOf(
        ...['/downloader/instagram', '/downloader/igdlv2', '/downloader/igdlv3'].map(p => async () => items(await qapi(p, { url: q }))),
        old('https://api-aswin-sparky.koyeb.app/api/downloader/igdl', { url: q }, null, d => items(d?.data || [])),
        old('https://bk9.fun/download/instagram', { url: q }, null, d => items(d?.BK9 || []))
    );
    for (const v of got.slice(0, 6)) await send({ [v.image ? 'image' : 'video']: { url: v.url }, caption: cap('📸 *Instagram*') });
});
add('pindl', ['pin', 'pinterestdl'], '📌', 'download', 'Pinterest video or image', 'https://pin.it/...', async ({ q, send }) => {
    need(q, /pinterest|pin\.it/i, 'Pinterest');
    const r = await firstOf(() => qapi('/downloader/pinterest', { url: q }), () => qapi('/downloader/pinterestv2', { url: q }));
    const video = pickUrl(r, 'video');
    if (video && !/\.(jpe?g|png|webp)(\?|$)/i.test(video)) return send({ video: { url: video }, caption: cap('📌 *Pinterest*') });
    const image = pickUrl(r, 'image') || video;
    if (!image) throw new Error('khali');
    await send({ image: { url: image }, caption: cap('📌 *Pinterest*') });
});
add('mediafire', ['mfire', 'mf'], '📁', 'download', 'MediaFire file', 'https://mediafire.com/file/...', async ({ q, send }) => {
    need(q, /mediafire\.com/i, 'MediaFire');
    const r = await qapi('/downloader/mediafire', { url: q }), url = pickUrl(r, 'file');
    if (!url) throw new Error('khali');
    await send({ document: { url }, mimetype: /\//.test(r.fileType || r.mimetype) ? r.fileType || r.mimetype : 'application/octet-stream', fileName: fileName(r.fileName || r.filename || r.name || r.title) });
});

add('apk', ['app', 'apkdownload'], '📱', 'download', 'Android app', 'WhatsApp', async ({ q, send }) => {
    const { data } = await client.get(`https://ws75.aptoide.com/api/7/apps/search/query=${encodeURIComponent(q)}/limit=1`);
    const app = data?.datalist?.list?.[0], url = app?.file?.path_alt || app?.file?.path;
    if (!url) throw Object.assign(new Error('khali'), { friendly: '📱 No app found with this name.' });
    if (app.size > 150 * 1048576) throw Object.assign(new Error('bari'), { friendly: `📱 *${app.name}* is ${Math.round(app.size / 1048576)} MB, too large to send on WhatsApp.` });
    await send({ document: { url }, mimetype: 'application/vnd.android.package-archive', fileName: `${fileName(app.name)}.apk`, caption: `📱 *${app.name}*\n📦 ${(app.size / 1048576).toFixed(1)} MB` });
});

// ---------- AI ----------
const SYSTEM = `You are ${config.BOT_NAME}, the WhatsApp assistant of Abdul Rehman. Reply briefly and clearly, in the language the user writes in.`;
const words = r => typeof r === 'string' ? r.trim() : [r?.response, r?.answer, r?.text, r?.reply, r?.message, r?.content, r?.output].find(x => typeof x === 'string' && x.trim());
const spare = [
    q => async () => words(await qapi('/ai/gemini', { q })),
    q => async () => { const { data } = await client.get(`https://text.pollinations.ai/${encodeURIComponent(q)}`, { params: { system: SYSTEM }, timeout: 45000, responseType: 'text' }); return words(data); }
];
for (const [name, alias, title, first] of [
    ['ai', ['bot', 'gpt', 'gpt4'], '🤖 AI', q => qapi('/ai/gpt', { prompt: q, system: SYSTEM })],
    ['openai', ['chatgpt', 'gpt3'], '🧠 OpenAI', q => qapi('/ai/openai', { prompt: q })],
    ['deepseek', ['deep', 'seekai'], '🐋 DeepSeek', q => qapi('/ai/deepseek', { q })],
    ['gemini', [], '✨ Gemini', q => qapi('/ai/gemini', { q })]
]) add(name, alias, title.split(' ')[0], 'ai', `Ask ${title.slice(3)}`, 'What is the largest city in Pakistan?', async ({ q, send }) => {
    const text = await firstOf(async () => words(await first(q)), ...spare.map(s => s(q)));
    await send({ text: `${title}\n\n${text}` });
});

// ---------- Lyrics ----------
add('lyrics', ['lyric', 'songtext'], '🎤', 'music', 'Song lyrics', 'Pasoori', async ({ q, send }) => {
    const r = await firstOf(async () => { const x = await qapi('/lyrics/get', { q }); return x?.lyrics && x; }, async () => { const x = [].concat(await qapi('/search/lyrics2', { q }))[0]; return x?.lyrics && x; });
    await send({ image: { url: songPic }, caption: `🎤 *${r.title || q}*${r.artist ? `\n👤 ${r.artist}` : ''}` }).catch(() => {});
    await send({ text: `${r.lyrics}\n\n> 👑 *${config.BOT_NAME}*` });
});
