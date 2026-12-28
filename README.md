<div align="center">

<img src="assets/banner.svg" width="100%" alt="BOSS MD MINI, WhatsApp bot by Abdul Rehman">

<h1>BOSS MD MINI</h1>

**WhatsApp ka tez multi-device bot: 319 commands, apni pairing site aur live admin dashboard.**

<a href="https://render.com/deploy?repo=https://github.com/rehmanabdul78600786-ctrl/boss-md-mini-bot"><img src="https://img.shields.io/badge/Deploy_to_Render-e0ae55?style=for-the-badge&logo=render&logoColor=black" alt="Deploy to Render"></a>
<a href="https://whatsapp.com/channel/0029VbC210i2P59dHYVlXW1K"><img src="https://img.shields.io/badge/WhatsApp_Channel-0f7a4a?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp Channel"></a>
<a href="https://chat.whatsapp.com/BVsM31RAp4QBXZCd8SEiIN"><img src="https://img.shields.io/badge/Group_Join-0f7a4a?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp Group"></a>
<a href="https://wa.me/923076411099"><img src="https://img.shields.io/badge/Owner-141917?style=for-the-badge&logo=whatsapp&logoColor=e0ae55" alt="Owner se baat"></a>

[Khoobiyan](#features) | [Deploy](#deploy) | [Dashboard](#dashboard) | [Commands](#commands) | [Website](https://boss-abdul-rehman.vercel.app)

</div>

```bash
git clone https://github.com/rehmanabdul78600786-ctrl/boss-md-mini-bot && cd boss-md-mini-bot && npm install && npm start
```

<img src="assets/divider.svg" width="100%" alt="">

<a id="features"></a>
## Is mein kya hai

<img src="assets/features.svg" width="100%" alt="Downloads, group control, AI chat, audio studio, anti-delete aur Boss Control dashboard">

<img src="assets/divider.svg" width="100%" alt="">

<a id="deploy"></a>
## 5 qadam mein chalayein

1. Is repo ko **Fork** karein.
2. GitHub par aik naya **private** repo banayein, jaise `boss-session`. Is mein WhatsApp sessions save honge.
3. [Fine-grained token](https://github.com/settings/personal-access-tokens/new) banayein: sirf usi private repo ke liye, **Contents: Read and write**.
4. Upar **Deploy to Render** dabayein aur yeh cheezein likhein:

| Naam | Misaal | Zaroori |
|---|---|---|
| `GITHUB_TOKEN` | aap ka token | haan |
| `GITHUB_REPO` | `your-name/boss-session` | haan |
| `OWNER_NUMBER` | `923076411099` | haan |
| `ADMIN_PASSWORD` | kam az kam 10 harf | dashboard ke liye |
| `SESSION_SECRET` | kam az kam 32 harf, Render khud bana deta hai | dashboard ke liye |

5. Apni site kholein, number likhein, code WhatsApp ke **Linked Devices** mein dalein. Phir `.menu` likhein.

> [!WARNING]
> Session repo **private** hi rakhein aur token kisi ko na dein. Jis ke paas yeh hon, woh aap ke users ke WhatsApp tak pohanch sakta hai.

```mermaid
flowchart LR
    A[Pairing page] -->|code| B[WhatsApp]
    B --> C[Bot]
    C -->|session| D[(Private repo)]
    C -->|kaun aya, kaun gaya| E[Boss Control]
```

<img src="assets/divider.svg" width="100%" alt="">

<a id="dashboard"></a>
## Boss Control

Ring ka har roshan nuqta aik online user hai. Koi jure to naya nuqta jalta hai, jaye to bujh jata hai. Pata: `aap-ki-site/admin`

<img src="assets/dashboard.png" width="100%" alt="Boss Control dashboard laptop aur phone par, naqli test data ke sath">

<sub>Tasveer mein naam aur ginti naqli test data hain.</sub>

- Kul users, abhi online, aaj naye aur 7 din mein gaye, har 10 second mein taza.
- Search, filter, CSV export, har user ki timeline aur Disconnect.
- `aap-ki-site/?ref=ali` jaise link se pata chalta hai kaun kis ke zariye aya.

<details>
<summary><b>Dashboard aur security ki tafseel</b></summary>

- `ADMIN_PASSWORD` aur `SESSION_SECRET` dono set na hon to dashboard band rehta hai, pairing aur bot chalte rehte hain. Password badalne se purane login khatam ho jate hain.
- 5 ghalat koshish par login 15 minute ke liye band.
- History session repo ki `stats/users.json` aur `stats/events.json` (aakhri 1000) mein jati hai, 60 second mein aik dafa aur server band hote waqt. Server achanak crash ho to aakhri 60 second ki history ja sakti hai.
- Purane users ki join tareekh "Maloom nahi" rehti hai. Server ke apne restart ko kisi user ka ana jana nahi gina jata.
- Admin login zaroori: `/users`, `/active`, `/status`, `/check-session`, `/react`, `/auto-react`, `/auto-vote`, `/auto-react-vote`, `/channel-react*`. `/disconnect` aur `/force-reset` sirf POST hain, login aur CSRF token ke sath.
- Khule raste: `/`, `/privacy`, `/site/commands.json`, `/ping`, aur rate limit ke sath `/code`, `/force-code`, `/pair-status`.

</details>

<img src="assets/divider.svg" width="100%" alt="">

<a id="commands"></a>
## Commands

Poori list ke liye WhatsApp par `.menu` likhein. Chand mashhoor:

| Kaam | Commands |
|---|---|
| Downloads | `.song` `.video` `.tiktok` `.fb` `.ig` `.spotify` `.apk` `.mediafire` |
| Group | `.tagall` `.kick` `.promote` `.mute` `.antilink` `.antibad` `.poll` |
| AI | `.ai` `.gemini` `.deepseek` `.aimusic` |
| Audio asar | `.bass` `.robot` `.nightcore` `.slow` `.reverse` `.deep` |
| Tools | `.weather` `.pray` `.qr` `.trt` `.wiki` `.ss` `.tourl` |
| Mazay | `.ship` `.truth` `.dare` `.8ball` `.joke` `.meme` |

<details>
<summary><b>Optional settings</b></summary>

| Naam | Default | Kaam |
|---|---|---|
| `PREFIX` | `.` | command se pehle ka nishan |
| `MODE` | `public` | kaun commands chala sakta hai |
| `GEMINI_API_KEY` | khali | `.ai` ke liye |
| `ALLOWED_ORIGINS` | khali | doosri site se pairing |
| `LIVE_ANIMATION` | `true` | `false` karein to jawab bina animation ke. WhatsApp par: `.animation on/off` |
| `MENU_SONGS` | 5 gaane | `.menu` ke sath bajne wale mp3 links. Ya apni mp3 files `assets/songs/` mein daalein |

Pairing page ka code `web/` mein hai aur `public/site/` mein bana hua hai (libphonenumber-js ke sath esbuild se; hero ki tasveerein `public/site/pics/`, neon font Tilt Neon, SIL Open Font License).

Pics badalni hon: "Connected" message `assets/connect.jpg`, menu `assets/menu-pics/` (bari bari), owner `assets/owner.jpg`, gaane `assets/song.jpg` aur mp3 ka cover `assets/cover.jpg`, categories `assets/boss.jpg`, mazahiya commands `assets/fun.jpg`, baqi commands `assets/pics/` (zyada daalein to bari bari lagti hain).

Session repo mein har user ki do files hoti hain: `creds.json` (login) aur `keys.json` (group ke messages kholne ki chabiyan). Repo private rakhein. `stats/group-report.json` mein groups ka haal likha jata hai (waqt, command ka naam, bheja ya fail); kisi ka message, naam ya number us mein nahi hota.

BOSS ke apne plugins (`plugins/boss-originals.js`, kisi API ke baghair): `.bosscard` `.wanted` `.duel` `.raid` `.heist` `.wrapped` `.seal`. Cards ke fonts `assets/fonts/` mein hain (Anton, Playfair Display, Rye, Noto Sans Arabic; SIL Open Font License).

Group hifazat (`lib/guard.js`): `.guard` se sab dekhein. `.antilink` `.antibad` `.antisticker` `.antiviewonce` `.antitag` `.antispam` (on / kick / off), `.warn`, `.rules`, `.welcome`, `.goodbye`. Settings `users/<number>/groups.json` mein rehti hain, restart par nahi mit'tin. `.antidelete on` hataye gaye message sirf Boss ki apni chat mein bhejta hai.

Baqi sab [`config.js`](config.js) mein. Test: `npm test` (GitHub aur WhatsApp naqli hote hain).

</details>

> [!NOTE]
> Yeh WhatsApp ka official bot nahi. Spam ya ghalat istemal par number ban ho sakta hai.

<img src="assets/divider.svg" width="100%" alt="">

<div align="center">

**Abdul Rehman** ne Gujrat, Pakistan mein banaya. [MIT License](LICENSE)

<sub>Base engine: original Mini-bot template, BOSS MD MINI ke liye dobara banaya aur barhaya gaya.</sub>

</div>
