<h1 align="center">👑 BOSS MD MINI</h1>

<p align="center">
  A fast, multi-device WhatsApp bot — built and owned by <b>Abdul Rehman</b>.
</p>

<p align="center">
  <a href="https://boss-abdul-rehman.vercel.app">🌐 Website</a> •
  <a href="https://whatsapp.com/channel/0029VbC210i2P59dHYVlXW1K">📢 Channel</a> •
  <a href="https://chat.whatsapp.com/BVsM31RAp4QBXZCd8SEiIN">👥 Group</a> •
  <a href="https://boss-md-pairing.onrender.com">🔗 Get Session</a> •
  <a href="https://wa.me/923076411099">💬 Owner</a>
</p>

---

## ✨ What it does

- ⚡ **Ultra-fast** — plugin engine loads every command once and answers instantly.
- 🔐 **GitHub session** — your login is stored safely in your own private repo.
- 🧰 **Built-in toolkit** — `weather`, `pray`, `qr`, `trt`, `wiki`, `define`, `github`, `rate`, `quote`, `ss` (same engine as the [Boss tools site](https://abdul-rehman-tools.vercel.app)).
- 🎬 **Downloaders** — songs, videos and social media.
- 🛡️ **Protection** — anti-delete, anti-call, anti-link, anti-bad-word.
- 👁️ **Automation** — auto status view/react, always online, presence control.
- 👋 On connect it greets you, follows the owner channel, joins the owner group, and notifies the owner.
- 🎨 One consistent **BOSS MD MINI** message design across every plugin.

## 🚀 Deploy

1. **Fork** this repo.
2. Create a **classic GitHub token** with `repo` scope, and an empty **session repo**.
3. Set these environment variables:

| Variable | Example | Needed |
|---|---|---|
| `GITHUB_TOKEN` | `ghp_xxx` | ✅ |
| `GITHUB_REPO` | `your-name/session` | ✅ |
| `OWNER_NUMBER` | `923076411099` | ✅ |
| `ADMIN_PASSWORD` | kam az kam 10 harf | dashboard ke liye |
| `SESSION_SECRET` | kam az kam 32 harf ka random text | dashboard ke liye |
| `ALLOWED_ORIGINS` | `https://meri-site.com` | optional |
| `PREFIX` | `.` | optional |
| `MODE` | `public` | optional |
| `GEMINI_API_KEY` | for `.ai` | optional |

4. **Get your session** from the pairing site → **https://boss-md-pairing.onrender.com**, or run it yourself: `npm install && npm start`, open the server URL, enter your number, and link with the pairing code.

## BOSS CONTROL (admin dashboard)

Pata: `https://<aap-ki-site>/admin`. Kitne log jure, kaun online hai, aaj kaun aya aur kaun gaya.

- `ADMIN_PASSWORD` aur `SESSION_SECRET` dono set na hon to dashboard band rehta hai. Pairing aur bot chalte rehte hain. Dono sirf Render ke **Environment** tab mein likhein, code ya chat mein nahi. Password badalne se purane login khatam ho jate hain.
- `GITHUB_REPO` **private** repo hona chahiye: us mein WhatsApp sessions aur users ke number hote hain.
- History session repo ki `stats/users.json` aur `stats/events.json` (aakhri 1000) mein jati hai. 60 second mein aik dafa aur server band hote waqt save hoti hai. Server achanak crash ho to aakhri 60 second ki history ja sakti hai.
- Purane users ki join tareekh "Maloom nahi" rehti hai. Hamare server ke restart ko kisi user ka ana jana nahi gina jata.
- Ref link: `https://<aap-ki-site>/?ref=ali`.
- Admin login zaroori: `/users`, `/active`, `/status`, `/check-session`, `/react`, `/auto-react`, `/auto-vote`, `/auto-react-vote`, `/channel-react*`. `/disconnect` aur `/force-reset` ab sirf POST hain, admin login aur CSRF token ke sath.
- Khule raste: `/`, `/ping`, aur rate limit ke sath `/code`, `/force-code`, `/pair-status`.

Test: `npm install && npm test` (GitHub aur WhatsApp naqli hote hain, asli account par kuch nahi jata).

## 🧩 Commands

Type `.menu` on WhatsApp to see every command, grouped by category.

## ⚙️ Config

All settings live in [`config.js`](config.js) and can be overridden with environment variables.

---

<p align="center">
  Made with ❤️ by <b>Abdul Rehman</b> — Gujrat, Pakistan<br>
  <sub>Base engine credit: original Mini-bot template, rebuilt and extended for BOSS MD MINI.</sub>
</p>
