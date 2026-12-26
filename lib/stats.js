// ============================================
// lib/stats.js - kaun jura, kaun gaya (BOSS CONTROL ka data)
//
// Har kaam pehle memory mein "op" banta hai, phir 60 second mein aik dafa
// stats/users.json aur stats/events.json mein likha jata hai.
// Op dobara chal jaye to bhi hisaab nahi bigarta (idempotent), is liye
// save fail ho ya do server aik sath likhein, data theek rehta hai.
// ============================================
const crypto = require('crypto');

const MAX_EVENTS = 1000;
const SAVE_EVERY_MS = 60 * 1000;
const PENDING_TTL_MS = 10 * 60 * 1000;
const EVENT_TYPES = ['joined', 'reconnected', 'disconnected', 'logged_out'];

const cleanNumber = n => String(n || '').replace(/[^0-9]/g, '');

function cleanRef(ref) {
    const r = String(ref || '').trim().toLowerCase();
    return /^[a-z0-9_-]{1,32}$/.test(r) ? r : null;
}

function cleanName(name) {
    const n = String(name || '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 60);
    return n && n !== '~' ? n : null;
}

// Error screen par jaye to us mein number, token ya code na ho.
function redact(text) {
    return String(text || '').replace(/\s+/g, ' ')
        .replace(/(gh[pousr]_|github_pat_)[A-Za-z0-9_]+/g, '[token]')
        .replace(/\b[A-Z0-9]{4}-?[A-Z0-9]{4}\b(?=\s*$)/g, '[code]')
        .replace(/\d{7,}/g, m => `${m.slice(0, 5)}****${m.slice(-3)}`)
        .slice(0, 200);
}

const blankUser = () => ({
    name: null, firstJoin: null, imported: false, lastConnect: null, lastDisconnect: null,
    lastReason: null, pairCount: 0, lastPair: null, status: 'offline', ref: null
});

// ---------- Khalis functions: op -> data ----------
function applyToUsers(users, op) {
    let u = users[op.number];
    if (op.kind === 'import') {
        if (!u) users[op.number] = { ...blankUser(), imported: true };
        return;
    }
    if (op.kind === 'open') {
        if (!u) {
            u = users[op.number] = blankUser();
            // Pairing ke baghair pehli dafa dikha = purana user, us ki tareekh hum nahi jante.
            if (op.paired) { u.firstJoin = op.at; u.ref = op.ref || null; }
            else u.imported = true;
        }
        if (op.paired && op.at > (u.lastPair || 0)) { u.pairCount += 1; u.lastPair = op.at; }
        if (op.name) u.name = op.name;
        if (op.at >= (u.lastConnect || 0)) u.lastConnect = op.at;
        if (op.at >= (u.lastDisconnect || 0)) u.status = 'connected';
        return;
    }
    if (op.kind === 'close') {
        if (!u) return;
        if (op.at < (u.lastConnect || 0) || op.at < (u.lastDisconnect || 0)) return;
        u.lastDisconnect = op.at;
        u.lastReason = op.reason;
        u.status = op.loggedOut ? 'logged_out' : 'offline';
    }
}

function applyToEvents(events, op) {
    if (!op.event || events.some(e => e.id === op.id)) return;
    const e = { id: op.id, at: op.at, type: op.event, number: op.number };
    if (op.event === 'joined' && op.ref) e.ref = op.ref;
    if (op.repaired) e.repaired = true;
    if (op.reason) e.reason = op.reason;
    events.push(e);
    events.sort((a, b) => a.at - b.at);
    if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
}

// ---------- Aik JSON file jo jama hui tabdeeliyan aik sath likhti hai ----------
class BatchedFile {
    constructor(storage, path, empty, apply) {
        Object.assign(this, { storage, path, empty, apply, data: empty(), sha: null, loaded: false, pending: [] });
    }
    async load() {
        const { data, sha } = await this.storage.read(this.path);
        const base = this.empty();
        const ok = data && typeof data === 'object' && Array.isArray(data) === Array.isArray(base);
        if (data !== null && !ok) throw new Error(`${this.path} ka format ghalat hai`);
        this.data = data || base;
        this.sha = sha;
        this.pending.forEach(op => this.apply(this.data, op));
        this.loaded = true;
    }
    add(op) { this.pending.push(op); this.apply(this.data, op); }
    async flush() {
        if (!this.loaded) await this.load();
        for (let attempt = 0; this.pending.length && attempt < 3; attempt++) {
            const count = this.pending.length;
            try {
                this.sha = await this.storage.write(this.path, this.data, this.sha, `stats: ${count} update`);
                this.pending.splice(0, count);
                return;
            } catch (e) {
                // Kisi aur ne file badal di: taza file lo, apni baqi tabdeeliyan dobara lagao.
                if (!e.conflict || attempt === 2) throw e;
                await this.load();
            }
        }
    }
}

function createStats({ storage, now = Date.now, log = () => {} }) {
    const users = new BatchedFile(storage, 'stats/users.json', () => ({}), applyToUsers);
    const events = new BatchedFile(storage, 'stats/events.json', () => [], applyToEvents);
    const waiting = [];              // load hone se pehle ke op
    const live = new Map();          // number -> { since, conn }
    const pendingPairs = new Map();  // number -> { at, ref }
    const bootId = crypto.randomBytes(4).toString('hex');
    const save = { lastOk: null, lastError: null, lastErrorAt: null };
    let lastError = null, version = 0, ready = false, timer = null, chain = Promise.resolve();
    let restored = new Set();        // restart se pehle jo online the

    const touch = () => { version += 1; };

    function decide(op) {
        // Event ka naam aik dafa tay hota hai, us waqt ke hisaab se.
        const u = users.data[op.number];
        if (op.kind === 'open') {
            const wasOnline = restored.delete(op.number);
            if (op.paired) { op.event = u ? 'reconnected' : 'joined'; op.repaired = !!u; }
            // Hamare server ka apna restart user ka ana jana nahi, us se history nahi bharte.
            else if (u && !wasOnline) op.event = 'reconnected';
        } else if (op.kind === 'close') {
            if (!u || (u.status === 'logged_out' && !op.wasLive)) return false;
            op.event = op.loggedOut && op.reason !== 'admin' ? 'logged_out' : 'disconnected';
        }
        return true;
    }

    function commit(op) {
        if (!decide(op)) return;
        users.add(op);
        if (op.event) events.add(op);
        touch();
    }

    function record(op) {
        op.id = op.id || crypto.randomBytes(6).toString('hex');
        op.at = op.at || now();
        if (ready) commit(op); else waiting.push(op);
    }

    async function load() {
        if (ready) return;
        await users.load();
        await events.load();
        restored = new Set(Object.keys(users.data).filter(n => users.data[n].status === 'connected'));
        const old = await storage.oldNumbers(n => !users.data[n]);
        ready = true;
        old.forEach(n => { if (!users.data[n]) record({ kind: 'import', number: n }); });
        waiting.splice(0).forEach(commit);
        touch();
    }

    function flush() {
        chain = chain.then(async () => {
            try {
                await load();
                await users.flush();
                await events.flush();
                save.lastOk = now();
                save.lastError = null;
            } catch (e) {
                save.lastError = redact(e.message);
                save.lastErrorAt = now();
                log(`Stats save nahi hua: ${save.lastError}`);
            }
        });
        return chain;
    }

    return {
        start() {
            timer = setInterval(flush, SAVE_EVERY_MS);
            if (timer.unref) timer.unref();
            return flush();
        },
        stop() { clearInterval(timer); return flush(); },
        flush,

        // Pairing code diya gaya. Abhi user nahi bana, sirf intezar hai.
        pairRequested(number, ref) {
            for (const [n, p] of pendingPairs) if (now() - p.at > PENDING_TTL_MS) pendingPairs.delete(n);
            const n = cleanNumber(number), old = pendingPairs.get(n);
            pendingPairs.set(n, { at: now(), ref: cleanRef(ref) || (old && old.ref) || null });
        },
        opened(number, name, conn) {
            const n = cleanNumber(number);
            const current = live.get(n);
            if (current && current.conn === conn) return;
            const pair = pendingPairs.get(n);
            const paired = !!pair && now() - pair.at <= PENDING_TTL_MS;
            pendingPairs.delete(n);
            live.set(n, { since: now(), conn });
            record({ kind: 'open', number: n, name: cleanName(name), paired, ref: paired ? pair.ref : null });
            touch();
        },
        closed(number, reason, { loggedOut = false, conn } = {}) {
            const n = cleanNumber(number);
            const current = live.get(n);
            if (conn && current && current.conn !== conn) return;   // purana socket, naya chal raha hai
            if (!current && !loggedOut) return;                     // kabhi online hi nahi hua
            live.delete(n);
            record({ kind: 'close', number: n, reason: String(reason || 'unknown'), loggedOut, wasLive: !!current });
            touch();
        },
        // Baileys socket ke sath jorna. setupAutoRestart se PEHLE lagana zaroori hai.
        attach(conn, number) {
            conn.ev.on('connection.update', ({ connection, lastDisconnect }) => {
                if (connection === 'open') {
                    this.opened(number, conn.user && (conn.user.name || conn.user.verifiedName), conn);
                } else if (connection === 'close') {
                    const err = lastDisconnect && lastDisconnect.error;
                    const code = err && err.output && err.output.statusCode;
                    const out = code === 401 || /401/.test((err && err.message) || '');
                    this.closed(number, out ? 401 : code, { loggedOut: out, conn });
                }
            });
        },
        noteError(message) { lastError = { at: now(), message: redact(message) }; },

        version: () => `${bootId}-${version}`,
        snapshot(idOf) {
            return {
                users: Object.entries(users.data).map(([number, u]) => {
                    const l = live.get(number);
                    return {
                        id: idOf(number), number, name: u.name, firstJoin: u.firstJoin,
                        lastConnect: u.lastConnect, lastDisconnect: u.lastDisconnect, lastReason: u.lastReason,
                        pairCount: u.pairCount, ref: u.ref, since: l ? l.since : null,
                        status: l ? 'online' : (u.status === 'logged_out' ? 'logged_out' : 'offline')
                    };
                }),
                events: events.data.map(e => ({
                    id: e.id, at: e.at, type: e.type, user: idOf(e.number),
                    ref: e.ref, reason: e.reason, repaired: e.repaired
                }))
            };
        },
        findById(id, idOf) { return Object.keys(users.data).find(n => idOf(n) === id) || null; },
        health: () => ({
            ready, waiting: users.pending.length + waiting.length,
            lastSave: save.lastOk, saveError: save.lastError, saveErrorAt: save.lastErrorAt, lastError
        })
    };
}

module.exports = { createStats, applyToUsers, applyToEvents, cleanRef, cleanName, cleanNumber, redact, EVENT_TYPES, MAX_EVENTS };
