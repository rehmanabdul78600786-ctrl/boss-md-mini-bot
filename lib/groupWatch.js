// Group ka haal: message aya ya nahi, khula ya nahi, jawab gaya ya nahi. Aakhri 80 baatein `stats/group-report.json` mein.
// Us mein kisi ka message, naam ya number nahi hota: sirf waqt, group id ke aakhri 4 harf, command ka naam aur error.
const { saveGitHubFile } = require('./githubSession');

const events = [];
let dirty = 0, lastSave = 0, saving = false; // dirty: 2 = command wali baat, 1 = sirf band message
const isGroup = jid => String(jid || '').endsWith('@g.us');
const short = jid => String(jid).split('@')[0].slice(-4);
const clean = e => String(e?.message || e || '').replace(/\d{6,}/g, '***').slice(0, 120);

function note(step, jid, more = {}) {
    events.push({ t: new Date().toISOString().slice(0, 19), step, g: jid ? short(jid) : undefined, ...more });
    if (events.length > 80) events.shift();
    dirty = Math.max(dirty, step === 'locked' ? 1 : 2);
}
async function save(force) {
    if (!dirty || saving || (!force && Date.now() - lastSave < (dirty > 1 ? 55000 : 600000))) return;
    const was = dirty; saving = true; dirty = 0; lastSave = Date.now();
    try { if (!await saveGitHubFile('stats/group-report.json', { events }, 'group report')) dirty = was; } catch (_) { dirty = was; } finally { saving = false; }
}
const start = () => { note('start', null, { version: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7) }); setInterval(save, 60000).unref(); };

/** Aya hua message dekhta hai. Band message (chabi nahi) mein likhai hoti hi nahi. */
function seen(mek) {
    if (isGroup(mek?.key?.remoteJid) && !mek.message && mek.messageStubType === 2) note('locked', mek.key.remoteJid, { mine: !!mek.key.fromMe, why: clean(mek.messageStubParameters?.[0]) });
}
/** Group mein har bheja hua jawab ginta hai; fail ho to group ki list taza karke aik dafa dobara. */
function watch(conn, forget) {
    for (const name of ['sendMessage', 'relayMessage']) {
        const real = conn[name]; if (typeof real !== 'function') continue;
        conn[name] = async function (jid, content, options) {
            if (!isGroup(jid)) return real.call(conn, jid, content, options);
            const what = Object.keys(content || {}).find(k => !['mentions', 'edit', 'caption', 'messageContextInfo'].includes(k)), t = Date.now();
            const done = r => { if (!content?.edit) note('sent', jid, { what, ms: Date.now() - t }); return r; };
            try { return done(await real.call(conn, jid, content, options)); } catch (e) {
                note('failed', jid, { what, ms: Date.now() - t, why: clean(e) });
                if (/timed? ?out|closed/i.test(clean(e))) throw e; // shayad ja chuka ho, do dafa na jaye
                forget(jid);
                return done(await real.call(conn, jid, content, options));
            }
        };
    }
}

// WhatsApp ab groups mein aik hi shakhs ko kabhi number se, kabhi "lid" se likhta hai. Dono dekhne hain, warna admin bhi "admin nahi" lagta hai.
const user = j => String(j || '').split('@')[0].split(':')[0];
function roles(conn, key, participants) {
    const me = [conn.user?.id, conn.user?.lid, conn.authState?.creds?.me?.id, conn.authState?.creds?.me?.lid].filter(Boolean).map(user);
    const who = key.fromMe ? me : [key.participant, key.participantAlt].filter(Boolean).map(user);
    const admins = (participants || []).filter(p => p.admin), has = ids => admins.some(p => [p.id, p.lid, p.phoneNumber].some(x => x && ids.includes(user(x))));
    return { groupAdmins: admins.map(p => p.id), isBotAdmins: has(me), isAdmins: has(who) };
}
module.exports = { user, note, seen, watch, roles, start, save };
