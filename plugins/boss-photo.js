// Photo ke design: yeh sab bot khud banata hai, photo kisi server par nahi jati.
const { execFile } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;
const { add, photo, oops, P } = require('../lib/bossKit');
const { quoteCard, certificate, birthdayCard, face } = require('../lib/card');

async function effect(buf, vf) {
    const base = path.join(os.tmpdir(), `ph-${Date.now()}-${Math.random().toString(36).slice(2)}`), out = `${base}.png`;
    await fs.promises.writeFile(base, buf);
    try {
        await new Promise((ok, no) => execFile(ffmpeg, ['-y', '-v', 'error', '-i', base, '-frames:v', '1', '-vf', `scale='min(1280,iw)':-2,${vf}`, out], { timeout: 45000 }, (e, _, err) => (e ? no(new Error(String(err || e.message).slice(0, 150))) : ok())));
        return await fs.promises.readFile(out);
    } finally { fs.unlink(base, () => {}); fs.unlink(out, () => {}); }
}
const EFFECTS = [
    ['sepia', ['oldphoto'], 'Old brown photo look', '🟤', 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131'],
    ['mirror', ['mirrorimg'], 'Mirror a photo', '🪞', 'hflip'],
    ['flipimg', ['upsidedown'], 'Turn a photo upside down', '🙃', 'vflip'],
    ['pixel', ['pixelate'], 'Pixel game look', '👾', 'scale=iw/14:-1:flags=area,scale=iw*14:-1:flags=neighbor'],
    ['sketch', ['pencil'], 'Pencil drawing look', '✏️', 'format=gray,gblur=sigma=1.2,sobel,negate,eq=contrast=1.6'],
    ['neon', ['glow'], 'Neon edges', '🌈', 'edgedetect=mode=colormix:high=0.12:low=0.05,eq=saturation=2.6:brightness=0.06'],
    ['filmlook', ['retro'], 'Vintage film look', '📷', 'curves=preset=vintage,vignette=PI/4,noise=alls=9:allf=t'],
    ['bright', ['brighten'], 'Brighter and sharper photo', '☀️', 'eq=brightness=0.07:contrast=1.08:saturation=1.2,unsharp=5:5:0.8'],
    ['goldframe', ['frame'], 'Gold frame around a photo', '🖼️', 'pad=iw+90:ih+90:45:45:color=0xc9973f,drawbox=x=0:y=0:w=iw:h=ih:color=0x5e3f12:t=8,drawbox=x=36:y=36:w=iw-72:h=ih-72:color=0x5e3f12:t=6']
];
for (const [name, alias, desc, icon, vf] of EFFECTS) add(name, alias, 'media', `${desc} (reply to a photo)`, icon, '', async ctx => { const b = await photo(ctx); await ctx.mark('⏳'); await ctx.send({ image: await effect(b, vf), caption: `${icon} *${name}* ready` }); });

add('quotecard', ['qcard'], 'media', 'Your words on a gold card', '💬', 'Silent work, loud results', async ({ q, send, pushname }) => { const [t, by] = q.split('|').map(s => s.trim()); if (t.length > 220) throw oops('💬 Too long. Keep it under 220 letters.'); await send({ image: quoteCard({ text: t, by: by || pushname }), caption: '💬 *Quote card*' }); });
add('certificate', ['cert'], 'fun', 'Funny certificate for a friend', '📜', 'Ali | sleeping in every class', async ({ q, send }) => { const [name, why] = q.split('|').map(s => s.trim()); if (!why) throw oops(`📜 Example: ${P}certificate Ali | sleeping in every class`); await send({ image: certificate({ name, why }), caption: '📜 *Certificate*, just for fun' }); });
add('birthdaycard', ['bdcard', 'bdaycard'], 'media', 'Birthday card with a photo', '🎂', 'Ali', async ({ q, conn, target, sender, send, ...ctx }) => { let pic; try { pic = await photo(ctx); if (pic.subarray(0, 4).toString() === 'RIFF') pic = await effect(pic, 'null'); } catch (_) { pic = await face(conn, target || sender); } await send({ image: birthdayCard({ name: q.replace(/@\d+/g, '').trim() || 'Boss', photo: pic }), caption: `🎂 *Happy birthday!*` }); });
