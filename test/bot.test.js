// Asli index.js + main.js chalta hai; GitHub aur WhatsApp naqli hain.
const test = require('node:test');
const assert = require('node:assert');
const { newDb, readDb, startBot, seed, sleep } = require('./helpers');
const N = '923001234567';
let port = 18100;

test('login ke baghair har admin route 401, aur secrets kahin nahi', async t => {
    const bot = await startBot(newDb(), ++port); t.after(bot.stop);
    const gets = ['/users', '/active', '/status', `/status?number=${N}`, '/disconnect', '/disconnect?number=923076411099', '/force-reset', '/check-session', '/react?link=x', '/auto-react', '/auto-vote', '/auto-react-vote', '/channel-react', '/channel-react-all', '/channel-react-vote', '/USERS', '/users/', '/admin/api/session', '/admin/api/state', '/admin/api/kuch-bhi'];
    for (const p of gets) assert.equal((await bot.get(p)).status, 401, p);
    for (const p of ['/disconnect', '/force-reset', '/react', '/admin/api/logout', '/admin/api/users/x/disconnect']) assert.equal((await bot.get(p, { method: 'POST' })).status, 401, p);
    const bad = await bot.get('/admin/api/state', { headers: { cookie: '__Host-boss_admin=a.99999999999999.b' } });
    assert.equal(bad.status, 401);

    await bot.login();
    for (const f of [/HttpOnly/i, /Secure/i, /SameSite=Strict/i, /Path=\//]) assert.match(bot.setCookie, f);
    assert.equal((await bot.api('/users')).status, 200);
    // CSRF
    assert.equal((await bot.api('/disconnect', { method: 'POST', headers: { 'x-csrf-token': 'x' } })).status, 403);
    assert.equal((await bot.api('/disconnect', { method: 'POST', headers: { origin: 'https://evil.example' } })).status, 403);
    // CORS
    for (const p of ['/ping', '/admin/api/state', '/users']) assert.notEqual((await bot.get(p, { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), 'https://evil.example');
    assert.equal((await bot.get('/ping', { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), null);
    assert.equal((await bot.get('/ping', { headers: { origin: 'https://boss-md-pairing.onrender.com' } })).headers.get('access-control-allow-origin'), 'https://boss-md-pairing.onrender.com');
    // logout ke baad wahi cookie na chale
    const old = bot.cookie; assert.equal((await bot.api('/admin/api/logout', { method: 'POST' })).status, 200);
    assert.equal((await bot.get('/users', { headers: { cookie: old } })).status, 401);
});

test('5 ghalat password par 15 minute lock, sahi password bhi nahi chalta', async t => {
    const bot = await startBot(newDb(), ++port); t.after(bot.stop);
    const go = (password, ip) => bot.get('/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: JSON.stringify({ password }) });
    const codes = []; for (let i = 0; i < 5; i++) codes.push((await go('ghalat', '39.1.1.1')).status);
    assert.deepEqual(codes, [401, 401, 401, 401, 429]);
    const r = await go('sirf-test-password', '39.1.1.1'); assert.equal(r.status, 429); assert.ok(+r.headers.get('retry-after') > 800);
    // aage naqli IP lagane se lock nahi khulta, kyun ke sab se aakhri na-manzoor IP gina jata hai
    assert.equal((await go('sirf-test-password', '8.8.8.8, 39.1.1.1, 172.68.1.1, 10.1.1.1')).status, 429);
    assert.equal((await go('sirf-test-password', '39.2.2.2')).status, 200);
});

test('env na hon to dashboard band, pairing chalu', async t => {
    const bot = await startBot(newDb(), ++port, { ADMIN_PASSWORD: '', SESSION_SECRET: '' }); t.after(bot.stop);
    assert.equal((await bot.get('/admin')).status, 503); assert.equal((await bot.get('/users')).status, 401);
    assert.equal((await bot.get('/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":""}' })).status, 401);
    assert.equal((await bot.get('/')).status, 200);
    assert.equal((await (await bot.get(`/code?number=${N}`)).json()).code, 'ABCD1234');
});

test('poora safar: code, join, command, toot kar wapas, restart, logout', async t => {
    const db = newDb(); let bot = await startBot(db, ++port); t.after(() => bot.stop());
    await bot.login();
    assert.deepEqual(await (await bot.get(`/code?number=%2B92 300-1234567&ref=ali`)).json(), { code: 'ABCD1234', status: 'new_pairing' });
    assert.equal((await bot.state()).users.length, 0);
    const ps = await (await bot.get(`/pair-status?number=${N}`)).text();
    assert.ok(!/ABCD1234|pairCode/.test(ps));
    assert.ok(!bot.log.includes('ABCD1234'), 'pairing code log mein nahi');
    await bot.tell({ cmd: 'paired', number: N, name: 'Ali Raza' });
    let s = await bot.until(x => x.users[0]?.status === 'online', 'join');
    assert.deepEqual([s.users[0].name, s.users[0].ref, s.users[0].pairCount], ['Ali Raza', 'ali', 1]);
    assert.deepEqual(s.events.map(e => e.type), ['joined']);
    const join = s.users[0].firstJoin;

    await bot.tell({ cmd: 'spy', number: N }); bot.sent.length = 0;
    await bot.tell({ cmd: 'message', number: N, text: '.ping' });
    for (let i = 0; i < 60 && !bot.sent.length; i++) await sleep(100);
    assert.ok(bot.sent.length, 'bot ne .ping ka jawab diya');

    await bot.tell({ cmd: 'close', number: N, code: 428 });
    s = await bot.until(x => x.events.length === 3, 'reconnect');
    assert.deepEqual(s.events.map(e => e.type), ['joined', 'disconnected', 'reconnected']);

    await bot.stop();
    assert.equal(readDb(db, 'stats/users.json')[N].firstJoin, join, 'band hote waqt save hua');
    bot = await startBot(db, ++port); await bot.login();
    s = await bot.until(x => x.users[0]?.status === 'online', 'restart ke baad');
    assert.equal(s.users[0].firstJoin, join); assert.equal(s.events.length, 3, 'server restart history nahi bharta');

    await bot.tell({ cmd: 'close', number: N, code: 401 });
    s = await bot.until(x => x.users[0].status === 'logged_out', 'logout');
    assert.equal(s.events.at(-1).type, 'logged_out');
    for (let i = 0; i < 40 && readDb(db, `users/${N}/creds.json`); i++) await sleep(50);
    assert.equal(readDb(db, `users/${N}/creds.json`), null);
    // dobara pair: pehli tareekh wahi, ginti 2
    await bot.get(`/code?number=${N}&ref=sara`); await bot.tell({ cmd: 'paired', number: N, name: 'Ali Raza' });
    s = await bot.until(x => x.users[0].status === 'online', 'dobara pair');
    assert.deepEqual([s.users[0].firstJoin, s.users[0].pairCount, s.users[0].ref], [join, 2, 'ali']);
});

test('force-code chalta hai aur us se join bhi ginta hai', async t => {
    const bot = await startBot(newDb(), ++port); t.after(bot.stop); await bot.login();
    const r = await (await bot.get(`/force-code?number=${N}&ref=x`)).json(); assert.equal(r.data.code, 'ABCD1234');
    await bot.tell({ cmd: 'paired', number: N, name: 'F' });
    const s = await bot.until(x => x.users[0]?.status === 'online', 'force join'); assert.equal(s.users[0].ref, 'x');
});

test('admin disconnect: session gaya, khud wapas nahi jurta', async t => {
    const { files, nums } = seed(2), db = newDb(files), bot = await startBot(db, ++port); t.after(bot.stop); await bot.login();
    let s = await bot.until(x => x.users.filter(u => u.status === 'online').length === 2, 'dono online');
    assert.ok(s.users.every(u => u.firstJoin === null), 'purane users ki tareekh maloom nahi');
    const u = s.users.find(x => x.number === nums[0]);
    assert.equal((await bot.api(`/admin/api/users/${u.id}/disconnect`, { method: 'POST' })).status, 200);
    await sleep(500); s = await bot.state();
    const after = s.users.find(x => x.id === u.id);
    assert.deepEqual([after.status, after.lastReason], ['logged_out', 'admin']);
    assert.equal(readDb(db, `users/${nums[0]}/creds.json`), null); assert.deepEqual(readDb(db, 'sessions.json'), [nums[1]]);
    assert.equal(s.users.find(x => x.number === nums[1]).status, 'online');
    assert.equal((await bot.api('/admin/api/users/ghalat/disconnect', { method: 'POST' })).status, 404);
});

test('sirf code mangne wala purane users mein nahi ginta, restart par use code nahi jata', async t => {
    const bot = await startBot(newDb({ 'sessions.json': JSON.stringify([N]), [`users/${N}/creds.json`]: JSON.stringify({ registered: false, me: { id: `${N}@s.whatsapp.net` } }) }), ++port);
    t.after(bot.stop); await bot.login(); await bot.until(x => x.server.ready); await sleep(3500);
    assert.equal((await bot.state()).users.length, 0); assert.ok(!bot.log.includes('Pairing code ready'));
});

test('rate limit aur ghalat number', async t => {
    const bot = await startBot(newDb(), ++port); t.after(bot.stop);
    for (const q of ['', '?number=123', '?number=../../x', '?number=1&number=2']) assert.equal((await bot.get(`/code${q}`)).status, 400, q);
    const codes = []; for (let i = 0; i < 6; i++) codes.push((await bot.get(`/code?number=${N}`)).status);
    assert.equal(codes[5], 429); assert.equal(codes[0], 200);
});

test('500 users', async t => {
    const { files } = seed(500), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    const s = await bot.until(x => x.users.filter(u => u.status === 'online').length === 500, '500 online', 120000);
    assert.equal(new Set(s.users.map(u => u.id)).size, 500);
    const again = (await bot.api(`/admin/api/state?v=${s.version}`)).body; assert.equal(again.users, undefined);
    const text = JSON.stringify(s); assert.ok(!/creds|pairCode|registered/.test(text));
    console.log(`500 users ka jawab: ${Math.round(text.length / 1024)} KB`);
});

test('number kisi bhi shakal mein likho, WhatsApp ko country code ke sath hi jata hai', async t => {
    const db = newDb(), bot = await startBot(db, ++port); t.after(bot.stop); await bot.login();
    for (const [i, typed] of ['03076411099', '3076411098', '00923076411097', '+92 307-6411096'].entries()) {
        const full = `92307641109${9 - i}`;
        assert.equal((await (await bot.get(`/code?number=${encodeURIComponent(typed)}`)).json()).code, 'ABCD1234', typed);
        await bot.tell({ cmd: 'paired', number: full, name: 'T' });
        await bot.until(x => x.users.some(u => u.number === full && u.status === 'online'), full);
    }
    for (const bad of ['01234', '0999', '92307641', '9230764110991234']) assert.equal((await bot.get(`/code?number=${bad}`)).status, 400, bad);
});

test('code ka waqt khatam ho to dobara naya code milta hai, aur na-jure number save nahi hote', async t => {
    const db = newDb(), bot = await startBot(db, ++port); t.after(bot.stop);
    await bot.get(`/code?number=${N}`); await bot.tell({ cmd: 'close', number: N, code: 408 }); await sleep(100);
    const st = (await (await bot.get(`/pair-status?number=${N}`)).json()).data; assert.deepEqual([st.isActive, st.pending], [false, false]);
    assert.equal((await (await bot.get(`/code?number=${N}`)).json()).code, 'ABCD1234');
    assert.equal((await (await bot.get(`/pair-status?number=${N}`)).json()).data.pending, true);
    // code dekh kar dobara dabaya: naya code, "already connected" nahi
    assert.equal((await (await bot.get(`/code?number=${N}`)).json()).code, 'ABCD1234');
    await sleep(300); assert.equal(readDb(db, 'sessions.json'), null);
});

test('GitHub sust ya band ho to bhi pairing mukammal hoti hai', async t => {
    const db = newDb(), bot = await startBot(db, ++port); t.after(bot.stop); await bot.login();
    await bot.get(`/code?number=${N}`); await bot.tell({ cmd: 'github', down: true });
    await bot.tell({ cmd: 'paired', number: N, name: 'S' });
    await bot.until(x => x.users.some(u => u.status === 'online'), 'GitHub ke baghair join');
    await bot.tell({ cmd: 'github', down: false });
    for (let i = 0; i < 150 && !readDb(db, `users/${N}/creds.json`); i++) await sleep(100);
    assert.equal(readDb(db, `users/${N}/creds.json`).registered, true, 'GitHub wapas aya to session save hua');
});

test('jura hua user connection timeout (408) par khud wapas jurta hai', async t => {
    const { files, nums } = seed(1), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'close', number: nums[0], code: 408 });
    const s = await bot.until(x => x.events.length === 3 && x.users[0].status === 'online', '408 ke baad'); assert.deepEqual(s.events.map(e => e.type), ['reconnected', 'disconnected', 'reconnected']);
});

test('aik command par aik jawab; dobara aya, purana ya sath aya message bhi theek chalta hai', async t => {
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const send = async (text, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text, ...o }); if (o.twice) await bot.tell({ cmd: 'message', number: n, text, ...o }); await bot.still(); return bot.screen(); };
    assert.equal((await send('.ping', { mid: 'AAA', twice: true })).length, 1, 'wahi message do dafa aye to aik jawab');
    assert.equal((await send('.ping', { at: Math.floor(Date.now() / 1000) - 900 })).length, 0, '15 minute purane message ka jawab nahi');
    for (const c of ['.menu', '.menu all', '.menu download', '.runtime', '.owner', '.online', '.settings']) assert.equal((await send(c)).length, 1, c);
const menu = (await send('.menu'))[0].interactive;
    for (const want of ['BOSS MD MINI', 'single_select', 'downloadmenu', '0029VbC210i2P59dHYVlXW1K', 'BVsM31RAp4QBXZCd8SEiIN', '923076411099']) assert.ok(menu.includes(want), want);
    assert.match((await send('.menu all'))[0].caption, /\.song/);
    // Sahi pic sahi jagah: message ki pic ka nishan (sha256) asli file se milta ho
    const sha = f => require('crypto').createHash('sha256').update(require('fs').readFileSync(require('path').join(__dirname, '../assets', f))).digest('base64');
    const picOf = s => { const h = JSON.parse(s.interactive).interactiveMessage.header.imageMessage.fileSha256; return typeof h === 'string' ? h : Buffer.from(h.data || Object.values(h)).toString('base64'); };
    assert.deepEqual([picOf((await send('.menu'))[0]), picOf((await send('.menu'))[0])].sort(), [sha('menu-pics/raat.jpg'), sha('menu-pics/dog.jpg')].sort(), '.menu ki pics');
    assert.equal(picOf((await send('.owner'))[0]), sha('owner.jpg'), '.owner ki pic');
    assert.equal(picOf((await send('.groupmenu'))[0]), sha('boss.jpg'), 'category ki pic');
    assert.equal(picOf((await send('.funmenu'))[0]), sha('fun.jpg'), 'fun ki pic');
    const mood = await send('.angry'); assert.equal(mood.length, 1); assert.match(mood[0].image.url, /fun\.jpg/);
    assert.match((await send('.runtime'))[0].image.url, /pics\/plugin\.jpg/);
});
test('bot mein kisi aur bot ka naam, channel ya number nahi', () => {
    const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
    for (const d of ['plugins', 'lib', '.']) for (const f of fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js') && f !== 'brandGuard.js')) {
        const small = Object.fromEntries([...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ'].map((c, i) => [c, 'abcdefghijklmnopqrstuvwyz'[i]]));
        const s = [...fs.readFileSync(path.join(root, d, f), 'utf8').normalize('NFKD')].map(c => small[c] || c).join('').replace(/https?:\/\/[^\s'"`]*api[^\s'"`]*/gi, '');
        assert.ok(!/arslan|mishu[\W_]*queen|my queen|120363348739987203|IVh7TBHhueX64Gz4TAOdVM|0029VarfjW04tRrmwfb8x306|92323\d{7}/i.test(s), `${d}/${f}`);
    }
});

test('jurne par user ko uski pic ke sath message, owner ko khabar, aur restart par dobara nahi', async t => {
    const db = newDb(); let bot = await startBot(db, ++port); t.after(() => bot.stop()); await bot.login();
    await bot.get(`/code?number=${N}`); await bot.tell({ cmd: 'paired', number: N, name: 'A' });
    await bot.until(x => x.users[0]?.status === 'online'); await sleep(400);
    const mine = bot.early.filter(m => m.jid.startsWith(N)), owner = bot.early.filter(m => m.jid.startsWith('923076411099'));
    assert.equal(mine.length, 1); assert.match(mine[0].image, /assets\/connect\.jpg$/); assert.match(mine[0].caption, /Bot connected/); assert.equal(owner.length, 1);
    assert.ok(require('fs').existsSync(mine[0].image));
    await bot.stop(); bot = await startBot(db, ++port); await bot.login(); await bot.until(x => x.users[0]?.status === 'online'); await sleep(400);
    assert.equal(bot.early.length, 0);
});

test('gaana, video, reel, AI: pehla server band ho to agla chalta hai, sab band hon to saaf paigham', async t => {
    const http = require('http'), hits = [];
    let alive = true;
    // Asli mp3 files: sahi gaana 40 second ka, ghalat gaana 90 second ka
    const { execFileSync } = require('child_process'), tone = (sec, f = 'mp3', x = []) => execFileSync(require('@ffmpeg-installer/ffmpeg').path, ['-v', 'quiet', '-f', 'lavfi', '-i', `sine=440:d=${sec}`, '-b:a', '64k', ...x, '-f', f, 'pipe:1'], { maxBuffer: 1e8 });
    const dirty = require('node-id3').write({ title: 'ArslanMD', artist: 'ArslanMD' }, tone(40)), wrong = tone(90), webm = tone(40, 'webm', ['-c:a', 'libopus']);
    const here = p => `http://127.0.0.1:${api.address().port}${p}`;
    const list = [{ title: 'Pasoori Slowed Reverb', videoId: 'aaaaaaaaaaa', seconds: 40, views: 9, author: 'x' }, { title: 'Pasoori | Ali Sethi x Shae Gill', videoId: 'bbbbbbbbbbb', seconds: 40, views: 1000000, author: 'Coke Studio' }];
    const api = http.createServer((q, r) => {
        const u = new URL(q.url, 'http://x'); hits.push(u.pathname);
        const file = { '/a.mp3': dirty, '/wrong.mp3': wrong, '/a.webm': webm, '/page': '<html>limit</html>' }[u.pathname]; if (file) return r.end(file);
        const id = (u.searchParams.get('url') || '').slice(-11);
        const ok = { '/search/youtube': { results: list }, '/downloader/ytmp3': { result: { downloadUrl: here(id === 'bbbbbbbbbbb' ? '/wrong.mp3' : '/page') } }, '/media/ytmp3': { downloadUrl: id === 'bbbbbbbbbbb' ? here('/a.webm') : '' }, '/downloader/ytmp3v1': { result: { downloadUrl: `http://127.0.0.1:${api.address().port}/a.mp3` } }, '/downloader/ytmp4v1': { result: { url: 'https://cdn.example/v.mp4' } }, '/downloader/igdlv2': { result: { media: [{ type: 'video', url: 'https://cdn.example/r.mp4' }, { type: 'image', url: 'https://cdn.example/p.jpg' }] } }, '/ai/gemini': { result: { response: 'Karachi' } } }[u.pathname];
        r.writeHead(alive && ok ? 200 : 500, { 'content-type': 'application/json' }); r.end(JSON.stringify(alive && ok ? { status: true, ...ok } : { status: false }));
    }).listen(0); await new Promise(r => api.once('listening', r));
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port, { MENU_SONGS: `http://127.0.0.1:${api.address().port}/a.mp3`, QADEER_API_URL: `http://127.0.0.1:${api.address().port}`, NO_PROXY: '*', no_proxy: '*' }); t.after(() => { api.close(); return bot.stop(); });
    await bot.login(); await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const ask = async text => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text }); for (let i = 0; i < 300 && !bot.sent.some(s => s.react && /✅|❌/.test(s.react.text)); i++) await sleep(100); await bot.still(); return bot.screen(); };
    const song = await ask('.song https://youtu.be/dQw4w9WgXcQ');
    assert.equal(song.filter(s => s.audio).length, 1);
    assert.match(song.find(s => s.image).image.url, /vi\/dQw4w9WgXcQ\/hqdefault/, 'isi gaane ki pic');
    const mp3 = song.find(s => s.audio).audio, tags = require('node-id3').read(Buffer.from(mp3.data || mp3));
    assert.equal(tags.artist, 'BOSS MD MINI'); assert.ok(tags.image.imageBuffer.equals(require('fs').readFileSync(require('path').join(__dirname, '../assets/cover.jpg'))), 'gaane par Boss ka cover');
    assert.ok(!Buffer.from(mp3.data || mp3).includes('Arslan'));
    // Naam se: slowed wala nahi, asli; ghalat lambai wali file radd; webm se mp3
    const play = await ask('.play pasoori'), card = play.find(s => s.image), sound = play.filter(s => s.audio);
    assert.match(card.caption.normalize('NFKD'), /Pasoori \| Ali Sethi x Shae Gill[\s\S]*Coke Studio[\s\S]*0:40/i); assert.match(card.image.url, /bbbbbbbbbbb/); assert.equal(sound.length, 1);
    const { seconds } = await require('../lib/music').toMp3(Buffer.from(sound[0].audio.data || sound[0].audio)); assert.ok(Math.abs(seconds - 40) < 2, `${seconds}s`); assert.equal(sound[0].fileName, 'Pasoori Ali Sethi x Shae Gill.mp3');
    assert.equal((await ask('.video https://youtu.be/dQw4w9WgXcQ')).find(s => s.video)?.video.url, 'https://cdn.example/v.mp4');
    const reel = await ask('.ig https://instagram.com/reel/abc'); assert.deepEqual(reel.filter(s => s.video || s.image).map(s => s.video ? 'v' : 'i'), ['v', 'i']);
    assert.match((await ask('.ai salam'))[0].text, /Karachi/);
    // .menu ke sath gaana, BOSS ke cover ke sath
    bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text: '.menu' });
    for (let i = 0; i < 100 && !bot.sent.some(s => s.audio); i++) await sleep(100);
    assert.equal(bot.sent.filter(s => s.interactive).length, 1);
    const songs = bot.sent.filter(s => s.audio); assert.equal(songs.length, 1); assert.equal(songs[0].branded, undefined);
    const menuTags = require('node-id3').read(songs[0].audio.url); assert.equal(menuTags.artist, 'BOSS MD MINI'); assert.ok(menuTags.image);
    alive = false; const bad = await ask('.fb https://facebook.com/x'); assert.equal(bad.length, 1); assert.match(bad[0].text, /failed\. All servers/);
    assert.match((await ask('.tiktok salam'))[0].text, /valid TikTok link/);
});

test('.ping: aik hi message chalta rehta hai, design aur asli ms ke sath, pic aik dafa upload', async t => {
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    await bot.tell({ cmd: 'message', number: n, text: '.ping3' });
    for (let i = 0; i < 90 && !bot.sent.some(s => /ʙᴇꜱᴛ/.test(s.caption || '')); i++) await sleep(100);
    const all = bot.sent.filter(s => s.image); assert.equal(all.filter(s => !s.edit).length, 1); assert.equal(all.filter(s => s.edit).length, 4);
    assert.match(all[0].caption, /𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜/); assert.equal(new Set(all.map(s => s.image.url)).size, 1);

    const { generateWAMessageContent } = await import('@whiskeysockets/baileys'), mediaCache = require('../lib/mediaCache'); let uploads = 0;
    const upload = async () => { uploads++; return { mediaUrl: 'https://x/y', directPath: '/y' }; };
    for (let i = 0; i < 5; i++) { const m = await generateWAMessageContent({ image: { url: all[0].image.url }, caption: `q${i}` }, { upload, mediaCache }); assert.equal(m.imageMessage.caption, `q${i}`); }
    assert.equal(uploads, 1);
});

test('live design: loader chalta hai, wahi message jawab banta hai, frame lagta hai, kabhi latakta nahi', async () => {
    const { live, setQuiet } = require('../lib/live'), { frame, dress } = require('../lib/design');
    const make = () => { const log = []; let n = 0; return { log, sendMessage: async (jid, c) => { const id = c.edit ? c.edit.id : `k${++n}`; log.push({ jid, id, ...c }); return { key: { id } }; } }; };
    const cmd = { pattern: 'ai', category: 'ai' }, at = { from: 'x@s', number: '1' };
    // sust command
    let c = make(), s = live(c, {}, {}, cmd, at); await sleep(2900); await s.reply('Lahore bohat bara sheher hai. '.repeat(8)); await s.end();
    assert.equal(new Set(c.log.map(x => x.id)).size, 1, 'aik hi message'); assert.ok(c.log.length >= 5); assert.match(c.log[0].text, /▰/);
    assert.match(c.log.at(-1).text, /Lahore/); assert.ok(!/▌|▰/.test(c.log.at(-1).text)); const before = c.log.length; await sleep(1500); assert.equal(c.log.length, before, 'khatam hone ke baad kuch nahi hilta');
    // media: loader band, phir media
    c = make(); s = live(c, {}, {}, { pattern: 'song', category: 'download' }, at); await sleep(1200); await s.conn.sendMessage('x@s', { audio: 'a' }); await s.end(); assert.deepEqual(c.log.map(x => x.audio), ['a'], 'gaane se pehle koi faltu message nahi');
    // chup command aur crash
    c = make(); s = live(c, {}, {}, cmd, at); await sleep(1200); await s.end(); assert.match(c.log.at(-1).text, /Done/);
    c = make(); s = live(c, {}, {}, cmd, at); await s.end('toot gaya'); assert.match(c.log.at(-1).text, /toot gaya/);
    // tag seedha jata hai, off par animation nahi
    c = make(); s = live(c, {}, {}, { pattern: 'tagall', category: 'group' }, at); await s.conn.sendMessage('x@s', { text: '@1', mentions: ['1@s'] }); await s.end(); assert.equal(c.log.length, 1); assert.deepEqual(c.log[0].mentions, ['1@s']);
    // edit band ho to bhi jawab pohanchta hai
    c = make(); const real = c.sendMessage; c.sendMessage = async (j, x) => { if (x.edit) throw new Error('edit band'); return real(j, x); };
    s = live(c, {}, {}, cmd, at); await s.reply('jawab'); await s.end(); assert.match(c.log.at(-1).text, /jawab/);
    // aik sath zyada commands: hadd ke baad seedha jawab, aur ginti wapas khali hoti hai
    const many = Array.from({ length: 9 }, () => { const x = make(); return [x, live(x, {}, {}, cmd, at)]; }); await Promise.all(many.map(async ([, l]) => { await l.reply('hi'); await l.end(); }));
    assert.equal(many.filter(([x]) => x.log.length === 1).length, 3); c = make(); s = live(c, {}, {}, cmd, at); await s.reply('hi'); await s.end(); assert.ok(c.log.length > 1);
    setQuiet('1', true); c = make(); s = live(c, {}, {}, cmd, at); await s.reply('ok'); await s.end(); assert.equal(c.log.length, 1); setQuiet('1', false);
    // fun: wahi pic, wahi message, sirf caption badalta hai; tag pehle message mein hi hota hai
    c = make(); s = live(c, {}, {}, { pattern: 'iq', category: 'fun' }, at); await s.conn.sendMessage('x@s', { text: 'Score: 99', mentions: ['1@s'] }); await s.end();
    assert.equal(new Set(c.log.map(x => x.id)).size, 1); assert.ok(c.log.every(x => /fun\.jpg/.test(x.image.url) && x.mentions)); assert.match(c.log.at(-1).caption, /Score: 99/);
    // jawab aate hi loader foran hatta hai
    c = make(); s = live(c, {}, {}, cmd, at); await sleep(900); const t0 = Date.now(); await s.reply('jaldi'); assert.ok(Date.now() - t0 < 300, `${Date.now() - t0}ms`); await s.end();
    // purana frame naye design mein, do dafa lagane se kharab nahi hota
    const old = '╭────────────────────◇\n│  ✿ ⚙️ SETTINGS ✿\n│  ✿━━━━━━━━━━━━━━━✿\n│  ✿ Prefix: .\n╰────────────────────○\n\n> 👑 𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜 👑', neu = dress(old), body = x => x.split('\n\n>')[0];
    assert.equal(body(neu), '╔══❰ ⚙️ 𝗦𝗘𝗧𝗧𝗜𝗡𝗚𝗦 ❱══⬣\n║ Prefix: .\n╚══════════════════⬣'); assert.equal(body(dress(neu)), body(neu)); assert.match(frame('salam'), /║ salam/); assert.equal(dress('saada'), 'saada');
});

test('group: disappearing messages wala message parha jata hai, group ki chabiyan restart ke baad bachti hain', async t => {
    const fs = require('fs'), os = require('os'), path = require('path'), { pack, unpack } = require('../lib/keyStore');
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    for (const wrap of [false, true]) { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text: '.runtime', group: '1203630000@g.us', wrap }); await bot.still(); assert.equal(bot.screen().length, 1, `lifafa ${wrap}`); }
    // group mein log "lid" se hote hain: Boss aur bot phir bhi admin pehchane jate hain, aam member nahi
    const admin = async o => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text: '.admincheck', group: '1203630000@g.us', ...o }); await bot.still(); return bot.screen()[0].text; };
    const boss = await admin({}), other = await admin({ from: '888@lid' });
    assert.match(boss, /Bot Admin: ✅[\s\S]*You Admin: ✅/); assert.match(other, /Bot Admin: ✅[\s\S]*You Admin: ❌/);
    // asli Signal library: chabi ke baghair group ka message nahi khulta, wapas aye to khulta hai
    const lib = path.join(__dirname, '../node_modules/@whiskeysockets/baileys/lib'), { makeLibSignalRepository } = await import(`${lib}/Signal/libsignal.js`), { useMultiFileAuthState, addTransactionCapability } = await import(`${lib}/index.js`);
    const log = require('pino')({ level: 'silent' }), root = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-'));
    const open = async d => { const { state, saveCreds } = await useMultiFileAuthState(path.join(root, d)); await saveCreds(); return { creds: state.creds, repo: makeLibSignalRepository({ creds: state.creds, keys: addTransactionCapability(state.keys, log, { maxCommitRetries: 3, delayBetweenTriesMs: 10 }) }, log) }; };
    const group = '1203630000@g.us', who = '923001112223@s.whatsapp.net', me = '923004445556:7@s.whatsapp.net', a = await open('a'), b = await open('b');
    const say = x => a.repo.encryptGroupMessage({ group, meId: who, data: Buffer.from(x) }), read = (r, e) => r.decryptGroupMessage({ group, authorJid: who, msg: e.ciphertext }).then(x => Buffer.from(x).toString());
    const first = await say('.menu'); await b.repo.processSenderKeyDistributionMessage({ item: { groupId: group, axolotlSenderKeyDistributionMessage: first.senderKeyDistributionMessage }, authorJid: who }); assert.equal(await read(b.repo, first), '.menu');
    const mine = (repo, x) => repo.encryptGroupMessage({ group, meId: me, data: Buffer.from(x) }), hello = await mine(b.repo, 'jawab'); b.creds.me = { id: me };
    fs.writeFileSync(path.join(root, 'b', `sender-key-memory-${group}.json`), JSON.stringify({ [who]: true })); fs.writeFileSync(path.join(root, 'b', 'sender-key-memory-999@g.us.json'), '{}');
    const member = await open('member'), hear = e => member.repo.decryptGroupMessage({ group, authorJid: me, msg: e.ciphertext }).then(x => Buffer.from(x).toString());
    await member.repo.processSenderKeyDistributionMessage({ item: { groupId: group, axolotlSenderKeyDistributionMessage: hello.senderKeyDistributionMessage }, authorJid: me }); assert.equal(await hear(hello), 'jawab');
    const saved = JSON.parse(JSON.stringify(await pack(path.join(root, 'b'), b.creds))), next = await say('.ping');
    await assert.rejects(read((await open('c')).repo, next)); // purana haal
    const d = await open('d'); assert.equal(await unpack(path.join(root, 'd'), { registrationId: -1 }, saved), 0, 'doosri pairing ki chabi nahi lagti');
    for (let i = 0; i < 5; i++) await hear(await mine(b.repo, `baad ${i}`)); // save ke baad bhi jawab gaye, phir restart
    assert.equal(await unpack(path.join(root, 'd'), b.creds, saved), 3, 'dono chabiyan aur jis group ki chabi hai us ki list'); assert.equal(await read(d.repo, next), '.ping');
    assert.equal(await hear(await mine(d.repo, 'restart ke baad')), 'restart ke baad', 'member ko dobara chabi diye baghair jawab khulta hai');
});

test('BOSS ke apne plugins: cards, duel, raid, wrapped, seal; @tag aur reply sahi shakhs tak', async t => {
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const group = '1203631111@g.us', A = '923001110001@s.whatsapp.net', B = '923001110002@s.whatsapp.net';
    const send = async (text, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text, group, from: A, name: 'Ali', ...o }); await bot.still(); return bot.screen(); };
    const png = s => { const b = Buffer.from(s.image.data || s.image); return b.subarray(1, 4).toString() === 'PNG' && b.length > 50000; };
    let r = await send('.bosscard'); assert.equal(r.length, 1); assert.ok(png(r[0])); assert.deepEqual(r[0].mentions, [A]);
    r = await send('.wanted', { mentions: [B] }); assert.ok(png(r[0])); assert.deepEqual(r[0].mentions, [B]);
    r = await send('.wanted', { quoted: 'salam', quotedFrom: B }); assert.deepEqual(r[0].mentions, [B], 'reply se bhi');
    assert.deepEqual((await send('.iq', { mentions: [B] }))[0].mentions, [B], 'purani commands ko bhi tag milta hai');
    r = await send('.duel', { mentions: [B] }); assert.equal(r.length, 1, 'aik hi message'); assert.match(r[0].caption, /𝗪𝗜𝗡𝗡𝗘𝗥[\s\S]*923001110/);
    assert.match((await send('.duel'))[0].text, /Tag a friend/); assert.match((await send('.hit'))[0].text, /No villain/);
    bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text: '.raid', group, from: A }); await sleep(300);
    for (let i = 0; i < 30 && !/𝗩𝗜𝗟𝗟𝗔𝗜𝗡 𝗗𝗢𝗪𝗡/.test(bot.screen()[0].caption); i++) { await bot.tell({ cmd: 'message', number: n, text: '.hit', group, from: `92300111${1000 + i}@s.whatsapp.net` }); await sleep(120); }
    r = bot.screen(); assert.equal(r.length, 1); assert.match(r[0].caption, /🥇 @92300111/); assert.equal(r[0].caption.match(/(\d+) damage/g).length, 5);
    r = await send('.wrapped'); assert.ok(png(r[0])); assert.match(r[0].caption, /Top talker: @923001110001/);
    r = await send('.seal 7860 | meet me at 9'); const code = r[1].text; assert.match(code, /^BOSS:[\w-]+$/); assert.ok(!code.includes('meet'));
    assert.match((await send('.unseal 7860', { quoted: code, quotedFrom: A }))[0].text, /meet me at 9/); assert.match((await send('.unseal 1111', { quoted: code, quotedFrom: A }))[0].text, /Wrong password/);
});

test('site: dono zabanein, commands ki asli list, privacy page, admin google mein nahi', async t => {
    const bot = await startBot(newDb(), ++port); t.after(bot.stop); const page = await (await bot.get('/')).text();
    for (const x of ['data-en="Get my code"', 'href="/privacy"']) assert.ok(page.includes(x), x);
    assert.doesNotMatch(page, /whop|\$\d|id="plans"/i, 'site par payment ka kuch nahi');
    for (const f of ['hero.js', 'scenes.js', 'sound.js', 'raat.mp3', 'pair.js', 'lang.js', 'site.css', 'neon.woff2', 'icon.svg', 'og.png', ...['raat', 'raat-aadmi', 'sign', 'surkh', 'chamra', 'certificate', 'birthday'].map(x => `pics/${x}.webp`)]) assert.equal((await bot.get(`/site/${f}`)).status, 200, f);
    const c = await (await bot.get('/site/commands.json')).json(); assert.ok(c.total > 250 && c.list.length === c.total); assert.equal(new Set(c.list.map(x => x.n)).size, c.total);
    for (const n of ['song', 'daily', 'quotecard', 'hug']) assert.ok(c.list.some(x => x.n === n), n);
    const p = await bot.get('/privacy'); assert.equal(p.status, 200); assert.match(await p.text(), /What we store/); assert.match(await (await bot.get('/robots.txt')).text(), /Disallow: \/admin/);
});

test('nayi commands: sikkay restart par bachte hain, khel ka jawab, notes apne apne, API band ho to saaf paigham', async t => {
    const { files, nums: [n] } = seed(1), db = newDb(files); let bot = await startBot(db, ++port, { GROUPS_SAVE_MS: '200' }); t.after(() => bot.stop());
    await bot.login(); await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const group = '1203631112@g.us', A = '923001110001@s.whatsapp.net', B = '923001110002@s.whatsapp.net';
    const send = async (text, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text, group, from: A, name: 'Ali', ...o }); await bot.still(700); return bot.screen(); };
    const txt = r => r[0]?.text || r[0]?.caption || '';
    const total = Number(/Total: ([\d,]+)/.exec(txt(await send('.daily')))[1].replace(',', '')); assert.ok(total >= 300);
    assert.match(txt(await send('.daily')), /Too soon/);
    const [, a, b, c] = /(\d+) × (\d+) \+ (\d+)/.exec(txt(await send('.mathgame')));
    assert.equal((await send('sab theek hai')).length, 0, 'aam baat par chup');
    assert.match(txt(await send(String(a * b + +c), { from: B })), /923001110002 got it/); assert.equal((await send(String(a * b + +c))).length, 0, 'khel khatam');
    await send('.note doodh lana'); assert.match(txt(await send('.notes')), /doodh lana/); assert.match(txt(await send('.notes', { from: B })), /No notes/);
    assert.match(txt(await send('.unit 5 marla sqft')), /1,361.25/); assert.match(txt(await send('.crypto')), /not answering/);
    await sleep(600); await bot.stop(); bot = await startBot(db, ++port); await bot.login(); await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    assert.ok(txt(await send('.wallet')).replace(/,/g, '').includes(`*${total}*`), 'restart ke baad sikkay'); assert.match(txt(await send('.notes')), /doodh lana/);
});

test('group commands: ijazat, sahi shakhs, Boss aur bot mehfooz, bari command confirm mangti hai', async t => {
    const { files, nums: [n] } = seed(1), bot = await startBot(newDb(files), ++port, { OWNER_NUMBER: n }); t.after(bot.stop); await bot.login();
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const group = '1203632222@g.us', send = async (text, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text, group, ...o }); await bot.still(900); return { ops: bot.sent.filter(x => x.op).map(x => [x.op, ...x.a]), text: bot.screen().filter(x => !x.op && !x.delete).map(x => x.text || x.caption).join('\n'), del: bot.sent.filter(x => x.delete).length, raw: bot.screen() }; };
    const M = ['888@lid'];
    // aam member kuch nahi kar sakta
    for (const c of ['.kick', '.mute', '.antilink on', '.tagall', '.hidetag hi', '.setrules x']) { const r = await send(c, { from: '888@lid', mentions: ['777@lid'] }); assert.equal(r.ops.length, 0, c); assert.match(r.text, /Only group admins/, c); }
    assert.match((await send('.removeall2 confirm', { from: '888@lid', mentions: M })).text, /Only the Boss/);
    // admin wale kaam
    assert.deepEqual((await send('.kick', { mentions: M })).ops, [['groupParticipantsUpdate', group, M, 'remove']]);
    assert.deepEqual((await send('.kick', { quoted: 'salam', quotedFrom: '923009998888@s.whatsapp.net' })).ops[0][2], M, 'number wala reply bhi lid par');
    for (const c of ['.kick', '.demote']) { const r = await send(c, { mentions: ['777@lid'] }); assert.equal(r.ops.length, 0); assert.match(r.text, /not do that to the Boss/); }
    assert.equal((await send('.promote', { mentions: M })).ops[0][3], 'promote');
    assert.deepEqual((await send('.add 0301 2345678')).ops[0].slice(2), [['923012345678@s.whatsapp.net'], 'add']);
    for (const [c, op, v] of [['.mute', 'groupSettingUpdate', 'announcement'], ['.unmute', 'groupSettingUpdate', 'not_announcement'], ['.lockgc', 'groupSettingUpdate', 'locked'], ['.unlockgc', 'groupSettingUpdate', 'unlocked'], ['.gname Boss Gang', 'groupUpdateSubject', 'Boss Gang'], ['.gdesc salam', 'groupUpdateDescription', 'salam'], ['.disappear 7d', 'groupToggleEphemeral', 604800]]) assert.deepEqual((await send(c)).ops[0], [op, group, v], c);
    for (const [c, re] of [['.link', /CODE123/], ['.revoke', /CODE123/], ['.ginfo', /Test Group/], ['.requestlist', /@555/], ['.acceptall', /1 accepted/], ['.tagadmins', /@777/], ['.rules', /No rules yet/], ['.guard', /BOSS|antilink/], ['.warnings', /clean/]]) assert.match((await send(c)).text, re, c);
    const hid = await send('.hidetag Meeting'); assert.deepEqual(hid.raw[0].mentions, ['777@lid', '888@lid']); assert.ok(!hid.text.includes('@888'));
    // bari commands: pehle ginti, phir confirm; bot aur Boss kabhi nahi; country code asli number se
    for (const c of ['.removemembers', '.removeall2', '.out 92']) { const r = await send(c); assert.equal(r.ops.length, 0, c); assert.match(r.text, /removes \*1\* members/, c); }
    assert.match((await send('.out 88')).text, /Nobody/, 'lid ke hindse country code nahi'); bot.sent.length = 0;
    await bot.tell({ cmd: 'message', number: n, text: '.removeall2 confirm', group }); await sleep(4500); assert.deepEqual(bot.sent.filter(x => x.op).map(x => x.a[1]), [M]);
});

test('bot info: ginti, nakami, .botinfo Boss aur aam user ke liye alag, login ke baghair band, restart par bachti hai', async t => {
    const { files, nums: [n] } = seed(1), db = newDb(files), env = { OWNER_NUMBER: n, RENDER_GIT_COMMIT: 'abcdef1234', RENDER_EXTERNAL_URL: 'https://mera.example' }; let bot = await startBot(db, ++port, env); t.after(() => bot.stop());
    assert.equal((await bot.get('/admin/api/bot')).status, 401); assert.equal((await bot.get('/admin/api/check', { method: 'POST' })).status, 401);
    await bot.login(); assert.equal((await bot.get('/admin/api/check', { method: 'POST', headers: { cookie: bot.cookie } })).status, 403, 'CSRF ke baghair nahi');
    await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n });
    const text = async (q, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text: q, ...o }); for (let i = 0; i < 100 && !bot.screen().some(x => x.text || x.caption); i++) await sleep(100); await bot.still(900); return JSON.stringify(bot.screen()); };
    await text('.ping'); const mine = await text('.botinfo'); assert.match(mine, /https:\/\/mera\.example\/admin#\/bot/); assert.match(mine, /Today: \d+ commands/); assert.match(mine, /abcdef1/);
    const other = await text('.botinfo', { group: '1203633333@g.us', from: '888@lid' }); assert.match(other, /mera\.example/); assert.doesNotMatch(other, /admin#|Memory|Today:|abcdef1/, 'aam user ko andar ki baat nahi');
    const { status, body } = await bot.api('/admin/api/bot'); assert.equal(status, 200); assert.equal(body.version.running, 'abcdef1'); assert.ok(body.usage.today.n >= 3); assert.ok(body.commands.total > 100);
    assert.deepEqual(Object.values(body.keys).map(x => typeof x), ['boolean', 'boolean']); assert.doesNotMatch(JSON.stringify(body), new RegExp(`${n}|888@|ghp_|"code"`));
    const before = body.usage.today.n; await bot.stop(); bot = await startBot(db, ++port, env); await bot.login();
    for (let i = 0; i < 50 && !(await bot.api('/admin/api/bot')).body.usage.loaded; i++) await sleep(100);
    assert.equal((await bot.api('/admin/api/bot')).body.usage.today.n, before, 'restart par ginti bachi');
});

test('hifazat: anti-link waghera, warning 3 par bahar, restart ke baad yaad; welcome, anti-delete, afk, remind, sticker, ttt', async t => {
    const { files, nums: [n] } = seed(1), db = newDb(files), env = { OWNER_NUMBER: n, GROUPS_SAVE_MS: '200', REMIND_TICK_MS: '300' }; let bot = await startBot(db, ++port, env); t.after(() => bot.stop()); await bot.login();
    const ready = async () => { await bot.until(x => x.users[0]?.status === 'online'); await bot.tell({ cmd: 'spy', number: n }); }; await ready();
    const group = '1203633333@g.us', A = '888@lid', send = async (text, o = {}) => { bot.sent.length = 0; await bot.tell({ cmd: 'message', number: n, text, group, ...o }); await bot.still(900); return { del: bot.sent.filter(x => x.delete).length, kick: bot.sent.filter(x => x.op === 'groupParticipantsUpdate').length, raw: bot.screen().filter(x => !x.delete && !x.op), text: bot.screen().map(x => x.text || x.caption || '').join('\n') }; };
    assert.equal((await send('https://spam.com/x', { from: A })).del, 0, 'band ho to kuch nahi');
    await send('.antilink on'); await send('.antibad on'); await send('.antisticker on'); await send('.antiviewonce kick');
    assert.equal((await send('chat.whatsapp.com/abc')).del, 0, 'admin azaad'); assert.equal((await send('kal essex jaana hai. theek hai', { from: A })).del, 0, 'aam baat azaad');
    let r = await send('dekho chat.whatsapp.com/abcdef', { from: A }); assert.equal(r.del, 1); assert.match(r.text, /1\/3/);
    r = await send('.menu bc', { from: A }); assert.equal(r.del, 1); assert.match(r.text, /2\/3/); assert.equal(r.raw.length, 1, 'hataye gaye message par command nahi chalti');
    await sleep(500); await bot.stop(); bot = await startBot(db, ++port, env); await bot.login(); await ready();
    r = await send('', { from: A, raw: { stickerMessage: {} } }); assert.equal(r.del, 1); assert.equal(r.kick, 1, 'restart ke baad bhi teesri warning yaad'); assert.match(r.text, /3\/3/);
    r = await send('', { from: A, stub: true }); assert.equal(r.del, 1); assert.equal(r.kick, 1);
    r = await send('', { from: A, raw: { viewOnceMessageV2: { message: { imageMessage: {} } } } }); assert.equal(r.del, 1, 'khula view once bhi');
    // welcome
    await send('.welcome Salam @user, yeh @group hai'); bot.sent.length = 0; await bot.tell({ cmd: 'members', number: n, group, action: 'add', people: [{ id: '999@lid', phoneNumber: '923001119999@s.whatsapp.net' }] }); await bot.still(900);
    assert.match(bot.screen()[0].caption, /Salam @999, yeh Test Group hai/); assert.ok(bot.screen()[0].image);
    // anti-delete: band par nahi, on par sirf apni chat mein, view once kabhi nahi
    const gone = async (id, raw) => { await send('raaz ki baat', { from: A, mid: id, ...(raw ? { raw } : {}) }); return send('', { from: A, raw: { protocolMessage: { type: 0, key: { id } } } }); };
    r = await gone('D1'); assert.equal(r.raw.length, 0, JSON.stringify(r.raw).slice(0, 600)); await send('.antidelete on'); r = await gone('D2'); assert.equal(r.raw.length, 2); assert.match(r.text, /DELETED|𝗗𝗘𝗟𝗘𝗧𝗘𝗗/); assert.equal(r.raw[1].forward.message.conversation, 'raaz ki baat');
    await send('.antiviewonce off'); assert.equal((await gone('D3', { viewOnceMessageV2: { message: { imageMessage: {} } } })).raw.length, 0);
    // afk, remind, hisab, ttt, sticker
    await send('.afk namaz', { from: A }); assert.match((await send('kahan ho', { mentions: [A] })).text, /namaz/); assert.match((await send('aa gaya', { from: A })).text, /you were away/);
    assert.match((await send('.remind 1s chai')).text, /REMINDER|𝗥𝗘𝗠𝗜𝗡𝗗𝗘𝗥/); for (const [q, a] of [['(250+50)*3', '900'], ['-2^2', '-4'], ['10/4', '2.5'], ['2+', 'could not read'], ['process.exit()', 'could not read']]) assert.ok((await send(`.calc ${q}`)).text.includes(a), q);
    await send('.ttt', { mentions: [A] }); bot.sent.length = 0; for (const [x, o] of [['1', {}], ['4', { from: A }], ['4', {}], ['2', {}], ['5', { from: A }], ['3', {}]]) { await bot.tell({ cmd: 'message', number: n, text: x, group, ...o }); await sleep(150); } assert.match(bot.sent.at(-1).text, /wins/); assert.equal(bot.sent.length, 5, 'bhari hui jagah ginti mein nahi');
    r = await send('.ttp BOSS'); assert.equal(Buffer.from(r.raw[0].sticker.data || r.raw[0].sticker).subarray(8, 12).toString(), 'WEBP');
});
