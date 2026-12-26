// Jazbat: aik message jis mein chehre badalte rehte hain, fun wali pic par.
const { mishu } = require('../mishu');
const { bold, top, LINE } = require('../lib/design');
const { funPic } = require('../lib/brand');

const wait = ms => new Promise(r => setTimeout(r, ms));
const MOODS = {
    happy: ['😄', ['😃', '😄', '😁', '😎', '🥳', '😹', '🌞', '🌈'], 'Boss khush, duniya khush.'],
    heart: ['❤️', ['🖤', '💜', '💙', '💚', '💛', '💖', '💘', '❤️‍🔥'], 'Dil bara hai, jagah kam nahi.'],
    angry: ['😡', ['😐', '😒', '😤', '😠', '😡', '🤬', '🌋', '🔥'], 'Boss ko gussa mat dilao.'],
    sad: ['💔', ['🙂', '😕', '🥺', '😢', '😭', '💔', '🌧️', '😔'], 'Boss bhi insan hai.'],
    shy: ['🙈', ['😳', '😊', '😶', '🙈', '🙊', '😳', '🫣', '🙈'], 'Itna mat dekho.'],
    moon: ['🌙', ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘', '🌑', '🌕'], 'Raat Boss ki hai.'],
    confused: ['🤔', ['🤔', '😕', '😵', '🤷', '😵‍💫', '🤷‍♂️', '🧐', '🤔'], 'Samajh se bahar hai yeh.'],
    hot: ['🔥', ['🌤️', '☀️', '🥵', '🌶️', '🔥', '🌋', '🔥', '😎'], 'Boss ka andaz hi garam hai.'],
    nikal: ['🗿', ['🗿', '👀', '👉', '🚪', '🏃', '💨', '👋', '🗿'], 'Darwaza udhar hai. Pehli fursat mein.']
};
const card = (name, icon, ...lines) => `${top(bold(`${icon} ${name.toUpperCase()}`))}\n║\n${lines.map(l => `║ ${l}`).join('\n')}\n║\n${LINE}`;

for (const [name, [icon, faces, line]] of Object.entries(MOODS)) mishu({
    pattern: name, desc: line, category: 'fun', react: icon, own: true, filename: __filename
}, async (conn, mek, m, { from }) => {
    const image = { url: funPic };
    const sent = await conn.sendMessage(from, { image, caption: card(name, icon, faces[0]) }, { quoted: mek });
    for (let i = 1; i <= faces.length; i++) {
        await wait(650);
        const last = i === faces.length;
        await conn.sendMessage(from, { image, edit: sent.key, caption: last ? card(name, icon, faces.slice(-4).join(' '), `*${line}*`) : card(name, icon, faces.slice(Math.max(0, i - 3), i + 1).join(' ')) });
    }
});
