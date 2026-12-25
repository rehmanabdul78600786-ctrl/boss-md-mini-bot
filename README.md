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
| `PREFIX` | `.` | optional |
| `MODE` | `public` | optional |
| `GEMINI_API_KEY` | for `.ai` | optional |

4. **Get your session** from the pairing site → **https://boss-md-pairing.onrender.com**, or run it yourself: `npm install && npm start`, open the server URL, enter your number, and link with the pairing code.

## 🧩 Commands

Type `.menu` on WhatsApp to see every command, grouped by category.

## ⚙️ Config

All settings live in [`config.js`](config.js) and can be overridden with environment variables.

---

<p align="center">
  Made with ❤️ by <b>Abdul Rehman</b> — Gujrat, Pakistan<br>
  <sub>Base engine credit: original Mini-bot template, rebuilt and extended for BOSS MD MINI.</sub>
</p>
