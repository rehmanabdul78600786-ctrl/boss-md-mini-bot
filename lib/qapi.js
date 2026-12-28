// Shared client for the QADEER XTECH API + helpers used by the plugins.
// Base URL can be changed without touching code: QADEER_API_URL=https://...
const http = require('http');
const https = require('https');
const axios = require('axios');
const FormData = require('form-data');

const BASE = (process.env.QADEER_API_URL || 'https://qadeerxd-apis.onrender.com').replace(/\/+$/, '');
const client = axios.create({
  timeout: 30000,
  httpAgent: new http.Agent({ keepAlive: true }),
  httpsAgent: new https.Agent({ keepAlive: true }),
});

// Returns the innermost `result`; throws when the API reports a failure.
async function qapi(path, params = {}, options = {}) {
  const { data } = await client.request({ url: BASE + path, params, ...options });
  let out = data;
  while (out && typeof out === 'object' && !Array.isArray(out)) {
    if (out.status === false || out.success === false) throw new Error(out.message || out.error || 'API failed');
    if (out.result === undefined || out.result === null) break;
    out = out.result;
  }
  if (out === undefined || out === null || out === '') throw new Error('Empty API response');
  return out;
}

// Run providers in order, return the first truthy answer.
async function firstOf(...providers) {
  const errors = [];
  for (const run of providers) {
    try {
      const value = await run();
      if (value && !(Array.isArray(value) && !value.length)) return value;
      errors.push('empty');
    } catch (e) {
      errors.push(e.response?.status || e.message);
    }
  }
  throw new Error('Sab servers fail: ' + errors.join(', '));
}

// Links to web pages, not to a media file.
const PAGE = /^https?:\/\/((www|m|music|open|web)\.)?(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com|fb\.watch|twitter\.com|x\.com|open\.spotify\.com|spotify\.com|pinterest\.com|pin\.it|capcut\.com|mediafire\.com\/file)(\/|$)/i;
const isUrl = v => typeof v === 'string' && /^https?:\/\//i.test(v);
const SKIP = /thumb|cover|avatar|source|youtube|profile|author|creator|poster|icon|page|original/i;
const KEYS = {
  video: ['no_watermark', 'hd', 'video_hd', 'hdplay', 'play', 'sd', 'video_sd', 'video', 'videoUrl', 'downloadUrl', 'download_url', 'download', 'dl_link', 'link', 'url'],
  audio: ['downloadUrl', 'download_url', 'download', 'audio', 'audioUrl', 'mp3', 'dl_link', 'link', 'url'],
  image: ['image_url', 'imageUrl', 'image', 'download_url', 'downloadUrl', 'url'],
  file: ['downloadUrl', 'download_url', 'dl_link', 'direct_link', 'directLink', 'download', 'link', 'url'],
};

// Find a direct media link in differently shaped responses.
function pickUrl(node, kind = 'video', depth = 0) {
  if (isUrl(node)) return PAGE.test(node) ? null : node;
  if (!node || typeof node !== 'object' || depth > 5) return null;
  if (Array.isArray(node)) {
    const typed = node.find(x => x && typeof x === 'object' && String(x.kind || x.type || '').toLowerCase().includes(kind));
    for (const item of typed ? [typed, ...node] : node) {
      const hit = pickUrl(item, kind, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of KEYS[kind]) if (isUrl(node[key]) && !PAGE.test(node[key])) return node[key];
  for (const [key, value] of Object.entries(node)) {
    if (value && typeof value === 'object' && !SKIP.test(key)) {
      const hit = pickUrl(value, kind, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

const mediaFrom = (path, params, kind) => async () => pickUrl(await qapi(path, params), kind);

// Gaane ke servers. Zinda wale pehle; qadeerxd aksar soya ya band hota hai, is liye baad mein aur kam intezar.
const DC = 'https://apis.davidcyriltech.my.id';
const quick = (path, params, kind) => async () => pickUrl(await qapi(path, params, { timeout: 20000 }), kind);
const audioSources = url => [
  async () => pickUrl((await client.get(`${DC}/download/ytmp3`, { params: { url }, timeout: 30000 })).data?.result, 'audio'),
  async () => (await client.get('https://arslan-apis.vercel.app/download/ytmp3', { params: { url }, timeout: 30000 })).data?.result?.download?.url,
  quick('/downloader/ytmp3', { url }, 'audio'),
  quick('/media/ytmp3', { url }, 'audio'),
  quick('/downloader/ytmp3v1', { url }, 'audio'),
  async () => (await client.get('https://yt-dl.officialhectormanuel.workers.dev/', { params: { url }, timeout: 20000 })).data?.audio,
];
const ytAudio = url => firstOf(...audioSources(url));

const ytVideo = (url, quality = 360) => firstOf(
  async () => pickUrl((await client.get(`${DC}/download/ytmp4`, { params: { url }, timeout: 30000 })).data?.result, 'video'),
  quick('/downloader/ytmp4', { url, quality }, 'video'),
  quick('/downloader/ytmp4v1', { url }, 'video'),
  quick('/media/ytmp4', { url }, 'video'),
);

// Upload a buffer and get a public link (needed by image/audio URL endpoints).
async function uploadBuffer(buffer, filename = 'file.jpg') {
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', buffer, { filename });
  const { data } = await client.post('https://catbox.moe/user/api.php', form, { headers: form.getHeaders() });
  if (!isUrl(data)) throw new Error('Upload fail ho gaya');
  return data.trim();
}

// Anime reaction gif: new API first, old waifu.pics second. Keeps axios' {data:{url}} shape.
async function reactionGif(oldUrl) {
  const type = oldUrl.split('/').pop();
  const url = await firstOf(
    mediaFrom(`/fun/waifu/${type}`, {}, 'image'),
    async () => (await client.get(oldUrl, { timeout: 15000 })).data?.url,
  );
  return { data: { url } };
}

module.exports = { BASE, client, qapi, firstOf, pickUrl, mediaFrom, ytAudio, audioSources, ytVideo, uploadBuffer, reactionGif, isUrl };
