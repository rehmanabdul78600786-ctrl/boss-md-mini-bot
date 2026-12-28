// .botinfo: bot ka poora haal. Server ki andar ki baatein aur panel ka link sirf Boss ko.
const { mishu } = require('../mishu');
const config = require('../config');
const { bossBox } = require('../lib/design');
const { botInfo } = require('../lib/botInfo');

const P = config.PREFIX || '.', digits = s => String(s || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const span = s => [[Math.floor(s / 86400), 'd'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'm']].filter(([n], i, a) => n || (i === 2 && !a[0][0] && !a[1][0])).map(x => x.join('')).join(' ');
const bar = p => { const n = Math.max(0, Math.min(10, Math.round(p * 10))); return `${'▰'.repeat(n)}${'▱'.repeat(10 - n)}`; };

mishu({ pattern: 'botinfo', alias: ['info', 'about', 'sysinfo'], desc: 'Full details of the bot', category: 'main', react: '📊', own: true, filename: __filename }, async (conn, mek, m, { from, sender, senderNumber, botNumber, isMe }) => {
    const bosses = [].concat(config.OWNER_NUMBER).map(digits), boss = [senderNumber, sender].some(x => bosses.includes(digits(x))) || (isMe && bosses.includes(digits(botNumber)));
    const sentAt = Number(mek.messageTimestamp?.low ?? mek.messageTimestamp) * 1000, i = await botInfo(), u = i.usage, g = n => i.commands.groups.find(x => x.name === n)?.n || 0;
    const delay = sentAt ? Math.max(0, Date.now() - sentAt) : 0;
    const lines = [
        '🟢 *Online*', `⏱️ Up: ${span(process.uptime())}`, ...(delay && delay < 60000 ? [`⚡ Reply in ${(delay / 1000).toFixed(1)}s`] : []), `👑 Owner: ${i.owner}`, '',
        `🧩 *${i.commands.total} commands*`, `📥 Download ${g('download')}   👥 Group ${g('group')}`, `🤖 AI ${g('ai')}   🎧 Audio ${g('audio')}   🖼️ Photo ${g('media')}`, `🛠️ Tools ${g('tools')}   🎮 Fun ${g('fun')}`
    ];
    if (boss) lines.push('',
        `📊 *Today: ${u.today.n} commands*`, `❌ Failed: ${u.today.bad}   👥 In groups: ${u.today.group}`, ...(u.top.length ? [`🔥 Top: ${u.top.slice(0, 3).map(t => `${P}${t.name} (${t.n})`).join(', ')}`] : []), ...(u.failing.length ? [`⚠️ Failing: ${u.failing.slice(0, 3).map(t => `${P}${t.name} (${t.bad})`).join(', ')}`] : []), '',
        `💾 Memory ${bar(i.memory / i.memoryLimit)} ${i.memory}/${i.memoryLimit} MB`, `🏷️ Version: ${i.version.running || 'local'}${i.version.old ? ` (new one ready: ${i.version.latest})` : ''}`, ...(i.version.old ? ['👉 Open Render and deploy the latest commit.'] : []), '',
        '🌐 *Full details*', `${i.site}/admin#/bot`);
    else lines.push('', '🌐 *Get your own bot*', i.site);
    await conn.sendMessage(from, { text: bossBox('📊 BOT INFO', lines) }, { quoted: mek });
});
