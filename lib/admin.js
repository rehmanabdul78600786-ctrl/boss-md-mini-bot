// BOSS CONTROL: /admin ka page aur us ki API
const express = require('express');
const path = require('path');

const PUBLIC = path.join(__dirname, '..', 'public', 'admin');
const CSP = [
    "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' data:",
    "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"
].join('; ');

function createAdminRouter({ auth, stats, disconnect, info }) {
    const router = express.Router();
    router.use((req, res, next) => {
        res.set({
            'Content-Security-Policy': CSP, 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow'
        });
        next();
    });

    const api = express.Router();
    api.post('/login', auth.login);
    api.use(auth.requireAdmin);
    api.get('/session', (req, res) => res.json({ csrf: req.admin.csrf }));
    api.post('/logout', auth.logout);

    const server = () => ({ now: Date.now(), startedAt: Math.round(Date.now() - process.uptime() * 1000), memory: process.memoryUsage().rss, ...stats.health() });

    // Users ka data sirf tab jata hai jab kuch badla ho; phone ka data bachta hai.
    api.get('/state', (req, res) => {
        const version = stats.version();
        const body = { version, server: server() };
        if (req.query.v !== version) Object.assign(body, stats.snapshot(auth.idOf));
        res.json(body);
    });

    api.post('/users/:id/disconnect', async (req, res) => {
        const number = stats.findById(req.params.id, auth.idOf);
        if (!number) return res.status(404).json({ message: 'Yeh user nahi mila.' });
        try {
            await disconnect(number);
            res.json({ status: 'success' });
        } catch (e) {
            stats.noteError(`Disconnect: ${e.message}`);
            res.status(502).json({ message: 'Bot band ho gaya, lekin GitHub se session delete nahi hua. Dobara koshish karein.' });
        }
    });
    // Bot page: commands ki ginti, nakamiyan, version. Bahar ke servers sirf button dabane par dekhe jate hain.
    const safe = fn => async (req, res) => { try { res.json(await fn()); } catch (e) { stats.noteError(`Bot page: ${e.message}`); res.status(500).json({ message: 'Bot ki maloomat nahi mili. Dobara koshish karein.' }); } };
    api.get('/bot', safe(() => info.botInfo()));
    api.post('/check', safe(() => info.checkServices()));
    api.use((req, res) => res.status(404).json({ message: 'Nahi mila.' }));
    router.use('/api', api);

    router.get('/', (req, res) => {
        res.set('Cache-Control', 'no-cache');
        if (!auth.enabled) return res.status(503).sendFile(path.join(PUBLIC, 'disabled.html'));
        res.sendFile(path.join(PUBLIC, 'index.html'));
    });
    router.get('/gsap.js', (req, res) => res.sendFile(require.resolve('gsap/dist/gsap.min.js'), { maxAge: '7d' }));
    router.use(express.static(PUBLIC, { index: false, redirect: false, cacheControl: true, maxAge: 0 }));
    return router;
}

module.exports = { createAdminRouter };
