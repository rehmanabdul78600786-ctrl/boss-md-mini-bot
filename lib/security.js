// ============================================
// lib/security.js - admin login, CSRF, rate limit
// Env: ADMIN_PASSWORD (kam az kam 10 harf), SESSION_SECRET (kam az kam 32 harf)
// ============================================
const crypto = require('crypto');

const COOKIE = '__Host-boss_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const MAX_FAILS_ALL = 100;   // sab IP mila kar, taake bohat se IP se bhi andaza na lage

// Render Cloudflare ke peeche hai. Sirf in pate walon ka X-Forwarded-For mana jata hai,
// taake koi apna IP badal kar rate limit se na bache. (cloudflare.com/ips)
const TRUSTED_PROXIES = [
    'loopback', 'linklocal', 'uniquelocal', '100.64.0.0/10',
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
    '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
    '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
    '2a06:98c0::/29', '2c0f:f248::/32'
];

const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

// Sada window counter. keyOf null de to ginti nahi hoti.
function rateLimit({ max, windowMs, keyOf, message }) {
    const hits = new Map();
    return (req, res, next) => {
        const now = Date.now();
        if (hits.size > 5000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
        const key = keyOf(req);
        if (!key) return next();
        let h = hits.get(key);
        if (!h || h.until <= now) hits.set(key, h = { n: 0, until: now + windowMs });
        if (++h.n <= max) return next();
        const wait = Math.ceil((h.until - now) / 1000);
        res.set('Retry-After', String(wait));
        const text = message || `Bohat zyada koshishein. ${Math.ceil(wait / 60)} minute baad dobara karein.`;
        res.status(429).json({ status: 'error', message: text, error: text });
    };
}

function createAuth(env = process.env) {
    const password = env.ADMIN_PASSWORD || '';
    const secret = env.SESSION_SECRET || '';
    const missing = [];
    if (password.length < 10) missing.push('ADMIN_PASSWORD');
    if (secret.length < 32) missing.push('SESSION_SECRET');
    const enabled = !missing.length;
    // Password badle to purane login khud khatam ho jayein.
    const key = enabled ? crypto.createHmac('sha256', secret).update(`boss-control:${password}`).digest() : null;
    const mac = (label, text) => crypto.createHmac('sha256', key).update(`${label}:${text}`).digest('base64url');

    const fails = new Map();     // ip -> { n, until }
    const loggedOut = new Map(); // session id -> expiry
    let all = { n: 0, until: 0 };

    function readSession(req) {
        if (!enabled) return null;
        const part = String(req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`));
        if (!part) return null;
        const [sid, exp, sig] = part.slice(COOKIE.length + 1).split('.');
        if (!sid || !exp || !sig || !same(sig, mac('session', `${sid}.${exp}`))) return null;
        if (!(Number(exp) > Date.now()) || loggedOut.has(sid)) return null;
        return { sid, exp: Number(exp), csrf: mac('csrf', sid) };
    }

    const setCookie = (res, value, maxAge) => res.cookie(COOKIE, value, {
        httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge, encode: String
    });

    // Browser Origin bhejta hai; doosri site ka ho to rok do.
    function sameOrigin(req) {
        const origin = req.headers.origin;
        if (!origin) return true;
        try { return new URL(origin).host === req.headers.host; } catch (_) { return false; }
    }

    function requireAdmin(req, res, next) {
        res.set('Cache-Control', 'no-store');
        const session = readSession(req);
        if (!session) return res.status(401).json({ status: 'error', code: enabled ? 'login_required' : 'admin_disabled', message: 'Admin login zaroori hai.' });
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            if (!sameOrigin(req) || !same(req.headers['x-csrf-token'] || '', session.csrf)) {
                return res.status(403).json({ status: 'error', code: 'csrf', message: 'Page dobara kholein aur phir koshish karein.' });
            }
        }
        req.admin = session;
        next();
    }

    function login(req, res) {
        res.set('Cache-Control', 'no-store');
        if (!enabled) return res.status(401).json({ code: 'admin_disabled', message: 'Dashboard band hai.' });
        if (!sameOrigin(req) || !req.is('application/json')) return res.status(403).json({ code: 'csrf', message: 'Yeh request is site se nahi ayi.' });
        const now = Date.now(), ip = req.ip;
        if (fails.size > 5000) for (const [k, v] of fails) if (v.until <= now) fails.delete(k);
        if (all.until <= now) all = { n: 0, until: now + LOCK_MS };
        let f = fails.get(ip);
        if (!f || f.until <= now) f = { n: 0, until: now + LOCK_MS };
        const locked = f.n >= MAX_FAILS ? f.until : (all.n >= MAX_FAILS_ALL ? all.until : 0);
        if (locked) {
            const retryAfter = Math.ceil((locked - now) / 1000);
            return res.status(429).set('Retry-After', String(retryAfter)).json({ code: 'locked', retryAfter, message: 'Login 15 minute ke liye band hai.' });
        }
        const given = req.body && typeof req.body.password === 'string' ? req.body.password : '';
        if (!same(given, password)) {
            f.n += 1; f.until = now + LOCK_MS; all.n += 1;
            fails.set(ip, f);
            const left = MAX_FAILS - f.n;
            if (left <= 0) return res.status(429).set('Retry-After', String(LOCK_MS / 1000)).json({ code: 'locked', retryAfter: LOCK_MS / 1000, message: 'Login 15 minute ke liye band hai.' });
            return res.status(401).json({ code: 'wrong_password', left, message: `Password ghalat hai. ${left} koshish baqi.` });
        }
        fails.delete(ip);
        const sid = crypto.randomBytes(18).toString('base64url'), exp = now + SESSION_MS;
        setCookie(res, `${sid}.${exp}.${mac('session', `${sid}.${exp}`)}`, SESSION_MS);
        res.json({ status: 'success', csrf: mac('csrf', sid) });
    }

    function logout(req, res) {
        const now = Date.now();
        for (const [k, exp] of loggedOut) if (exp <= now) loggedOut.delete(k);
        loggedOut.set(req.admin.sid, req.admin.exp);
        setCookie(res, '', 0);
        res.json({ status: 'success' });
    }

    return {
        enabled, missing, requireAdmin, login, logout,
        // URL mein number ki jagah: khud number wapas nahi nikal sakta.
        idOf: number => mac('user', number).slice(0, 12)
    };
}

module.exports = { createAuth, rateLimit, TRUSTED_PROXIES };
