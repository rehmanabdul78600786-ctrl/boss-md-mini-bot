// Sirf test ke liye: naqli GitHub (aik JSON file) aur naqli WhatsApp socket.
// `node -r ./test/mock.js index.js` se asli bot code in par chalta hai.
const Module = require('module');
const fs = require('fs');
const crypto = require('crypto');
const { EventEmitter } = require('events');

const DB = process.env.MOCK_DB;
const files = () => JSON.parse(fs.readFileSync(DB, 'utf8'));
const store = f => fs.writeFileSync(DB, JSON.stringify(f));
const shaOf = s => crypto.createHash('sha1').update(s).digest('hex');
const sockets = new Map();
let slowGithub = 0, githubDown = false, puts = {};

async function github(cfg) {
    const reply = (status, data) => {
        const response = { status, data, headers: {}, config: cfg };
        if (status < 300) return response;
        throw Object.assign(new Error(`Request failed with status code ${status}`), { response });
    };
    if (githubDown) return reply(503, { message: 'down' });
    const path = decodeURIComponent(cfg.url.split('/contents/')[1] || ''), f = files(), method = cfg.method.toLowerCase();
    if (method === 'get') return f[path] == null ? reply(404, { message: 'Not Found' }) : reply(200, { content: Buffer.from(f[path]).toString('base64'), size: f[path].length, sha: shaOf(f[path]) });
    const body = typeof cfg.data === 'string' ? JSON.parse(cfg.data) : cfg.data;
    const cur = f[path] == null ? undefined : shaOf(f[path]);
    if (cur !== body.sha) return reply(cur && !body.sha ? 422 : 409, { message: 'sha mismatch' });
    if (method === 'delete') { delete f[path]; store(f); return reply(200, {}); }
    puts[path] = (puts[path] || 0) + 1;
    if (slowGithub) await new Promise(r => setTimeout(r, slowGithub));
    f[path] = Buffer.from(body.content, 'base64').toString('utf8'); store(f);
    return reply(200, { content: { sha: shaOf(f[path]) } });
}

const real = Module._load;
let baileys;
Module._load = function (id, ...rest) {
    const m = real.call(this, id, ...rest);
    if (id === 'axios' && !m.__mocked) {
        const create = m.create.bind(m);
        m.create = o => create(o && o.baseURL === 'https://api.github.com' ? { ...o, adapter: github } : o);
        m.__mocked = true;
    }
    if (id === '@whiskeysockets/baileys') return baileys || (baileys = { ...m, default: fakeSocket, delay: ms => new Promise(r => setTimeout(r, ms >= 15000 ? ms : Math.min(ms, 40))) });
    return m;
};

function fakeSocket({ auth }) {
    const ev = new EventEmitter(); ev.setMaxListeners(50);
    const me = auth.creds.me && auth.creds.me.id ? auth.creds.me.id.split(/[:@]/)[0] : null;
    const conn = {
        ev, authState: auth, user: undefined, number: me,
        ws: { close: async () => { ev.emit('connection.update', { connection: 'close', lastDisconnect: { error: { output: { statusCode: 428 }, message: 'closed' } } }); } },
        requestPairingCode: async n => { if (!conn.ready) throw new Error('Connection Closed'); if (!/^92\d{10}$/.test(n)) throw new Error('mock: aisa number WhatsApp par nahi'); conn.number = n; auth.creds.me = { id: `${n}@s.whatsapp.net` }; sockets.set(n, conn); ev.emit('creds.update'); return 'ABCD1234'; },
        ...Object.fromEntries(['groupParticipantsUpdate', 'groupSettingUpdate', 'groupUpdateSubject', 'groupUpdateDescription', 'groupToggleEphemeral', 'groupRevokeInvite', 'groupInviteCode', 'groupLeave', 'updateProfilePicture', 'updateBlockStatus', 'groupRequestParticipantsUpdate'].map(op => [op, async (...a) => { process.send({ sent: { op, a: a.map(x => (Buffer.isBuffer(x) ? 'pic' : x)) } }); return op === 'groupParticipantsUpdate' ? a[1].map(jid => ({ jid, status: '200' })) : 'CODE1234567890123456'; }])),
        profilePictureUrl: async () => { throw new Error('chhupi hui'); },
        groupRequestParticipantsList: async () => [{ jid: '555@lid' }],
        groupMetadata: async id => ({ id, subject: 'Test Group', addressingMode: 'lid', participants: [{ id: '777@lid', phoneNumber: `${me || conn.user?.id?.split(/[:@]/)[0]}@s.whatsapp.net`, admin: 'superadmin' }, { id: '888@lid', phoneNumber: '923009998888@s.whatsapp.net', admin: null }] }),
        waUploadToServer: async () => ({ mediaUrl: 'https://mmg.example/x', directPath: '/x' }), relayMessage: async (jid, message) => { if (conn.spy) process.send({ sent: { interactive: JSON.stringify(message) } }); return 'Z'; }, sendMessage: async (jid, c) => { if (conn.spy) { const id = c.edit ? c.edit.id : 'S' + Math.random().toString(36).slice(2); process.send({ sent: { ...c, _id: id } }); return { key: { id } }; } if (process.send) process.send({ early: { jid, image: c.image && c.image.url, caption: c.caption || c.text || '' } }); return { key: { id: 'E' } }; }, sendPresenceUpdate: async () => {}, updateProfileStatus: async () => {}
    };
    setTimeout(() => { conn.ready = true; if (!auth.creds.registered) ev.emit('connection.update', { qr: 'x' }); }, 60);
    if (me) {
        sockets.set(me, conn);
        if (auth.creds.registered) setTimeout(() => open(conn), 5);
    }
    return conn;
}
function open(conn) {
    conn.user = { id: `${conn.number}:1@s.whatsapp.net`, name: conn.authState.creds.testName || `User ${conn.number.slice(-3)}` };
    conn.ev.emit('connection.update', { connection: 'open' });
}
const close = (conn, code) => conn.ev.emit('connection.update', { connection: 'close', lastDisconnect: { error: { output: { statusCode: code }, message: String(code) } } });

process.on('message', async m => {
    const c = sockets.get(m.number);
    if (m.cmd === 'paired') {          // user ne phone par code dala
        c.authState.creds.registered = true; c.authState.creds.testName = m.name;
        c.ev.emit('creds.update');
        setTimeout(() => close(c, 515), 150);
    }
    if (m.cmd === 'close') close(c, m.code);
    if (m.cmd === 'message') c.ev.emit('messages.upsert', { type: 'notify', messages: [{ key: { remoteJid: m.group || `${m.number}@s.whatsapp.net`, participant: m.group && (m.from || `${m.number}@s.whatsapp.net`), fromMe: !m.from, id: m.mid || 'M' + Math.random().toString(36).slice(2), ...(m.stub ? { isViewOnce: true } : {}) }, pushName: m.name, messageTimestamp: m.at || Math.floor(Date.now() / 1000), ...(m.stub ? { messageStubType: 2 } : {}), message: m.stub ? undefined : m.raw ? m.raw : m.wrap ? { ephemeralMessage: { message: { extendedTextMessage: { text: m.text } } } } : m.mentions || m.quoted ? { extendedTextMessage: { text: m.text, contextInfo: { mentionedJid: m.mentions, quotedMessage: m.quoted && { conversation: m.quoted }, participant: m.quotedFrom } } } : { conversation: m.text } }] });
    if (m.cmd === 'members') c.ev.emit('group-participants.update', { id: m.group, action: m.action, participants: m.people });
    if (m.cmd === 'spy') c.spy = true; // brandGuard ke baad jo bahar jata hai wahi dekhte hain
    if (m.cmd === 'github') { githubDown = m.down; slowGithub = m.slow || 0; }
    process.send({ ok: m.id, puts });
});
