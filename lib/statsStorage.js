// stats ki files session repo se parhna aur likhna.
// githubSession.js ke helper fail hone par bhi null dete hain; yahan "file nahi hai"
// aur "GitHub fail hua" ka farq zaroori hai, warna purana data khali file se mit sakta hai.
const axios = require('axios');
const config = require('../config');

const REPO = config.GITHUB_REPO || process.env.GITHUB_REPO;
const BRANCH = config.GITHUB_BRANCH || process.env.GITHUB_BRANCH || 'main';
const api = axios.create({
    baseURL: 'https://api.github.com',
    timeout: 15000,
    headers: {
        Authorization: `token ${config.GITHUB_TOKEN || process.env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github.v3+json'
    }
});

const url = path => `/repos/${REPO}/contents/${path}`;
const decode = b64 => JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));

function fail(e, what) {
    const status = e.response && e.response.status;
    const err = new Error(`GitHub ${what}: ${status ? `HTTP ${status}` : (e.code || 'jawab nahi aya')}`);
    err.conflict = status === 409 || status === 422;
    return err;
}

async function read(path) {
    let res;
    try {
        res = await api.get(url(path), { params: { ref: BRANCH } });
        // 1 MB se bari file ka content Contents API khali bhejti hai.
        if (!res.data.content && res.data.size > 0) {
            const blob = await api.get(`/repos/${REPO}/git/blobs/${res.data.sha}`);
            return { data: decode(blob.data.content), sha: res.data.sha };
        }
    } catch (e) {
        if (e.response && e.response.status === 404) return { data: null, sha: null };
        throw fail(e, `${path} nahi parhi gayi`);
    }
    return { data: decode(res.data.content), sha: res.data.sha };
}

async function write(path, data, sha, message) {
    const body = { message, branch: BRANCH, content: Buffer.from(JSON.stringify(data)).toString('base64') };
    if (sha) body.sha = sha;
    try {
        const res = await api.put(url(path), body);
        return res.data.content.sha;
    } catch (e) {
        throw fail(e, `${path} save nahi hui`);
    }
}

// sessions.json ke purane numbers. Jis ne sirf code manga aur kabhi pair nahi kiya,
// us ka naam bhi wahan hota hai, is liye creds mein "registered" dekhte hain.
async function oldNumbers(isUnknown) {
    const { data } = await read('sessions.json');
    const todo = (Array.isArray(data) ? data : []).map(n => String(n).replace(/\D/g, '')).filter(n => n && isUnknown(n));
    const found = [];
    const worker = async () => {
        while (todo.length) {
            const n = todo.shift();
            const creds = (await read(`users/${n}/creds.json`)).data;
            if (creds && creds.registered) found.push(n);
        }
    };
    await Promise.all(Array.from({ length: 5 }, worker));
    return found;
}

module.exports = { read, write, oldNumbers };
