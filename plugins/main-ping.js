const { mishu } = require('../mishu');
const { pic } = require('../lib/brand');

// Pic aik hi dafa upload hoti hai (main.js ka mediaCache), har qadam par sirf likhai badalti hai.
// ms asli hai: message WhatsApp tak jane aur wapas khabar aane ka waqt.
const box = lines => `╭────────────────────◇
│ 👑 𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜 👑
│  ✿━━━━━━━━━━━━━━━✿
${lines.map(l => `│  ✿ ${l}`).join('\n')}
╰────────────────────○`;
const STATUS = ['🔥 ᴛᴇꜱᴛɪɴɢ...', '⚡ ᴍᴇᴀꜱᴜʀɪɴɢ...', '✨ ᴄᴀʟᴄᴜʟᴀᴛɪɴɢ...', '🔎 ᴀɴᴀʟʏᴢɪɴɢ...', '💫 ᴘʀᴏᴄᴇꜱꜱɪɴɢ...'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const grade = ms => ms < 300 ? '🚀 𝗨𝗟𝗧𝗥𝗔 𝗙𝗔𝗦𝗧 ✨' : ms < 700 ? '⚡ 𝗘𝗫𝗖𝗘𝗟𝗟𝗘𝗡𝗧 💖' : ms < 1500 ? '🔄 𝗚𝗢𝗢𝗗 🔥' : '📶 𝗔𝗩𝗘𝗥𝗔𝗚𝗘';

const run = steps => async (conn, mek, m, { from }) => {
    const image = { url: pic() }, start = Date.now(), times = [];
    const msg = await conn.sendMessage(from, { image, caption: `${box(['⏳ ᴛɪᴍᴇ: 0s', '⚡ ᴍꜱ: 0ms', '🔁 ᴛᴇꜱᴛɪɴɢ...'])}\n\n👑 𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜 👑` }, { quoted: mek });
    const edit = async caption => { const t = Date.now(); await conn.sendMessage(from, { image, caption, edit: msg.key }); return Date.now() - t; };
    for (let i = 0; i < steps; i++) {
        await wait(1000);
        const done = i / steps, ms = times.length ? times[times.length - 1] : 0;
        times.push(await edit(`${box([`⏳ ᴛɪᴍᴇ: ${Math.round((Date.now() - start) / 1000)}s`, `⚡ ᴍꜱ: ${ms ? `${ms}ms` : '...'}`, STATUS[i % STATUS.length]])}\n\n${done < 0.35 ? '💖 𝗚𝗶𝘃𝗲 𝗺𝗲 𝗮 𝗺𝗼𝗺𝗲𝗻𝘁... ✨' : done < 0.7 ? '✨ 𝗔𝗹𝗺𝗼𝘀𝘁 𝘁𝗵𝗲𝗿𝗲... 🔥' : '🌟 𝗝𝘂𝘀𝘁 𝗮 𝗳𝗲𝘄 𝘀𝗲𝗰𝗼𝗻𝗱𝘀... 👑'}\n\n👑 𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜 👑`));
    }
    await wait(1000);
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length), best = Math.min(...times);
    await edit(`${box([`⏳ ᴛᴏᴛᴀʟ ᴛɪᴍᴇ: ${Math.round((Date.now() - start) / 1000)}s`, `⚡ ʙᴇꜱᴛ ᴍꜱ: ${best}ms`, `📊 ᴀᴠɢ ᴍꜱ: ${avg}ms`, grade(avg)])}\n\n🔥 𝗕𝗼𝘁 𝗶𝘀 ${grade(avg)}\n💫 𝗧𝗵𝗮𝗻𝗸 𝘆𝗼𝘂 𝗳𝗼𝗿 𝘁𝗲𝘀𝘁𝗶𝗻𝗴! ✨\n\n👑 𝗕𝗢𝗦𝗦 𝗠𝗗 𝗠𝗜𝗡𝗜 👑\n\n📍 ᴜꜱᴇ .ᴍᴇɴᴜ ꜰᴏʀ ᴄᴏᴍᴍᴀɴᴅꜱ 💕`);
};
const add = (pattern, alias, desc, steps) => mishu({ pattern, alias, desc, category: 'main', own: true, react: '👑', filename: __filename }, run(steps));
add('ping', ['speed', 'pong', 'test', 'latency', 'check'], 'Bot ki raftaar', 6);
add('ping2', ['test2', 'speed2', 'check2'], 'Bot ki raftaar, 10 second', 10);
add('ping3', ['fast', 'speed3', 'quick'], 'Bot ki raftaar, 3 second', 3);
