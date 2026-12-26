// Gaana dhoondna aur jaanchna: sahi gaana, asli naam, asli pic, aur aisi file jo waqai chale.
const { spawn } = require('child_process');
const yts = require('yt-search');
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;
const { client, qapi, isUrl, mediaFrom, pickUrl } = require('./qapi');

const DC = 'https://apis.davidcyriltech.my.id';
const plain = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const words = s => plain(s).match(/[\p{L}\p{N}]+/gu) || [];
const idOf = s => /(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/.exec(String(s))?.[1] || null;
const secs = v => { if (v.seconds) return Number(v.seconds); const t = String(v.timestamp || v.duration?.timestamp || v.duration || '').split(':').map(Number); return t.length > 1 && t.every(n => !isNaN(n)) ? t.reduce((a, b) => a * 60 + b, 0) : Number(v.duration) || 0; };
const clock = s => (s ? `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}` : null);
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// Har server ka jawab alag shakal ka hota hai (author kahin likhai, kahin object)
function tidy(v) {
    const id = v.videoId || (/^[\w-]{11}$/.test(v.id) ? v.id : null) || idOf(v.url || v.link);
    if (!id || !v.title) return null;
    const who = [v.author, v.channel, v.uploader, v.artist].map(x => (typeof x === 'string' ? x : x?.name)).find(Boolean), seconds = secs(v);
    return { id, url: `https://www.youtube.com/watch?v=${id}`, title: String(v.title).trim(), artist: who || null, seconds, timestamp: clock(seconds), views: Number(String(v.views ?? '').replace(/\D/g, '')) || 0, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}
// Jo maanga nahi woh neeche: remix, slowed, cover, status...
const TWISTS = /\b(slowed|slow|reverb|lofi|lo-fi|remix|mashup|cover|karaoke|instrumental|8d|nightcore|sped|status|ringtone|reaction|jukebox|nonstop|non-stop|reply|female version|male version|tutorial|teaser|trailer|promo|shorts?|live|bass boosted|dj)\b/g;
function score(v, q, i) {
    const want = words(q), have = new Set(words(`${v.title} ${v.artist || ''}`)), title = plain(v.title), ask = plain(q);
    const hit = want.length ? want.filter(w => have.has(w)).length / want.length : 0;
    const twist = new Set((title.match(TWISTS) || []).filter(t => !ask.includes(t))).size;
    const s = v.seconds, len = !s ? 0 : s < 60 ? -30 : s > 900 ? -35 : s >= 90 && s <= 480 ? 12 : 0;
    return hit * 60 - Math.min(twist, 2) * 25 + len + Math.log10(v.views + 1) * 3 + (/official|vevo|topic|records|music|coke studio|t-series/i.test(`${v.title} ${v.artist}`) ? 5 : 0) - i * 2;
}
function rank(list, q) {
    const seen = new Map();
    list.forEach((v, i) => { const x = tidy(v); if (!x) return; const sc = score(x, q, i % 100), old = seen.get(x.id); if (!old || sc > old.sc) seen.set(x.id, { ...x, sc }); });
    return [...seen.values()].sort((a, b) => b.sc - a.sc);
}
const listIn = r => (Array.isArray(r) ? r : [r?.results, r?.videos, r?.items, r?.data].find(Array.isArray) || []);

/** Naam ya link se gaana. Naam aur pic hamesha asli. */
async function find(q) {
    const id = isUrl(q) || /youtu/i.test(q) ? idOf(q) : null;
    if (id) {
        const base = { id, url: `https://www.youtube.com/watch?v=${id}`, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, seconds: 0 };
        const [a, b] = await Promise.allSettled([soon(yts({ videoId: id }), 9000), client.get('https://www.youtube.com/oembed', { params: { url: base.url, format: 'json' }, timeout: 9000 })]);
        const full = a.value && tidy({ ...a.value, videoId: id });
        return full || { ...base, title: b.value?.data?.title || null, artist: b.value?.data?.author_name || null };
    }
    // Dono jagah aik sath: YouTube server wale IP ko aksar rok deta hai
    const got = await Promise.allSettled([soon(yts(q), 12000).then(r => r.videos), soon(qapi('/search/youtube', { q, limit: 10 }), 20000).then(listIn)]);
    const best = rank(got.flatMap(g => (g.value || []).slice(0, 15).concat(Array(Math.max(0, 100 - (g.value || []).slice(0, 15).length)).fill({}))), q)[0];
    if (!best) throw Object.assign(new Error('nahi mila'), { friendly: '🔎 No song found with this name. Try adding the singer name.' });
    return best;
}

const MB = 1048576;
const kindOf = b => {
    const h = b.subarray(0, 12).toString('latin1');
    if (h.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'mp3';
    if (h.slice(4, 8) === 'ftyp') return 'm4a';
    if (h.startsWith('OggS')) return 'ogg';
    if (b.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
    if (h.startsWith('RIFF')) return 'wav';
    return null; // HTML ya error wala page
};
const run = (args, input) => new Promise((ok, no) => {
    const p = spawn(ffmpeg, ['-hide_banner', ...args]), out = []; let log = '';
    const t = setTimeout(() => p.kill('SIGKILL'), 90000);
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { log = (log + d).slice(-20000); });
    p.stdin.on('error', () => {}); p.on('error', no); p.on('close', code => { clearTimeout(t); ok({ code, log, out: Buffer.concat(out) }); });
    p.stdin.end(input);
});
/** Poori file khol kar dekhta hai: chalti hai ya nahi, aur kitni lambi hai. */
async function toMp3(buf) {
    const kind = kindOf(buf);
    if (!kind) throw new Error('gaana nahi, koi aur cheez');
    let data = buf;
    if (kind !== 'mp3') {
        // m4a pipe se nahi parhi jati, is liye file
        const f = require('path').join(require('os').tmpdir(), `boss-${Date.now()}-${Math.random().toString(36).slice(2)}`);
        await require('fs').promises.writeFile(f, buf);
        try { data = (await run(['-i', f, '-vn', '-b:a', '128k', '-f', 'mp3', 'pipe:1'])).out; } finally { require('fs').unlink(f, () => {}); }
        if (data.length < 20000) throw new Error('convert nahi hua');
    }
    const { log } = await run(['-f', 'mp3', '-i', 'pipe:0', '-vn', '-c', 'copy', '-f', 'null', '-'], data);
    const t = [...log.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop();
    if (!t) throw new Error('file kharab');
    return { data, seconds: t[1] * 3600 + t[2] * 60 + Number(t[3]) };
}
/** Servers bari bari. Woh pehli file jo chale aur jis ki lambai isi gaane ki ho. */
async function download(song) {
    const { url } = song, errors = [];
    const sources = [
        mediaFrom('/downloader/ytmp3', { url }, 'audio'),
        mediaFrom('/media/ytmp3', { url }, 'audio'),
        mediaFrom('/downloader/ytmp3v1', { url }, 'audio'),
        async () => (await client.get('https://yt-dl.officialhectormanuel.workers.dev/', { params: { url }, timeout: 20000 })).data?.audio,
        async () => { const { data } = await client.get(`${DC}/download/ytmp3`, { params: { url }, timeout: 25000 }); return pickUrl(data?.result || data, 'audio'); }
    ];
    for (const [i, source] of sources.entries()) try {
        const link = await source();
        if (!isUrl(link)) throw new Error('link nahi');
        const res = await client.get(link, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: 60 * MB, headers: { 'user-agent': 'Mozilla/5.0' } });
        const got = await toMp3(Buffer.from(res.data));
        if (got.seconds < 20) throw new Error(`sirf ${Math.round(got.seconds)}s`);
        if (song.seconds && Math.abs(got.seconds - song.seconds) > Math.max(15, song.seconds * 0.1)) throw new Error(`doosra gaana (${Math.round(got.seconds)}s, chahiye ${song.seconds}s)`);
        return { data: got.data, seconds: Math.round(got.seconds) };
    } catch (e) { errors.push(`${i + 1}: ${e.response?.status || e.message}`); }
    throw new Error(`Gaana kisi server se nahi mila: ${errors.join(' | ')}`);
}
module.exports = { find, download, rank, toMp3, clock };
