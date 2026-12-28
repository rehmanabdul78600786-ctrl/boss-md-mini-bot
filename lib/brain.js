// AI ka dimagh: kai raaste, aik band ho to agla. Chabi (key) ho to woh pehle, warna muft wale.
const config = require('../config');
const { client, qapi } = require('./qapi');

const NAME = String(config.BOT_NAME || 'BOSS MD').normalize('NFKD').replace(/[^\w -]/g, '').trim() || 'BOSS MD';
const SYSTEM = `You are ${NAME}, the WhatsApp assistant of Abdul Rehman. Reply briefly and clearly, in the language the user writes in (Roman Urdu if they write Roman Urdu).`;
const words = (r, d = 0) => (typeof r === 'string' ? r.trim() : r && typeof r === 'object' && d < 3 ? ['result', 'response', 'answer', 'text', 'reply', 'message', 'content', 'output'].map(k => words(r[k], d + 1)).find(Boolean) : '') || '';
const G = process.env.GROQ_API_KEY, M = process.env.GEMINI_API_KEY;
const WAYS = [
    ...(G ? [async (q, s) => (await client.post('https://api.groq.com/openai/v1/chat/completions', { model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b', messages: [{ role: 'system', content: s }, { role: 'user', content: q }] }, { headers: { Authorization: `Bearer ${G}` }, timeout: 40000 })).data?.choices?.[0]?.message?.content] : []),
    ...(M ? [async (q, s) => (await client.post(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'}:generateContent`, { systemInstruction: { parts: [{ text: s }] }, contents: [{ parts: [{ text: q }] }] }, { headers: { 'x-goog-api-key': M }, timeout: 40000 })).data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('')] : []),
    async (q, s) => { const { data } = await client.post('https://apis.davidcyriltech.my.id/ai/deepseek-v3', { text: q, systemPrompt: s }, { timeout: 40000 }); return data?.success === false ? '' : words(data?.result); },
    async (q, s) => words(await qapi('/ai/gpt', { prompt: q, system: s }, { timeout: 20000 })),
    async (q, s) => (await client.get(`https://text.pollinations.ai/${encodeURIComponent(q.slice(0, 3000))}`, { params: { system: s }, timeout: 45000, responseType: 'text' })).data
];
/** Sawal bhejo, likhai lo. Sab band hon to null. */
async function think(q, system = SYSTEM) {
    const errors = [];
    for (const [i, way] of WAYS.entries()) try {
        const a = String(await way(q, system) || '').trim();
        if (a && !/^\s*<(!doctype|html)/i.test(a)) return a;
        errors.push(`${i + 1}: khali`);
    } catch (e) { errors.push(`${i + 1}: ${e.response?.status || e.message}`); }
    console.error('[AI] sab band:', errors.join(' | '));
    return null;
}
module.exports = { think, SYSTEM };
