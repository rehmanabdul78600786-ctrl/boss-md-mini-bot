const express = require('express');
const app = express();
const port = process.env.PORT || 8000;
const bodyParser = require('body-parser');
const cors = require('cors');
const config = require('./config');
const { TRUSTED_PROXIES } = require('./lib/security');

app.disable('x-powered-by');
app.set('trust proxy', TRUSTED_PROXIES);

// Sirf apni sites pairing ke raste browser se bula sakti hain. /admin ke liye CORS bilkul nahi.
const origins = [config.WEBSITE, config.PAIR_SITE, ...String(process.env.ALLOWED_ORIGINS || '').split(',')]
    .map(s => { try { return new URL(String(s).trim()).origin; } catch (_) { return null; } })
    .filter(Boolean);
app.use(['/code', '/force-code', '/pair-status', '/ping'], cors({ origin: origins, methods: ['GET'] }));

app.use(bodyParser.json({ limit: '100kb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '100kb' }));

const pairRouter = require('./main');
app.use('/', pairRouter);

app.listen(port, () => {
    console.log(`🚀 Server running on port ${port}`);
});

module.exports = app;
