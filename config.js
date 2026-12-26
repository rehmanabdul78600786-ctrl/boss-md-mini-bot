// ═══════════════════════════════════════════════════════════════════════════
// ██████╗  ██████╗ ███████╗███████╗    ███╗   ███╗██████╗     ███╗   ███╗██╗███╗   ██╗██╗
// ██╔══██╗██╔═══██╗██╔════╝██╔════╝    ████╗ ████║██╔══██╗    ████╗ ████║██║████╗  ██║██║
// ██████╔╝██║   ██║███████╗███████╗    ██╔████╔██║██║  ██║    ██╔████╔██║██║██╔██╗ ██║██║
// ██╔══██╗██║   ██║╚════██║╚════██║    ██║╚██╔╝██║██║  ██║    ██║╚██╔╝██║██║██║╚██╗██║██║
// ██████╔╝╚██████╔╝███████║███████║    ██║ ╚═╝ ██║██████╔╝    ██║ ╚═╝ ██║██║██║ ╚████║██║
// ╚═════╝  ╚═════╝ ╚══════╝╚══════╝    ╚═╝     ╚═╝╚═════╝     ╚═╝     ╚═╝╚═╝╚═╝  ╚═══╝╚═╝
// ═══════════════════════════════════════════════════════════════════════════
//                 BOSS MD MINI  •  Owner: Abdul Rehman  (Gujrat, Pakistan)
//                 Website: https://boss-abdul-rehman.vercel.app
// ═══════════════════════════════════════════════════════════════════════════

const fs = require('fs');
try { if (fs.existsSync('.env')) require('dotenv').config({ path: '.env' }); } catch (_) {}

// small helpers so string env vars like "true"/"false" stay simple strings
const env = (k, d) => (process.env[k] !== undefined ? process.env[k] : d);

// Aap ki pics assets/pics/ mein hain (lib/brand.js dekhein)
// Menu ke sath bajne wale gaane (mp3 links, comma se alag)
const MENU_SONGS = String(process.env.MENU_SONGS || ['p314az', 'mx2x8j', 'vu1pse', 'p316az', '5v6e10'].map(x => `https://files.catbox.moe/${x}.mp3`).join(',')).split(',').map(s => s.trim()).filter(Boolean);
const BOSS_PIC = require('path').join(__dirname, 'assets', 'pics', 'plugin.jpg');

module.exports = {
    MENU_SONGS,
    LIVE_ANIMATION: String(process.env.LIVE_ANIMATION || 'true').toLowerCase(), // 'false' = seedhe jawab

    // ═══════════════════════════════════════════
    //  🔐 SESSION & STORAGE
    // ═══════════════════════════════════════════
    SESSION_ID:   env('SESSION_ID', 'BOSS-MD-MINI'),
    GITHUB_TOKEN: env('GITHUB_TOKEN', ''),               // classic token with "repo" scope
    GITHUB_REPO:  env('GITHUB_REPO', ''),                // username/session-repo
    GITHUB_BRANCH:env('GITHUB_BRANCH', 'main'),
    MONGODB_URI:  env('MONGODB_URI', ''),

    // ═══════════════════════════════════════════
    //  🤖 BOT IDENTITY
    // ═══════════════════════════════════════════
    BOT_NAME:    env('BOT_NAME', 'BOSS MD MINI'),
    OWNER_NAME:  env('OWNER_NAME', 'Abdul Rehman'),
    OWNER_NUMBER: env('OWNER_NUMBER', '923076411099').split(','),
    OWNER_LINK:  env('OWNER_LINK', 'https://wa.me/923076411099'),
    DEV:         env('DEV', 'Abdul Rehman'),
    DESCRIPTION: env('DESCRIPTION', 'BOSS MD MINI — a fast multi-device WhatsApp bot by Abdul Rehman.'),
    BOT_FOOTER:  env('BOT_FOOTER', '© ʙᴏss ᴍᴅ ᴍɪɴɪ • ᴀʙᴅᴜʟ ʀᴇʜᴍᴀɴ'),
    WEBSITE:     env('WEBSITE', 'https://boss-abdul-rehman.vercel.app'),
    PAIR_SITE:   env('PAIR_SITE', 'https://boss-md-pairing.onrender.com'),
    EMAIL:       env('EMAIL', 'bossmd9b@gmail.com'),

    PREFIX:      env('PREFIX', '.'),
    MODE:        env('MODE', env('WORK_TYPE', 'public')),
    WORK_TYPE:   env('WORK_TYPE', 'public'),

    IMAGE_PATH:    env('IMAGE_PATH', require('path').join(__dirname, 'assets', 'connect.jpg')),
    MENU_IMAGE_URL:env('MENU_IMAGE_URL', BOSS_PIC),
    PAIR_IMAGE:    env('PAIR_IMAGE', BOSS_PIC),
    WELCOME_IMAGE: env('WELCOME_IMAGE', require('path').join(__dirname, 'assets', 'connect.jpg')),
    GOODBYE_IMAGE: env('GOODBYE_IMAGE', BOSS_PIC),

    // ═══════════════════════════════════════════
    //  📢 OWNER CHANNEL & GROUP  (auto follow + auto join on connect)
    // ═══════════════════════════════════════════
    // Channel: https://whatsapp.com/channel/0029VbC210i2P59dHYVlXW1K
    CHANNEL_INVITE: env('CHANNEL_INVITE', '0029VbC210i2P59dHYVlXW1K'),
    CHANNEL_LINK:   env('CHANNEL_LINK', 'https://whatsapp.com/channel/0029VbC210i2P59dHYVlXW1K'),
    CHANNEL_JID:    env('CHANNEL_JID', ''),           // filled automatically from the invite
    CHANNEL_IDS: (env('CHANNEL_IDS', '') ? env('CHANNEL_IDS', '').split(',') : []),

    // Group: https://chat.whatsapp.com/BVsM31RAp4QBXZCd8SEiIN
    GROUP_INVITE: env('GROUP_INVITE', 'BVsM31RAp4QBXZCd8SEiIN'),
    GROUP_LINK:   env('GROUP_LINK', 'https://chat.whatsapp.com/BVsM31RAp4QBXZCd8SEiIN'),

    AUTO_FOLLOW_CHANNEL: env('AUTO_FOLLOW_CHANNEL', 'true'),
    AUTO_JOIN_GROUP:     env('AUTO_JOIN_GROUP', 'true'),
    NOTIFY_OWNER:        env('NOTIFY_OWNER', 'true'),   // send connect info to owner

    REACT_EMOJIS: [
        "🤍","🥰","🪸","🖤","💜","💙","💚","💛","🧡","❤️",
        "💝","⚜️","〽️","🍫","🔥","👑","💯","😍","💖","✨","🎉","🦋","🌊","⚡"
    ],

    // ═══════════════════════════════════════════
    //  👁️ STATUS AUTOMATION
    // ═══════════════════════════════════════════
    AUTO_STATUS_SEEN:  env('AUTO_STATUS_SEEN', 'true'),
    AUTO_STATUS_REACT: env('AUTO_STATUS_REACT', 'true'),
    AUTO_STATUS_EMOJIS: ['❤️','🔥','👑','💯','😍','💖','✨','🦋','⚡'],
    AUTO_STATUS_REPLY: env('AUTO_STATUS_REPLY', 'false'),
    AUTO_STATUS_MSG:   env('AUTO_STATUS_MSG', '👑 Nice status! — BOSS MD MINI'),

    // ═══════════════════════════════════════════
    //  💬 PRESENCE & CHAT
    // ═══════════════════════════════════════════
    READ_MESSAGE:   env('READ_MESSAGE', 'false'),
    AUTO_TYPING:    env('AUTO_TYPING', 'false'),
    AUTO_RECORDING: env('AUTO_RECORDING', 'false'),
    BOT_ONLINE:     env('BOT_ONLINE', 'true'),
    ALWAYS_ONLINE:  env('ALWAYS_ONLINE', 'true'),
    AUTO_ONLINE:    env('AUTO_ONLINE', 'true'),
    KEEP_ONLINE:    env('KEEP_ONLINE', 'true'),
    PRESENCE_CONTROL: env('PRESENCE_CONTROL', 'true'),

    // ═══════════════════════════════════════════
    //  ⚡ REACTIONS
    // ═══════════════════════════════════════════
    AUTO_REACT:    env('AUTO_REACT', 'false'),
    CUSTOM_REACT:  env('CUSTOM_REACT', 'false'),
    CUSTOM_REACT_EMOJIS: env('CUSTOM_REACT_EMOJIS', '👑,🔥,💯,🦋,⚡,😍,💖,✨'),
    HEART_REACT:   env('HEART_REACT', 'false'),
    OWNER_REACT:   env('OWNER_REACT', 'true'),

    // ═══════════════════════════════════════════
    //  🛡️ PROTECTION
    // ═══════════════════════════════════════════
    ANTIDELETE:         env('ANTIDELETE', 'false'),
    ANTIDELETE_NOTIFY:  env('ANTIDELETE_NOTIFY', 'true'),
    ANTIDELETE_FORWARD: env('ANTIDELETE_FORWARD', 'true'),
    FORWARD_DELETED:    env('FORWARD_DELETED', 'true'),
    ANTI_CALL:  env('ANTI_CALL', 'false'),
    REJECT_MSG: env('REJECT_MSG', '📵 Call rejected automatically. BOSS MD MINI does not take calls.'),
    ANTI_LINK:  env('ANTI_LINK', 'false'),
    ANTI_BAD_WORD: env('ANTI_BAD_WORD', 'false'),

    // ═══════════════════════════════════════════
    //  👋 GROUP WELCOME / GOODBYE
    // ═══════════════════════════════════════════
    GROUP_WELCOME:  env('GROUP_WELCOME', 'false'),
    WELCOME_ENABLE: env('WELCOME_ENABLE', 'false'),
    WELCOME_MESSAGE:env('WELCOME_MESSAGE', 'Welcome to the group! 👑'),
    WELCOME_MSG:    env('WELCOME_MSG', 'Welcome to the group! 👑'),
    GROUP_GOODBYE:  env('GROUP_GOODBYE', 'false'),
    GOODBYE_ENABLE: env('GOODBYE_ENABLE', 'false'),
    GOODBYE_MESSAGE:env('GOODBYE_MESSAGE', 'Goodbye! 👋'),
    GOODBYE_MSG:    env('GOODBYE_MSG', 'Goodbye! 👋'),

    // ═══════════════════════════════════════════
    //  🧩 EXTRAS
    // ═══════════════════════════════════════════
    AUTO_REPLY:   env('AUTO_REPLY', 'false'),
    AUTO_STICKER: env('AUTO_STICKER', 'false'),
    AUTO_VOICE:   env('AUTO_VOICE', 'false'),
    SEND_UNKNOWN_COMMAND: env('SEND_UNKNOWN_COMMAND', 'false'),
    DEBUG: env('DEBUG', 'false'),

    // optional AI keys for the .ai / .gpt commands (leave blank to use free fallback)
    GEMINI_API_KEY: env('GEMINI_API_KEY', ''),
    GROQ_API_KEY:   env('GROQ_API_KEY', ''),
};
