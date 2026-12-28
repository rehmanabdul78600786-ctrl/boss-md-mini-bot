// Duniya ki khabar: crypto, khana, zalzala, kitab. Sab muft aur baghair chabi wale mashhoor servers.
const { add, oops } = require('../lib/bossKit');
const { client } = require('../lib/qapi');

const get = async (url, params) => (await client.get(url, { params, timeout: 15000, headers: { 'user-agent': 'BossMD/1.0' } })).data;
const usd = x => (x >= 1 ? Number(x).toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(Number(Number(x).toPrecision(4))));
const COINS = { btc: 'bitcoin', eth: 'ethereum', bnb: 'binancecoin', sol: 'solana', xrp: 'ripple', doge: 'dogecoin', ada: 'cardano', usdt: 'tether', trx: 'tron', ton: 'the-open-network', shib: 'shiba-inu', ltc: 'litecoin' };
add('crypto', ['coinprice', 'bitcoin'], 'tools', 'Live crypto prices', '🪙', '', async ({ q, box }) => {
    const ids = q ? COINS[q.toLowerCase()] || q.toLowerCase().replace(/\s+/g, '-') : 'bitcoin,ethereum,binancecoin,solana,ripple,dogecoin';
    const list = await get('https://api.coingecko.com/api/v3/coins/markets', { vs_currency: 'usd', ids }); if (!list?.length) throw oops('🪙 Coin not found. Try btc, eth or the full name.');
    await box('🪙 CRYPTO', [...list.map(c => `${c.price_change_percentage_24h >= 0 ? '🟢' : '🔴'} *${c.name}*: $${usd(c.current_price)} (${Number(c.price_change_percentage_24h || 0).toFixed(1)}% in 24h)`), '', 'Prices only. This is not investment advice.']);
});
add('recipe', ['cook', 'khana'], 'tools', 'Recipe with ingredients', '🍳', 'biryani', async ({ q, send }) => {
    const x = (await get('https://www.themealdb.com/api/json/v1/1/search.php', { s: q }))?.meals?.[0]; if (!x) throw oops('🍳 No recipe found. Try the English name, like chicken or biryani.');
    const items = Array.from({ length: 20 }, (_, i) => [x[`strIngredient${i + 1}`], x[`strMeasure${i + 1}`]]).filter(([a]) => a?.trim()).map(([a, b]) => `• ${a}${b?.trim() ? `: ${b.trim()}` : ''}`);
    await send({ image: { url: x.strMealThumb }, caption: `🍳 *${x.strMeal}*\n🌍 ${x.strArea}, ${x.strCategory}\n\n${items.join('\n')}` });
    await send({ text: `👨‍🍳 *Method*\n\n${String(x.strInstructions).trim().slice(0, 3500)}` });
});
add('quake', ['earthquake', 'zalzala'], 'tools', 'Latest earthquakes in the world', '🌋', '', async ({ q, box }) => {
    let l = (await get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson'))?.features || []; if (q) l = l.filter(f => f.properties.place?.toLowerCase().includes(q.toLowerCase()));
    await box('🌋 EARTHQUAKES', l.length ? [...l.slice(0, 6).flatMap(f => [`*${f.properties.mag.toFixed(1)}* ${f.properties.place}`, `🕒 ${new Date(f.properties.time).toLocaleString('en-US', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} PKT`]), '', 'Last 24 hours, 4.5 and above. Source: USGS'] : ['No earthquake of 4.5 or more in the last 24 hours.', 'Source: USGS']);
});
add('book', ['kitab', 'findbook'], 'tools', 'Find a book', '📖', 'Harry Potter', async ({ q, send }) => {
    const b = (await get('https://openlibrary.org/search.json', { q, limit: 1, fields: 'title,author_name,first_publish_year,cover_i,key,number_of_pages_median' }))?.docs?.[0]; if (!b) throw oops('📖 No book found with that name.');
    const caption = `📖 *${b.title}*\n✍️ ${(b.author_name || ['Unknown']).slice(0, 3).join(', ')}\n📅 First published: ${b.first_publish_year || 'Unknown'}${b.number_of_pages_median ? `\n📄 About ${b.number_of_pages_median} pages` : ''}`;
    await (b.cover_i ? send({ image: { url: `https://covers.openlibrary.org/b/id/${b.cover_i}-L.jpg` }, caption }).catch(() => send({ text: caption })) : send({ text: caption }));
});
