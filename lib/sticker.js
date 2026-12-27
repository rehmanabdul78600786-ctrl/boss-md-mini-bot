// Photo, video ya gif se WhatsApp sticker, pack ke naam ke sath.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFile } = require('child_process');
const { Image } = require('node-webpmux');
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;

/** Sticker ke andar pack aur banane wale ka naam likhta hai. */
async function sign(webp, pack = 'BOSS MD MINI', author = 'Abdul Rehman') {
    const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'boss-md-mini', 'sticker-pack-name': pack, 'sticker-pack-publisher': author, emojis: ['👑'] }), 'utf8');
    const exif = Buffer.concat([Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x41, 0x57, 7, 0, 0, 0, 0, 0, 0x16, 0, 0, 0]), json]);
    exif.writeUIntLE(json.length, 14, 4);
    const img = new Image(); await img.load(webp); img.exif = exif;
    return img.save(null);
}
async function make(buf, moving, pack, author) {
    const base = path.join(os.tmpdir(), `st-${Date.now()}-${Math.random().toString(36).slice(2)}`), out = `${base}.webp`;
    await fs.promises.writeFile(base, buf);
    try {
        // WhatsApp 1 MB se bara chalta sticker nahi leta, is liye zaroorat ho to halka karte jao
        for (const [q, fps, size] of moving ? [[45, 12, 512], [25, 9, 400], [12, 7, 320]] : [[80, 1, 512]]) {
            const vf = `${moving ? `fps=${fps},` : ''}scale=${size}:${size}:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`;
            await new Promise((ok, no) => execFile(ffmpeg, ['-y', '-v', 'error', ...(moving ? ['-t', '6'] : []), '-i', base, ...(moving ? [] : ['-frames:v', '1']), '-vf', vf, '-an', '-c:v', 'libwebp', '-loop', '0', '-q:v', String(q), '-f', 'webp', out], { timeout: 90000 }, (e, _, err) => (e ? no(new Error(String(err || e.message).split('\n')[0].slice(0, 120))) : ok())));
            const webp = await fs.promises.readFile(out);
            if (!moving || webp.length < 950000) return await sign(webp, pack, author);
        }
        throw new Error('Video is too heavy. Send a shorter one.');
    } finally { fs.unlink(base, () => {}); fs.unlink(out, () => {}); }
}
module.exports = { make, sign };
