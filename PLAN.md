# MoneyQuest — Plan (fresh build, 2026-11-07)

Status: **approved 2026-11-07.** All six decisions in §9 went with the recommendation:
§7 missing-asset plan approved (ask before each PixelLab generation); bosses 2× in battle and 1× on
the overworld; customization is hats and pets only; keep the question overrides; the empty
top-level `.git` was deleted and the repo lives in `game/`; host on Netlify.
**Update 2026-11-07:** the game is hosted on **Vercel** (domain `nhsqa.org` registered at **Porkbun**),
not Netlify. **Update 2026-11-09:** the game's address is **`https://play.nhsqa.org`**. The root
`nhsqa.org` is the National High School Quant Association's own site and must keep working.
Multiplayer (§10) adds a Cloudflare server.
Paths are relative to `DECA MoneyQuest/`.

---

## 1. Step 0: done

- Old build moved (not deleted) to `_archive/game-old-2026-11-07/`, with its own `.git` inside.
  Its last commit is `851f624` (Phase 2 on the new pack).
- Copied into the new `game/`, and nothing else:
  - `src/rewards/rewardCodes.ts`, `src/rewards/rewardSecret.ts`. SHA-256 matches the originals in
    `/Users/jakkula/MakeBank/client/src/data/` (`1bf2fb3a…` and `cb372707…`).
  - `tests/fixtures/reward-cards/W-2026-10-07-14-36.csv` (100 codes) and `C-2026-10-07-14-37.csv`
    (10). These will be gitignored and never committed.
  - `src/data/question-overrides.json` (98 drafted fixes). Whether to keep it is decision 4.
- `MakeBank Assets/` is an empty folder again (it was deleted on 2026-11-06 and has reappeared).
  I'm leaving it alone.
- The top-level `DECA MoneyQuest/.git` is still empty (no commits). See decision 5.

## 2. Inputs

**Question bank** (`make-bank-question-bank.csv`): 180 rows, 15 per topic per band, 6 topics, K-5
and 6-8. Correct letters lean D (D 58, B 47, C 46, A 29), so options are shuffled at every showing.
Last time I found the longest option was the answer in 129/180 questions; the archived overrides
bring that to 52/180.

**Asset pack** (`MoneyQuest Assets/`, read-only):

| Part | Contents |
|---|---|
| `locations/` | 11 locations, 2–4 screens each (320×180), `battle_bg.png` for every location except the Academy, and a `rooms.json` per location (640×360 coordinates) |
| `monsters/` | All 40 monsters: 64×64 regular, 96×96 bosses. Each sheet has idle 4, attack 6, hit 4, defeat 5 frames, in 80 px cells (bosses 128 px) |
| `monsters/piggybank_village/ai_animations/` | Checked: each file is a single 64×64 image, the first frame of a PixelLab animation. The other frames sit behind download links, which would be a network fetch, so I'll use the sheet rows |
| `characters/player_coin_wizard/` | 8 rotations; walk (S, N, E, 6 frames), idle (S, E, 4), cast (E, 6), hit (E, 6) |
| `characters/mentor_piggybank_village/` | Penny Meadows the gnome: 8 rotations; walk (S, E, N), idle (S) |
| `monsters/monster_attacks.json` | The only source of monster data |

What the locations contain:

| Location | Screens (start first) | Mentor spot | Monster spots | Boss on |
|---|---|---|---|---|
| coin_academy | great_hall, library | merchant (great hall), headmaster (library) | — | — |
| piggybank_village | gate, plaza, market, cottages | cottages (+ a shopkeeper in the market) | market 2, cottages 2 | gate |
| borrowers_bridges | docks, bridge, toll | bridge | docks 2, bridge 2 | toll |
| guildworks | lemonade_lane, workshop_square, bakery_smithy | workshop_square | 2 + 2 | bakery_smithy |
| compound_orchard | orchard_gate, sapling_rows, great_tree | sapling_rows | 2 + 2 | great_tree |
| stormwatch_coast | beach, cliff_path, lighthouse | cliff_path | 2 + 2 | lighthouse |
| crossroads_observatory | crossroads, observatory, portal_ring | crossroads | crossroads 2 | observatory |
| 4 bonus zones | portal screen, middle screen, landmark | none | 2 + 2 | landmark |

Each zone has 4 monster spots for 3 monsters (Crossroads has only 2, so its third monster needs a
spot I'll pick). The portal ring has four portals into the bonus zones; bonus-zone exits point back
with `crossroads_observatory/portal_ring`.

**One correction to the brief:** the printed reward codes look like `MB-W1234-ABCDE`. The reward
letter is joined to the serial (`MB-W` + 4 characters), not `MB-W-XXXX-XXXXX`, and the copied
`parseCode` rejects the dashed form. `redeem.ts` will accept both spellings, so a kid who types the
extra dash still gets in. The printed QR codes contain the bare code, not a link.

## 3. Decisions carried over from the archive (already approved)

- Hits to win: **regular 5, boss 7** (Lunar Hydra: 7 split 2/2/3 across its heads). Bosses
  alternate their two attacks; the four bonus bosses have one attack and repeat it.
- Player HP 100 + 10 per level. Monster damage comes from the JSON, ×0.75 for Explorer. Monster HP
  scales with level so hit counts stay the same.
- Coins: +2 per right answer go into a battle pot, paid on victory. Regular win 10 coins and 20 XP,
  boss 30 and 60. A rematch pays half.
- Fainting is gentle: back to the zone's first screen with full HP, nothing lost.
- Timers: never for Explorer (timer effects get a non-timer version). Adventurer only when a
  monster effect forces one.
- Spells: Budget Beam 10 (starter), Save Shield 7 + an 8-point shield, Credit Cleanse 8 + removes
  debuffs, Paycheck Strike 9 + 3 coins to the pot, Compound Burst 6 + 3 per right answer in a row,
  Insurance Barrier 6 + blocks the next hit over 12, Wise Choice 8 + removes one wrong option next
  question.
- Every monster effect becomes a data rule (the archive's effect table, §4.3, is the starting
  point), each with a unit test. That includes the Stormwatch fix: the mentor sells an "Insurance
  Scroll" for 15 coins, because Insurance Barrier is unlocked only by beating that zone's boss.
- Pets give a small assist: +2 damage per right answer, +4 for legendary pets. Crash Treant can
  knock a pet out for the rest of the battle.
- Questions: shuffled bag per topic and band, no repeat until it's used up; a miss comes back 3–5
  questions later until it's answered right; accuracy tracked per topic.
- Money Check: 12 questions, 2 per topic, fixed forms A and B per band, assigned at random to pre or
  post, and held out of battles (11 questions per topic and band remain for battles). Forms use
  questions 03 and 11 of each topic for A, 07 and 15 for B; that pick is a draft for your review.
- 3 save slots per device. Nickname only (2–12 letters and numbers).
- Mentor tips are drafted by me and marked for your review.

## 4. Rendering

- Internal resolution **640×360**, Phaser `pixelArt: true` (nearest-neighbour filtering everywhere).
- The canvas is zoomed by a **whole number** to fit the window and letterboxed: 2× at 1280×720, 3×
  at 1920×1080. At 1024×768 the zoom is 1× (640×360) unless the window is at least 1280 wide, so I'll
  add a fallback: if 2× doesn't fit, use the largest integer that fits, and if only 1× fits, scale
  1× to fit the window with CSS `image-rendering: pixelated` (slightly uneven pixels, still sharp).
  I'll show you how 1024×768 looks in Phase 2.
- Screens (320×180) drawn at 2× fill the canvas. Sprites are drawn at 1×, so the 64 px player is
  about 1/6 of the screen. `rooms.json` coordinates are used as they are.
- All text and buttons are React, in real CSS pixels (Fredoka, bundled, 18 px or more), laid over
  the canvas. In iPad portrait the canvas sits at the top and the question card goes below it.

## 5. Architecture

```
game/
  tools/import-assets.ts     MoneyQuest Assets → public/assets/ (atlases, WebP) + src/assets/manifest.json + ASSET_REPORT.md
  tools/import-questions.ts  CSV + overrides → src/data/questions.json (fails loudly, writes nothing on error)
  src/core/        pure TypeScript, unit-tested: rng, questions, battle engine, effects, spells,
                   progression, money check, rewards, save + migrations, room geometry
  src/data/        questions.json (generated), rooms/<zone>.json (game-side layouts + collision),
                   effect rules, mentor tips (draft), money-check forms, shop
  src/game/        Phaser scenes: Boot, Room (one screen), WorldMap, Battle; dev map editor (?dev=1)
  src/ui/          React: title, onboarding, question card, HUD, dialogue, shop, progress,
                   settings, redeem, money check, celebration
  src/state/       Zustand: save (persisted, versioned) and session
  src/rewards/     rewardCodes.ts + rewardSecret.ts (verbatim), redeem.ts
  src/audio.ts     no-op sfx(id) and music(id), with call sites in place
```

The battle engine is a pure state machine, `(state, action) → (state, events)`. Phaser animates the
events and React shows the card, so every rule is testable without a browser.

**Packages (pinned):** vite 8.3.6, typescript 7.0.2, phaser 4.2.1, react and react-dom 19.3.1,
zustand 5.1.0, tailwindcss and @tailwindcss/vite 4.3.5, vitest 5.1.0, @playwright/test 1.65.0
(run against the installed Google Chrome, so no browser download), @vitejs/plugin-react 6.2.1,
sharp 0.35.5 (importer only), @fontsource/fredoka 5.3.0.

## 6. Overworld

- One Room scene per screen. Walking into an exit strip fades (or slides, with full motion on) to
  the target screen at `enter_at`. Cross-zone exits (`crossroads_observatory/portal_ring`) work the
  same way.
- Controls: arrow keys or WASD, click or tap to walk, and an on-screen D-pad on touch screens. Space,
  Enter or a tap talks to NPCs. Walking into an unbeaten monster starts the battle.
- The pet follows a few steps behind the player.
- `src/data/rooms/<zone>.json` holds each screen's layout (from `rooms.json`) plus a first pass of
  walkable and blocked polygons that I draw from the art. The `?dev=1` editor (Phase 3) edits and
  saves these files through a small dev-server endpoint, which runs in dev only and never in the
  build.

## 7. Missing assets: my proposal

| Missing | Proposal | Why |
|---|---|---|
| **Bull Calf** (reward pet) | **(b)** Pixelize the archived v1 Bull Calf, which already has walk frames in four directions, at 32 px | Free, has walking animation, and matches the v1 design on the printed card |
| **Laurel Wreath** (reward hat) | **(c)** A small pixel wreath drawn in code, worn on the wizard's head in every frame (head position found from each frame's pixels), plus a pixelized v1 icon for the shop and popup | The player is one fixed sprite, so hats have to be overlays; a code-drawn one lines up exactly |
| Headmaster, merchant | **(a)** PixelLab, 2 of the 5 generations left: one character each with 8 rotations (they stand still, with a gentle bob) | They're on screen in every session, so they should match the pack |
| Other 5 mentors | **(a)** PixelLab with the free daily bonus (5 a day), one or two a day before Phase 4; fallback **(b)** | Same reason; each needs only rotations |
| Shopkeeper (market), townsfolk | Reuse the merchant for the shopkeeper; leave townsfolk out | Not needed for gameplay |
| Other pets (7 shop pets) | **(b)** Pixelize the v1 pets at 32 px; tamed bonus monsters use their own sprites at half size | Free; pets are half the player's height |
| Spells and effects | **(c)** Pixel particles and tweens in code (beams, sparkles, shield bubble, coin bursts) | Matches the pixel style, and is tiny |
| UI | **(c)** React panels and buttons styled to the pixel look, Fredoka text | Readable for young kids |
| World map | **(b)** Pixelize the archived v1 world map to 640×360, with code-drawn markers and locks; fallback **(c)** a drawn node map | The v1 map already shows all 11 islands in the right layout |

PixelLab balance today: **5 generations left plus the 5-per-day bonus**, $0 credit. Each new image
uses generations, so I'll ask before every PixelLab call.

## 8. Phases

Each phase ends with `tsc` clean, Vitest passing, a commit, a phase-log entry, an update to
`docs/AI_USE.md`, and a stop for you to test.

1. **Setup and pipelines.** Scaffold, both importers with tests, reward codes with the 110-code
   test, first ASSET_REPORT.md, CLAUDE.md.
2. **Hub and Piggybank Village playable.** Academy (two screens, headmaster, merchant), placeholder
   world map, all four Piggybank screens with Penny Meadows, Spendling, Impulse Magpie, Jar Muncher
   and King Splurge. Real question card, Save Shield unlock, autosave, opening flow (Money Check 1
   as a placeholder until Phase 5). Playwright smoke test: title, nickname, hub, battle, one right
   and one wrong answer, then save and reload.
3. **Rest of the overworld.** All 11 locations connected, the dev map editor, collision for every
   screen, pet following, the world map.
4. **All six topic zones.** All 24 topic-zone monsters and their effects (tested), all 7 spells,
   XP and levels, unlock order, shop (Laurel Wreath and Bull Calf never for sale, tested), reward
   redemption (typed, camera QR, `#/redeem/` link, once per save, celebration).
5. **Bonus zones and polish.** Portals, taming, weighted mixed questions, both Money Checks with CSV
   export, Progress screen, accessibility pass, lazy loading, size budget, 4× CPU throttle profile.
6. **Deploy** to the host you pick, then play through the live URL at 1024×768, 1920×1080 and iPad
   portrait.

**Budgets:** first load under 10 MB, whole game under 40 MB (the pack imports to about 1.5 MB, so
this should be easy), 60 fps on a mid-range Chromebook at 4× CPU throttle.

## 9. Decisions I need from you

1. **Missing assets:** approve §7, or change any row.
2. **Boss size.** Bosses are 96 px next to the 64 px player (1.5×). Options: 1× everywhere; 2× (192
   px, 3×) everywhere; or **2× in battle and 1× on the overworld** (my recommendation: 192 px is
   more than half the 360 px screen, which crowds the small rooms, but in battle it gives the
   "big boss" feel you asked for).
3. **Customization:** hats and pets only (recommended; works with the fixed wizard), or also plan
   preset characters later.
4. **Question overrides:** keep the 98 drafted fixes (recommended; they cut the "longest answer is
   right" giveaway from 129 to 52 questions). They still need your review before the demo.
5. **The empty git repo in `DECA MoneyQuest/`:** I recommend deleting that empty `.git` and starting
   a new repo inside `game/`. A top-level repo would contain the archive's own `.git` (a repo inside
   a repo) and the asset pack.
6. **Hosting:** (superseded 2026-11-07: the game is on Vercel, domain at Porkbun) I recommended **Netlify**. It deploys from a private repo or a plain folder upload.
   Free GitHub Pages needs a public repo, which would publish the reward secret's source file and
   make printed codes easy to fake.

## 10. Multiplayer (approved 2026-11-07)

From `MULTIPLAYER_PROMPT.md`. **This reverses the original rule "no accounts or network calls"** at
the user's request (2026-11-07); the privacy rules that replace it are in CLAUDE.md.

### Context
MoneyQuest (`game/`, Phases 1–5 done) is hosted on Vercel, at `https://play.nhsqa.org` (decided
2026-11-09; the root `nhsqa.org` is NHSQA's own site). The domain is registered at Porkbun. MULTIPLAYER_PROMPT.md asks for multiplayer similar to Prodigy:
- **Class mode:** classmates see each other and share goals.
- **World mode:** players from other classes are visible, with tight safety limits.
- **Teacher dashboard:** includes the Money Check CSV, which is the DECA impact data.

The server runs on Cloudflare (Workers Paid, $5 a month). This reverses the CLAUDE.md rule "no
accounts or network calls". Single-player must keep working with no server, and every phase must
deploy cleanly on Vercel with multiplayer off.

### Decisions (answered 2026-11-07)
| # | Question | Answer |
|---|---|---|
| 1 | Server address | **mp.nhsqa.org** (staging: mp-staging.nhsqa.org; first smoke test on workers.dev) |
| 2 | DNS | **Move DNS to Cloudflare** in Phase 6; domain stays registered at Porkbun |
| 3 | Teacher sign-in | **Email + password, no email sending**; the NHSQA admin resets passwords |
| 4 | World mode default | **Off** for new classes |
| 5 | Leaderboards | **Coins earned, all-time**: spending doesn't lower rank; no weekly reset. The class goal stays weekly. |
| 6 | Retention | Inactive classes deleted after **12 months**; reports after **90 days** |
| 7 | Public names | **Generated + teacher lists** |
| 8 | World reports | **Build an admin view** in /teacher, shown only to the NHSQA account. Its email is a Cloudflare secret. |

### Teacher login across sites (trade-off and recommendation)
**The cookie problem:**
- An HttpOnly, SameSite=Lax cookie from `mp.nhsqa.org` works on `nhsqa.org`, because both are the same site.
- It fails in Safari for staging: `*.workers.dev` and Vercel previews on `*.vercel.app` are cross-site, so the cookie is third-party and Safari blocks it.

**Recommendation: one approach everywhere, with no cookies:**
- Login returns a random session token. The /teacher page keeps it in `sessionStorage` and sends it as `Authorization: Bearer`.
- Sessions last 12 hours. Logout and a password reset revoke them.
- Only a SHA-256 of the token is stored in D1.

**CSRF and XSS:**
- Browsers never attach a bearer token by themselves, so cross-site requests can't act as the teacher.
- As CSRF defense in depth, every state-changing request must also pass the Origin allowlist and send `Content-Type: application/json`, so a plain form post can't trigger it.
- The XSS risk is covered by a strict CSP (`script-src 'self'`), React escaping and the short expiry.

### Architecture
- **The game stays a static Vite build on Vercel.**
  - A second Vite entry, `teacher/index.html`, becomes the `/teacher` page.
  - `vercel.json` adds a rewrite (`/teacher` → `/teacher/index.html`), security headers, and a CSP whose `connect-src` is `'self'` plus `https://mp.nhsqa.org wss://mp.nhsqa.org`. Staging uses its own CSP.
  - Vercel Analytics and Speed Insights stay off.
- **Server in `game/server/`:**
  - Its own package: wrangler, TypeScript and Vitest, with its own `tsconfig`.
  - It's outside the game's tsconfig includes, so Vercel's `npm run build` never touches it.
  - Routes: `/api/*` returns JSON; `/ws/class/:code` and `/ws/world/:zone/:screen` handle WebSockets.
- **`VITE_MP_URL` switch:**
  - When it's unset, `src/net/` is never imported: no requests, no UI, and the game is exactly as it is today.
  - When it's set, `src/net/` loads lazily, only for slots that have joined a class and aren't in "Play offline".
- **Origin allowlist:**
  - Exact matches: `https://play.nhsqa.org`, `http://localhost:5173` and `http://localhost:4173`.
  - On staging only, a regex for this project's Vercel preview URLs.
  - Used for CORS (never `*`), with credentials allowed only for those origins.
  - Checked on every WebSocket upgrade; any other origin gets a 403.
- **Durable Objects (SQLite storage, WebSocket hibernation API):**
  - **`ClassRoom`, one per class:**
    - Handles the class's sockets, who's online and on which screen, and movement relay between classmates on the same screen.
    - Also emotes and phrases, class goal progress, the leaderboard cache, and live teacher actions (mute, kick, world mode on or off).
    - Pings get an automatic reply (`setWebSocketAutoResponse`), so heartbeats never wake the object.
  - **`WorldScreen`, one per screen (e.g. `piggybank_village/plaza`):**
    - Only for classes with world mode on.
    - Each player sees at most 15 world players: classmates first (already shown by `ClassRoom`), then the nearest.
    - If a busy screen still overflows, it splits into numbered shards.
- **D1 holds:** teachers, sessions, classes, members, progress summaries, coins earned, name lists, reports, reward redemptions and login attempts. Migrations are numbered in `server/migrations/0001_init.sql`, and so on.
- **Retention:** a cron trigger runs once a day. It deletes classes idle for more than 12 months, with all their data, and reports older than 90 days.
- **Secrets** (set with `wrangler secret`, never `VITE_*`):
  - `ADMIN_EMAIL`, the NHSQA admin account.
  - `PEPPER`, an extra secret mixed into password hashes.

### Accounts and joining
- **Teacher passwords:**
  - Hashed with PBKDF2-SHA256 (WebCrypto, 210k iterations, 16-byte salt) plus the pepper.
  - Login is rate-limited per email and per IP: after 5 failures, a 15-minute lock.
  - There's no email sending. The admin view resets a teacher's password and shows a one-time temporary password.
- **Class codes:**
  - 6 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, so nothing confusing like 0/O or 1/I.
  - They're easy to read aloud, and a code is never reused while its class exists.
- **Students join in Settings:**
  - Enter the class code, then choose a public name: generated ("BraveOtter42") or from the teacher's list.
  - The device stores a random 32-byte membership token for that save slot; D1 keeps only its hash.
  - The private nickname is never sent. Students can leave the class, and the teacher can reset their token.
- **Save schema v3** (migration and test, as CLAUDE.md requires):
  - `slot.online: { url, classCode, token, publicName } | null`.
  - `settings.playOffline: boolean`.
  - `progress.coinsEarned`, seeded from the current balance.
  - A local `syncQueue` of progress summaries.
- **Rule: nothing a student types is ever shown to anyone.**
  - Public names are generated, or picked from the teacher's list.
  - Emotes and phrases travel as numbers and are drawn from lists built into the game.
  - The server rejects anything that isn't a known number.

### Protocol and anti-abuse
- **Format:** JSON messages, each at most 512 bytes; anything larger closes the socket.
- **Strict validation:** a small hand-written validator shared by client and server (`src/net/protocol.ts`, imported by the server).
- **Client to server:**
  - `hello{token}` must come first, within 5 seconds. Browsers can't set WebSocket headers, and a token in the URL would end up in logs.
  - `move{screen,x,y,face}` about 4 times a second, only while moving.
  - `screen{id}`, `emote{i}`, `phrase{i}`, `busy{battle:boolean}`, `mute{id}`, `report{id}`.
- **Server to client:**
  - Batched `state` messages about 5 times a second, containing only what changed.
  - `join`, `leave`, `say{id,emote|phrase}`, `goal`, `kicked`, `muted`, `world{on}`.
- **Server checks:**
  - The screen is a real screen; the list is generated from `src/data/rooms`.
  - Position is within 0–640 × 0–360.
  - Speed is at most 120 px/s × 1.5 over the time since the last move. A jump is allowed only with a screen change.
  - Per-connection token buckets: moves 6/s, emotes and phrases 1 every 3 s, reports 3/min. The bucket state lives in the socket attachment, so it survives hibernation.
- **Teacher mute:** that player's emotes and phrases are dropped for everyone. They still move and appear.
- **Personal mute:** hides that player's bubbles on the muting device only.
- **Report:**
  - Carries the last 10 emotes and phrases (by number) of the reported player that the reporter saw.
  - Classmate reports go to their teacher. World reports go to the admin view and to both teachers.
- **Battles stay single-player.** `busy` shows a ⚔ icon over the player.

### Features (by phase)
1. **Server foundation:**
   - wrangler.toml, D1 schema, and teacher sign-up and login.
   - Classes and codes, student join with generated names or teacher lists.
   - The `VITE_MP_URL` switch, CORS and origin checks, and `vercel.json` (headers, CSP, `/teacher` rewrite).
   - Minimal `/teacher` (login, create class, show code), and Settings → "Join a class".
   - Docs say Vercel/Porkbun; CLAUDE.md records the reversal and the privacy rules.
2. **Class presence:**
   - `ClassRoom` DO; the client `NetLayer` (`src/net/`).
   - `RoomScene` draws remote wizards (same sprite, hat and pet) with smoothed movement.
   - React name labels: classmates in gold, world players in blue (Phase 5).
   - Offline fallback: if the server can't be reached, retry with backoff and say nothing.
3. **Emotes, phrases and safety:**
   - 8 emotes and about 25 preset phrases (draft list for your review) in a speech bubble.
   - A tap menu on each player with Mute and Report; teacher mute and remove.
   - A Play offline switch in Settings.
4. **Teacher dashboard and progress sync:**
   - Roster, online status, accuracy by topic and zone progress.
   - Money Check pre and post scores, with the class average and a CSV export.
   - Actions: mute, remove, reset token, world mode switch, set class goal, hide leaderboard, delete class, name lists.
   - Uploads after each battle and Money Check (batched, with retry).
   - A weekly class goal bar in the HUD with a celebration.
   - Class leaderboard: top 10 by coins earned, plus your own rank.
   - Admin view: password resets and world reports.
5. **World mode:**
   - `WorldScreen` DOs with visibility caps and shards.
   - World leaderboard by public name, the teacher switch, and a server-side reward check: `/api/redeem` stores the code in D1 so it works once across all devices.
   - The offline check stays for when there's no connection.
6. **Deploy:** step by step, waiting for your OK at each step:
   - Cloudflare login, then a workers.dev staging server with a Vercel Preview pointed at it.
   - Move the DNS (copy every record, including the root site's, Vercel records set to DNS only, DNSSEC off, nameservers changed, check both nhsqa.org and play.nhsqa.org).
   - Add `play.nhsqa.org` to the MoneyQuest Vercel project.
   - Add `mp.nhsqa.org`, set `VITE_MP_URL` for Production, upgrade to Paid, then the alerts, the load test and the play-through.

Each phase ends with:
- Both typechecks clean.
- Game and server tests passing.
- A clean Vercel build with multiplayer off.
- A PLAN.md log entry and an AI_USE.md update.
- A commit and a stop for you to test.

### Privacy and legal (drafts, Phase 4)
These two pages are served from the game site, clearly marked as drafts and not legal advice:
- **`/privacy`:** explains that schools authorize use. It lists exactly what's collected:
  - Teacher: email and password hash.
  - Student: class, public name, token hash, and progress summaries (XP, level, zones, accuracy by topic, Money Check scores, coins earned).
  - Reports.
- **`/teacher-notice`:** the same facts in plain terms for teachers.

Both pages also give retention periods and say there are no ads or trackers. They name Vercel (game hosting) and Cloudflare (server and database).

### Cost
| Item | Estimate |
|---|---|
| Messages per 30-min session, class of 30 | 30 × 4/s × about 30% moving × 1,800 s ≈ 65k incoming WebSocket messages |
| Billed DO requests | WebSocket messages billed 20:1 ≈ 3.3k, plus connects, emotes and sync. Well under the 13,500 target. |
| Server → client batches | Not billed as requests |
| Duration | Hibernation keeps idle classes free |

The load script (Phase 6) measures the real numbers. It projects 10, 100 and 1,000 classes against current Cloudflare pricing, which I'll check at that point.

### Critical files
**Server (new, `game/server/`):**
- `package.json`, `wrangler.toml`, `tsconfig.json`
- `migrations/0001_init.sql`
- `src/index.ts`: router, CORS, origin checks
- `src/auth.ts`: PBKDF2 hashing, sessions, rate limits
- `src/classes.ts`: codes, join, names
- `src/ClassRoom.ts`, `src/WorldScreen.ts`
- `src/cron.ts`
- tests

**Game (new):**
- `src/net/`: `protocol.ts` (shared validator), `client.ts` (sockets, backoff), `store.ts` (Zustand), `names.ts`, `phrases.ts`
- `src/game/remote.ts`: remote players, interpolation
- `src/ui/Online*.tsx`: labels, bubbles, emote bar, tap menu, join flow
- `teacher/index.html` and `src/teacher/*`
- `vercel.json`, `public/privacy/`

**Game (changed):**
- `src/core/save.ts` (v3)
- `src/game/scenes/RoomScene.ts`: remote layer, `busy`, `screen` messages
- `src/ui/Hud.tsx`: Settings join and offline switch, goal bar
- `src/state/session.ts`: hooks after battle and Money Check
- `src/rewards/redeem.ts`: wraps the optional server check; the reward files stay untouched
- `vite.config.ts`: second entry
- `package.json`: `dev:all` runs `wrangler dev` and `vite` together
- `CLAUDE.md`, `PLAN.md`, `docs/AI_USE.md`

**Reused:**
- `standable()` and `ROOMS` (`src/data/rooms.ts`): server screen list and bounds
- `addChar` and `pose` (`src/game/chars.ts`), `Hat` and `Follower` for remote players
- `randomNickname` pattern (`src/core/save.ts`) → `src/net/names.ts`
- `resultsCsv` (`src/core/csv.ts`) for the class CSV
- `Floats.tsx` positioning for labels and bubbles

### Verification
- **Unit tests (Vitest, both packages):**
  - Message validation, rate limits, movement checks, the name generator, class codes.
  - Leaderboard ranking (top 10 plus own rank), the class goal, retention queries.
  - The origin allowlist, PBKDF2 round trip, and the save v2 → v3 migration.
- **Local run:** `npm run dev:all` (wrangler dev on 8787, vite on 5173 with `VITE_MP_URL=http://localhost:8787`).
- **Playwright with two browser contexts:**
  - Two players join a class and see each other move.
  - An emote and a phrase show up; mute hides them; the teacher removes a player.
- **No-network check:** with no `VITE_MP_URL`, the production build (`vite preview`) makes zero requests to other origins.
- **Load script:** `server/scripts/load.ts`, with 30 simulated players moving for 5 minutes. Reports the request count and projected cost.
- **Every phase:** `npm run build` with `VITE_MP_URL` unset passes and plays exactly as now. This is the live-site safety check.

## 11. Phase log

### Phase 1 — setup and pipelines (done 2026-11-07)
- Step 0 done (§1). The empty top-level `.git` was deleted; the new repo lives in `game/`.
- Scaffold with pinned packages (§5). `tsconfig` is strict, plus no unused locals or parameters.
- **Question importer** (`npm run import:questions`): 180 questions, 98 overrides applied. The
  longest option is the right answer in 52/180 (129 without overrides). It rejects bad field counts,
  duplicate IDs, unknown topics or bands, band letters that don't match the ID, bad answer letters,
  duplicate or empty options, and overrides without a reason or that touch locked fields.
- **Asset importer** (`npm run import:assets`): 11 locations, 40 monster sheets, the player and
  Penny Meadows → 1.6 MB in `public/assets/`. It also copies `monster_attacks.json` into
  `src/data/`. Gaps filled by pixelizing the archived v1 art (§7): 8 pets at 32 px, the Bull Calf
  walk cycle (4 directions × 4 frames, with real right-facing frames), the Laurel Wreath icon, and the
  world map at 640×360. `ASSET_REPORT.md` lists all 296 pack files and the 3 known rough spots.
- **Reward codes:** the two files are byte-identical (tested by SHA-256). All 110 printed codes
  redeem for the right prize; the dashed spelling, lower case, spaces and links also work; each
  code works once per save; the Laurel Wreath and Bull Calf are flagged reward-only.
- **Rendering check:** a temporary page shows every screen at true size with the player, mentor
  and each zone's monsters on their `rooms.json` spots. 1280×720 is a clean 2×; 1024×768 falls
  back to 1.6× scale-to-fit (still sharp).
- Facing check, for Phase 4: most monsters face left. Late Fee Troll and Slacker Golem look like
  they face right; five sprites still need checking. The flip list goes in data then.
- Tests: 31 (question parsing and validation, image helpers, the generated manifest, reward codes,
  canvas zoom).

### Phase 2 — the hub and Piggybank Village, playable (done 2026-11-07)
- **PixelLab (with your OK):** Headmaster and merchant, standard mode, 1 generation each (2 of the
  5 trial generations; 3 left plus the daily bonus). Same settings as the pack's characters. Saved
  in `assets-src/pixellab/` and imported like the pack. They stand still with a 1-pixel bob; the
  shopkeeper in the Piggybank market reuses the merchant sprite.
- **Rooms:** `src/data/rooms/coin_academy.json` and `piggybank_village.json`, seeded by
  `tools/seed-rooms.ts` from the pack's `rooms.json` (640×360, used as-is) plus first-pass collision.
  Placed by hand where rooms.json only describes a spot: merchant by the potion counter, Headmaster
  beside his desk (behind it would need an occlusion layer), Penny Meadows by the cottages,
  Spendling and Jar Muncher in the market, Impulse Magpie by the cottages (one cottages spot is
  spare), King Splurge on the gate's boss spot.
- **Overworld:** walk with arrows/WASD, click or tap to walk, an on-screen arrow pad on touch
  screens; Space/Enter or a tap talks. Exits fade to the next screen. Walking into an unbeaten
  monster starts a battle; beaten ones show ✓ and can be re-fought with Space (half rewards). The
  boss shows 🔒 until the three monsters are beaten. The two darker screens get a slight brighten.
  Facing: west mirrors east; diagonals use the nearest drawn direction; no drawn animation for a
  facing falls back to that rotation image.
- **Battle:** Piggybank battle background at 2×; the wizard's idle, cast and hit animations; the
  monster sheet rows (idle, attack, hit, defeat); King Splurge at 2×. Spells and effects are code
  (pixel beam, sparks, shield ring, flying coins). Damage numbers are real text. A right answer
  shows ✓ and the explanation for 3.5 s (or tap Next); a wrong one shows ✗, the right answer and
  "Why", until "Got it". Piggybank effects: Spendling takes 5 coins, Impulse Magpie's 10 s timer
  (Adventurer only), Jar Muncher eats a shield or takes 3 coins, King Splurge's double hit and his
  8 s rush timer (Explorer: +4 damage instead). Save Shield unlocks by beating King Splurge.
- **Opening flow:** title (3 save slots) → Headmaster's welcome → nickname → level (changeable in
  Settings) → a Money Check placeholder screen (the real test is Phase 5; each save already gets a
  random first form, A or B) → the Great Hall.
- **Settings:** auto read-aloud, quest level, motion (device / less / full), save and quit.
  Read-aloud uses on-device voices only. Sound: no-op `sfx()` and `music()` with call sites in place.
- **Layouts checked:** 1280×720 (2×), 1024×768 (fit), iPad portrait (bars and card below the game).
- **Tests:** 55 unit tests (battle rules and every Piggybank effect, question bags and the miss
  queue, Money Check forms, saves and migrations, rooms: every entry standable and every exit
  reachable). The Playwright smoke test plays title → nickname → Adventurer → Great Hall (talk to
  the merchant) → library (Headmaster) → world map → gate → plaza → market → walks into Spendling →
  one wrong and five right answers → win → reload, with no console errors.
- Build: 3.6 MB (`dist/`), of which art is 1.7 MB.

### Phase 3 — the whole overworld and every monster (done 2026-11-07)
- **All 11 locations connected** (33 screens): room files for the nine other locations, seeded from
  their `rooms.json` with first-pass collision drawn from the art. A checker found two top exits
  that couldn't be reached on foot (Astral Ruins island portal, Sunfire canyon portal); both fixed.
  Tests now prove every entry is standable, every exit reachable, and every exit leads to a real
  screen.
- **All 40 monsters placed** on their zones' spots (you asked to add them now). Moved by hand where
  rooms.json put a spot on lava, water or a prop: Sunfire lava crossing, Stormwatch cliff and beach,
  Nebula pond, and the Lunar Hydra (moved off the moon-pool arrival point). Crossroads had only two
  monster spots, so Doubt Wraith stands with Chaos Sphinx at the observatory. Monsters outside
  Piggybank fight with plain hits until their effects arrive in Phase 4. Facing: all 40 checked;
  none needs flipping.
- **Mentors:** PixelLab made the Borrowers' Bridges, Guildworks and Compound Orchard mentors (3
  generations, with your OK). The trial then ran out (the free daily bonus counts down with paid
  generations), so Stormwatch and Crossroads use the approved fallback: their archived v1 mentors,
  pixelized, until PixelLab can make them. Prompts are saved in `assets-src/pixellab/README.md`.
  Each new mentor has a hello and three tips: **drafts for your review** (`src/data/dialogue.ts`).
- **Portals:** the four portals on the Crossroads portal ring lead to the bonus zones. They open
  after all six bosses (Money Check 2 joins that rule in Phase 5); until then the mentor explains.
  Walking out of a bonus zone puts you back in front of its portal.
- **Bonus-zone questions** mix all six topics, weighted 1 + 2 × (1 − accuracy) toward the weakest
  (tested: a 0% topic comes up about 3× as often as a 100% one).
- **Pet following:** the equipped pet trails a few steps behind. The Bull Calf walks with its own
  4-direction cycle; other pets hop and turn. Pets become obtainable in Phase 4 (shop, reward cards).
- **World map:** each island button now shows its topic and state (★ open, ✓ cleared, 🔒 locked,
  🌀 bonus via the portals).
- **Dev tools (`?dev=1`, dev server only):** every zone open; a **map editor** (draw walk and
  blocked polygons, drag points, entry, NPC, monster, portal and exit markers, then Save, which
  writes `src/data/rooms/<zone>.json` through a dev-only endpoint and reloads back into the same
  room); and a test panel (jump to any screen, equip any pet, +500 coins).
- Tests: 63 unit tests; the smoke test still passes (its walks were lengthened after one flaky run
  on a slow frame rate).

### Phase 4 — all six topic zones, spells, shop and reward cards (done 2026-11-07)
- **Every topic-zone monster effect** is a data rule (`src/data/effectRules.ts`, from the approved
  archive table) run by a rewritten battle engine, with a unit test for each of the 24 monsters:
  coin steals, timers (never for Explorer), splitting, ramping damage, late fees, a chained answer
  (3 taps to free), pot tax, napping, random damage, burn ramp, attacking first, the bubble, a
  weakened spell, pet knock-out, slow, shield breaking, washing away buffs, the catastrophe hit, a
  Whirlpool that swaps the answer buttons, a fake "free tip", inflation, fog, the riddle (double
  damage) and balancing health bars. Burnout Blaze's Anvil Drop is the only plain hit (its effect
  text is "Big single hit"). Bonus-zone effects come with Phase 5.
- **All 7 spells:** Save Shield, Credit Cleanse (clears every debuff and pending trick), Paycheck
  Strike (+3 coins to the pot), Compound Burst (+3 per right answer in a row), Insurance Barrier
  (blocks the next hit over 12), Wise Choice (removes a wrong answer next question). The card shows
  the current spell and its damage; ◂ ▸ or Q/E switch.
- **Insurance Scroll:** Keeper Gale (Stormwatch) offers it for 15 coins, a premium. It cuts Perfect
  Storm to the 6-point deductible (then it's used up) and stops Mishap Crab breaking your shield.
- **Pets in battle:** the equipped pet stands beside you and adds +2 damage (+4 legendary: Bull Calf,
  Professor Owl); Crash Treant can knock it out for the rest of the battle.
- **Hats:** drawn in code as pixel maps (`src/data/hats.ts`): Laurel Wreath (reward), Banker Top Hat,
  Star Wizard Hat, Coin Crown. Each animation frame is measured once to find the top of the head, so
  hats follow the head when walking, turning, casting and in battle.
- **Shop** (Banker Bix in the Great Hall, and the Piggybank shopkeeper): 3 hats and 7 pets for coins
  (prices are drafts). The Laurel Wreath and Bull Calf are never for sale: `buy()` refuses them even
  if called directly (tested). **Bag** (🎒) to wear or swap hats and pets.
- **Reward cards** (🎁): type the code, scan the QR code with the camera (BarcodeDetector on
  Chromebooks, the bundled jsQR on iPads, loaded only when the scanner opens; the camera never
  sends anything), or open a `#/redeem/<code>` link (handled once a save is open). Each code works
  once per save; a celebration shows the prize with "Wear it now" / "Bring it along".
- XP, levels and zone unlock order were already in place (Phases 2–3).
- **Housekeeping:** two unit tests had hardcoded one real printed card code. They now generate codes
  for serial numbers that were never printed, and docs use a placeholder (`MB-W1234-ABCDE`). The
  Phase 1 commit in git history still contains that one printed code (see the note to you).
- Tests: 92 unit tests; two Playwright tests (the smoke test now also checks the shop, and a new
  reward-card test covers the link, a typed dashed code, the celebration and once-per-save).

### Phase 5 — bonus zones, Money Check, progress, accessibility, performance (done 2026-11-07)
- **All 16 bonus-zone monster effects** as data rules with tests: burns over 2 turns (Ember
  Jackal, Solar Wyrm; burns can't knock you out, and Credit Cleanse puts them out), Solar Glare
  (answers appear 2 s late), Cinder Scarab takes half spell damage, Starmoth's 30% nap, Nebula
  Lynx's 25% critical hit (×1.5), Void Sprout steals a buff, Galaxy Stag charges +4, Rune Golem's
  shield (next spell half), Relic Wraith blocks your next spell, Comet Hound attacks first, Astral
  Colossus doubles every 3rd turn (with a countdown), Moonbat scrambles an answer for 3 s
  (read-aloud reads the real text), Crystal Crawler's triple hit, Tide Specter heals 6, and the
  Lunar Hydra: 7 hits, heads fall after 2, 4 and 7, each living head bites for 7.
- **Taming:** the first win over each bonus-zone monster tames it (bosses are legendary pets, +4).
  The importer makes 32 px versions (half the player's height) of all 16; tamed pets follow you and
  fight beside you like the others. Save schema **v2** adds `progress.tamed`, with a v1 → v2
  migration and a test.
- **Money Check:** Money Check 1 runs in the opening flow (after the level choice); the save is
  created first so the result is stored. Questions alternate topics, options are shuffled, nothing
  is marked right or wrong until the end, then a star score per topic and the total. Money Check 2
  opens after all six bosses: the Headmaster offers it (and the Progress screen has a button). It
  shows the improvement per topic and in total. The bonus portals open only after Money Check 2.
- **Progress screen (📊):** accuracy bar per topic, both Money Checks side by side with the change,
  and **Export results (CSV)**: one row per test for every save on the device (nickname, test, date,
  band, form, score per topic, total, improvement), saved as a file on the device.
- **Accessibility:** axe (WCAG 2.1 AA) finds no serious or critical problems on the title,
  onboarding, Money Check, hub, settings, shop, bag, progress, redeem, world map, battle card and
  explanation. A test checks every battle-card button is at least 48 px with 18 px text; the last
  16 px labels were raised to 18 px. Keyboard play covers answering (1–4/A–D by position), spells
  (Q/E), read-aloud (R), dialogue (Space/Enter) and Money Check. Reduced motion skips animations,
  screen shake and confetti.
- **Performance** (production build, measured): first load **0.74 MB** (budget 10 MB), whole game
  **3.9 MB** (budget 40 MB), **60 fps at 4× CPU throttle** on the title, while walking with a pet,
  and during a boss battle; JS heap 27 MB. Each location's screens and monsters load when you enter
  it; jsQR loads only when the camera scanner opens.
- Tests: 111 unit tests; five Playwright tests (smoke, reward cards, end game, two accessibility).

### Cleanup (2026-11-07)
- At your request, deleted the old folders: `_archive/` (the old build, its git history and 355 MB of
  node_modules and caches), the empty `MakeBank Assets/`, and `.playwright-mcp/` screenshots. About
  420 MB freed.
- Before deleting, the ~2 MB of v1 art the importer still uses was copied to `game/assets-src/v1/`
  and the importer now reads it from there. A re-import produced identical art and manifest.

### Scenery layering (2026-11-07)
- You reported walking over rocks and signs in Piggybank Village. Cause: each screen was one
  background image under every sprite, and several blocks were missing or didn't match the art.
- Every screen (all 33) now has **fronts**: outlines around trees, signs, lamps, pillars, fences,
  crystals, arches and bushes. At runtime the object's pixels are cut out of the screen art (a
  flood fill clears the ground inside the outline; black outlines stop it) and drawn at the
  object's base line, so the player, pets, NPCs and monsters go behind it when standing higher up
  the screen and in front when lower. Cut once per screen (about 4 ms, worst 25 ms) and cached.
- Blocks were reworked to match: footprints (trunk, post, base) instead of whole pictures, so you
  can walk under leaves and behind lamps; missing ones were added (the market lamp, the library
  globe and desk, crossroads crystals, rocks on the beach, mushrooms, cacti, bridge posts and more);
  misplaced ones fixed (plaza trees, the lighthouse rope). Arches (Piggybank gate, orchard gate,
  canyon and cave portals) are traced as rings, so you walk under them.
- The `?dev=1` map editor shows fronts (dashed blue) and their base line (purple); edit them in
  the room JSON.
- Tests: front sanity and cut-out unit tests, a reachability flood fill per screen (no block cuts
  off an exit, entry, NPC, monster or portal), and a Playwright test (behind/in front of the gate
  lamp, under the arch, behind a tree, the market lamp is solid). 117 unit tests, six Playwright tests.

### Plaza exits, screen edges and window size (2026-11-07)
- The plaza's left and right exits covered only the top of the path (y 124–160 on a path 130–190),
  so walking along it hit the edge without changing screen: both now cover 126–196. The cottages'
  right exit had the same problem (now 40–112).
- The player could walk behind the fountain right up to the top edge, mostly off screen. New rule
  for every screen: feet stay at least 58 px from the top and 12 px from the sides unless an exit
  leads off that edge. The reachability test now uses the same rule (everything still reachable).
- The canvas now fills the browser window instead of using whole-number zoom (pixels stay sharp
  with `image-rendering: pixelated`; a window wider than 16:9 gets thin side bars). Settings has a
  Full screen button where the browser supports it.
- Playwright test: walking the plaza path left and right changes screen; walking up stops on screen.

### Multiplayer Phase 1 — server foundation (done 2026-11-07)
- **Docs:** CLAUDE.md and PLAN.md now say Vercel + Porkbun, record the reversal of the network rule
  and the new privacy rules, and PLAN.md §10 holds the approved multiplayer plan.
- **Server (`server/`, its own package):** a Cloudflare Worker (wrangler 4.152.0) with D1. The
  schema (`migrations/0001_init.sql`) covers teachers, sessions, rate limits, classes, name lists,
  members, progress, weekly goals, reports and redemptions.
  - Teacher sign-up, login, logout and password change (PBKDF2 100k + pepper, lockout after 5
    wrong tries, bearer sessions for 12 hours).
  - Classes with 6-character codes (no 0/O, 1/I/L, U/V), teacher name lists, delete class.
  - Students join with a code and pick a generated or listed name; free text is refused. The
    device keeps a random membership token (hash only on the server). Leaving works.
  - Origin allowlist for CORS (never `*`), JSON-only state changes, a body size limit, per-IP
    limits on sign-ups and code guesses, and a daily retention cron (12 months / 90 days).
- **Game:**
  - `VITE_MP_URL` switch: without it no multiplayer code is in the game bundle and nothing is
    requested (tested).
  - Settings → Class: join with a code and pick a name, or leave.
  - Save schema **v3**: `online` membership, `settings.playOffline`, `progress.coinsEarned` (for
    the money leaderboard, seeded from the wallet), with a migration and tests.
  - `/teacher` page (second Vite entry): sign up / log in, create classes (optional name list),
    see codes and student counts, delete classes.
  - `vercel.json`: `/teacher` rewrite, CSP (`connect-src` limited to the site and mp /
    mp-staging.nhsqa.org), nosniff, frame denial, referrer and permissions policies. `vite preview`
    serves the same headers, so the e2e suite runs under the real CSP.
- **Tests:**
  - 123 game unit tests (+ names, codes, save v3) and 12 server tests (origin allowlist,
    passwords, lockout, sessions, joining, name lists, rate limits, deletes, retention).
  - The server was also run in the real local Workers runtime (`wrangler dev`).
  - Playwright: 8 tests on the production build (including a zero-foreign-requests and
    zero-CSP-violation check), plus a two-browser teacher/student join test against the local
    server (`MP_E2E=1`).
- **Not yet:** WebSockets and seeing classmates (Phase 2). Nothing is deployed; the live site is
  unchanged until `VITE_MP_URL` is set in Phase 6.

### Multiplayer Phase 2 — class presence (done 2026-11-07)
- **Server:** a `ClassRoom` Durable Object per class (SQLite class, WebSocket hibernation API;
  pings answered automatically without waking it). `/ws/class/<code>` checks the origin allowlist
  and the class, then hands the socket to the class's room. The student proves membership in the
  first message (`hello` with the token), within 5 seconds; tokens never go in URLs.
  - Room logic is plain, tested code (`server/src/hub.ts`): only players on the same screen see
    each other; positions go out in batches about 5 times a second; screen changes send a
    leave/join and a snapshot.
  - Checks: real screen names only (`SCREENS`, kept equal to the room files by a test),
    0–640 × 0–360, walking speed (120 px/s with 50% slack), rate limits per connection (moves 6/s,
    other messages 2/s, kept in the socket attachment so they survive hibernation), 512-byte
    messages, strict validation; too many bad messages close the connection.
  - One connection per student (a new tab or device replaces the old one).
- **Game:**
  - `src/net/bridge.ts` connects the scene and the network code without any network code of its
    own.
  - Classmates appear as the same wizard with their hat and pet, smoothly interpolated (drawn
    250 ms behind) and depth-sorted with the scenery, with a gold name label (real text) and ⚔
    while in a battle.
  - The client sends position only while moving (4 times a second, plus when stopping),
    reconnects quietly with backoff (1–30 s), and forgets the class if the server says the
    membership is gone.
  - Settings shows the connection status. With no `VITE_MP_URL`, none of this is in the game
    bundle.
- **Local development** loosens the server's rate limits 50× (`ENVIRONMENT=development` only), so
  repeated test runs don't lock you out; staging and production use the real limits (tested).
- **Tests:**
  - 124 game unit tests and 22 server tests (room logic, wire format, movement and rate limits).
  - Playwright on the production build: 8 tests (zero foreign requests, zero CSP violations).
  - Against the local server: 3 tests.
    - Join and leave.
    - Two classmates on one screen see each other move while a third screen sees nobody; the
      battle icon shows; leaving removes the player; nicknames never travel.
    - The game plays on quietly when every connection drops.


### Cosmetics show up when equipped (2026-11-07)
- **Bug:** a hat or pet bought in the Shop (which equips it) or switched in the Bag didn't appear
  until the player changed screens, because the room read the equipped items only when it loaded.
- **Fix:** `RoomScene.syncLook()` compares the equipped hat and pet with what's drawn every frame
  and swaps them at once. A pet whose art wasn't preloaded loads on demand, then appears beside the
  player and follows from there. Battles already read the equipped items when they start.
- **Test:** `tests/e2e/cosmetics.spec.ts` buys a hat and a pet in the Shop, checks both appear
  without leaving the screen, walks to check the pet trails behind, then swaps them in the Bag. It
  fails on the old code.

### Multiplayer Phase 3 — emotes, phrases and safety (done 2026-11-07)
- **Emotes and phrases** (`src/net/says.ts`, **draft for review**): 8 emotes and 26 preset phrases
  in four groups (Hello, Play, Answers, Money).
  - Picked from the 💬 button and shown in a speech bubble over the player for 4 seconds.
  - They travel as numbers. Students still can't type anything others see.
  - One every 3 seconds: the picker asks you to wait, and the server enforces it.
  - The lists only grow (reports store the numbers); a test pins the first entries.
- **Tap a classmate** (their name tag, or their sprite) for a menu:
  - **Mute:** hides their bubbles on this device until the game is closed. Decided small: it isn't
    saved, so the save schema didn't change.
  - **Report to your teacher** (with a confirm step). It also mutes them.
  - The server attaches the reported player's last 10 says as it saw them (kind, number, time,
    screen), so a report can't be faked.
  - Reports are limited to 3 a minute.
- **Teacher controls** (/teacher → Open a class):
  - Students by public name, with Mute and Remove.
  - Open reports, decoded ("“Hi!” · Piggybank Village · Plaza · time"), with Mute, Remove and
    Close report.
  - Mute, remove and class deletion apply live, through the class room's `/admin` path. A muted
    student's picker says their teacher turned it off; they still play and move. Removed students
    are disconnected and the game forgets the class.
  - New routes:
    - `GET /api/teacher/classes/:id`
    - `POST …/members/:mid/mute`
    - `DELETE …/members/:mid`
    - `POST …/reports/:rid/resolve`
- **Play offline** switch in Settings → Class: disconnects and keeps the class saved; untick to
  reconnect.
- The online layer (name tags, bubbles, 💬) now sits under the HUD, Settings, dialogue and panels.
  The player can't move while the picker or a player menu is open.
- **Tests:**
  - 128 game unit tests (phrase lists) and 33 server tests (says, rate limits, mute, reports,
    removal, teacher routes, other teachers locked out).
  - Production build: 9 Playwright tests, with multiplayer code still absent from the bundle.
  - Against the local server: 4 tests. The new one covers say, the wait, the bubble, mute,
    report, the teacher page showing it, teacher mute live, Play offline and reconnect, and
    teacher remove live.

### Multiplayer Phase 4 — teacher dashboard and progress sync (done 2026-11-09)
- **Progress sync** (`src/net/sync.ts`, `src/net/progress.ts`): a few seconds after a battle or
  Money Check, the game uploads a strictly validated summary (level, XP, coins earned, zones,
  accuracy by topic, Money Check scores). It retries with backoff.
  - **Decided small:** no saved upload queue. Each upload is the whole summary, so a late or
    retried one loses and double-counts nothing, and the save schema didn't change.
  - **Decided small:** Play offline pauses uploads too ("turns off all social features"); they
    catch up when it's switched off.
- **Weekly class goal:** correct answers, week starting Monday UTC, target set by the teacher
  (10–100,000). Counts increases in all-time correct answers, at most 100 per upload; the first
  upload is only a baseline. Goal bar in the HUD, live for the whole class, with a celebration.
- **Class leaderboard:** coins earned, all-time, top 10 plus your own rank, in the Progress panel.
  The teacher can hide it.
- **Dashboard** (/teacher → Open): who's online and where, level, coins earned, zones, accuracy by
  topic, Money Check scores with class averages (the change compares only students who took both),
  and the CSV (one row per test, public names, the same columns as the game's own export). Refreshes
  every 30 seconds. Settings: weekly goal, hide leaderboard, name list.
- **Device codes** are the brief's "reset token": 8 characters, one use, 24 hours. The old device is
  signed out, and the new one keeps the student's name and progress.
- **Admin:** the `ADMIN_EMAIL` account lists teachers and resets passwords (a one-time temporary
  password; the teacher must change it). World reports and the world-mode switch arrive with
  Phase 5, where they do something.
- **Privacy policy and teacher notice** drafts at `/privacy/` and `/teacher-notice/`, marked as
  drafts. **NHSQA must add a contact address.**
- **Bug fixed from Phase 1:** the 20-tries limit counted every join, so a class on one school IP
  would have been locked out at about the 10th student. Now only wrong codes count.
- Migration `0002`: `progress.correct_total`, `members.rejoin_hash`, `members.rejoin_expires`.
- **Found 2026-11-09:** `nhsqa.org` serves the National High School Quant Association's own Next.js
  site, not this game. **Decided the same day:** the game moves to `https://play.nhsqa.org`. The
  production `ALLOWED_ORIGINS` was updated, and the Phase 6 DNS move must keep the root site
  working. Privacy contact: nhsqa01@gmail.com.

### Multiplayer Phase 5 — world mode and the once-only reward check (done 2026-11-10)
- **World mode** (off by default; the teacher's switch is in plain view on the class page, with a
  confirmation when turning it on):
  - Each screen has `WorldScreen` Durable Objects, one per shard (4 shards of 40 players). A full
    shard sends the game on to the next. If all four are full, the student sees only their class
    there, and Settings says so.
  - Each player sees at most the **15 nearest** players from other classes. Classmates come from
    their class room, so nobody shows twice. Who-sees-whom updates as people move.
  - World players have **blue name tags with 🌍** (classmates stay gold).
  - Emotes and phrases work the same way, with the same limits. A teacher's mute applies in world
    mode too.
  - **Decided small:** names from a teacher's list could be real first names, so other classes see
    a steady generated name instead (`worldName`). The world leaderboard and reports use it too.
- **World reports** go to the NHSQA admin view and to both students' teachers. Another class's
  student appears by world name only, and can't be muted or removed from your page. The admin can
  **block a student from world mode** (they keep playing with their class) and close reports.
- **Switching off or blocking applies live:** the class room tells the games, and the Worker closes
  their world sockets on the screens they're on. Every world connect re-checks D1.
- **World leaderboard:** top 10 by coins earned across all classes with world mode on, plus your
  rank, in the Progress panel.
- **Reward cards once across all devices:** `POST /api/redeem` checks the code with the unchanged
  checker (imported from `src/rewards/`; those files are untouched) and stores it once. With class
  features built in, the Redeem panel asks the server after the on-device check. If the server
  can't be reached, the device check decides, as the brief asks. Builds without `VITE_MP_URL` never
  ask.
  - **Known gap:** a card redeemed offline isn't reported to the server later.
- Privacy policy and teacher notice now cover world mode and card redemptions.
- **Tests:**
  - 53 server tests: world visibility (nearest 15, classmates left out, swaps as people move),
    says and reports, world names, routing, switch, leaderboard, admin block, redeem once.
  - Against the local server, 2 new tests:
    - Two classes see each other.
    - A wave, a report the admin sees, an admin block, and the teacher switching off, all live.
    - A card that works once across two devices.

### Multiplayer Phase 6 — deploy (done 2026-11-10)
- **Cloudflare account:** nhsqa01@gmail.com.
  - D1: `moneyquest` (production) and `moneyquest-staging`, both migrated.
  - Secrets: `PEPPER` (generated and stored without being shown), and `ADMIN_EMAIL` = nhsqa01@gmail.com, set after that account signed up.
- **Staging** at `moneyquest-mp-staging.nhsqa01.workers.dev` and `mp-staging.nhsqa.org`:
  - Checks: origin allowlist, CSRF, admin routes.
  - Load test: 30 players, about 3,700 billed requests per 30-minute session, no drops.
  - Browser tests passed against it (presence, safety).
- **DNS** moved from Porkbun to Cloudflare (domain still registered at Porkbun):
  - Records copied (root A, `www` CNAME, two `_vercel` TXT), all set to DNS only.
  - The NHSQA site at `nhsqa.org` kept working throughout.
- **`play.nhsqa.org`** added to the MoneyQuest Vercel project (CNAME to Vercel, DNS only).
- **Production server** at `mp.nhsqa.org`, with no workers.dev address. It accepts only `https://play.nhsqa.org`.
- **Vercel:** `VITE_MP_URL` = `https://mp.nhsqa.org` for Production, `https://mp-staging.nhsqa.org` for Preview.
- **Live check** (`tests/e2e/live.spec.ts`, creates nothing): only `play.nhsqa.org` and `mp.nhsqa.org` are contacted, there are no CSP violations, and a class code reaches the server.
- **Still to do:**
  - Staging `PREVIEW_ORIGIN_PATTERN`, which needs a preview address.
  - Usage alerts in Cloudflare.
  - Confirm the account is on Workers Paid.
  - The user's play-through.

---

### assets_v2 rebuild — the game on the new art (done 2026-11-17)

Run in one cloud session with the inputs copied in from Sathvik's Mac, on Sathvik's instruction to use
my recommendations for the eight decisions (§12) and not stop between phases. All five suggested
phases are in, as a series of commits on `assets-v2`.

- **Importer and rendering.** `tools/import-assets.ts` reads `../assets_v2` and exports the runtime set:
  942 WebP files, 27.6 MB (screens at 1280×720, props, 14 species × their looks, 8 bosses with idle and
  attack sheets, 14 NPCs with talk sheets, avatar clips, hair and face layers, 25 hats, VFX strips,
  world map, battle backgrounds), plus the data under `src/data/v2/` and reference copies of the art
  set's docs and scripts in `docs/assets_v2/`. The canvas draws the 640×360 stage at 1280×720, smooth.
  The production build is 31 MB in all; about 4.8 MB of art is needed before Ledgerhold shows.
- **World.** `tools/seed-rooms.ts` seeds `src/data/rooms/<place>.json` for Ledgerhold (9 screens) and
  the 7 districts (2×2 each) from the art set's exits, spawns and collision, and places NPCs, monsters
  and waystones. Places are joined only by the world map (HUD 🗺️ button or a waystone), which
  teleports you to the place's waystone. Props are sprites sorted by their anchor; the `fronts`
  system is gone. NPCs move their mouths (talk clip) while they speak. Tests flood-fill every screen to
  check nothing is walled off.
- **Battles.** New battle backgrounds; bosses play their idle and attack clips, regular monsters move
  by the motion spec; the art set's VFX strips for casts, hits, shields, coins, defeat and capture.
  `tools/import-monsters.ts` regenerates `monster_attacks.json` for the 22 Vaultspire monsters from
  `src/data/monster-roster.json` (draft names and text) and the old pack's mechanics.
- **Avatar and shop.** The layered avatar is baked per look (skin, costume colour set, hair, face,
  hat) from each clip's head track, ported from `overlay.py`, `recolor.py` and `fit2.py`. Character
  creator in the opening flow and at the Stylist (free); Shopkeeper Bix sells 24 hats by rarity, with
  a try-on preview. Save version 4 with a v3 → v4 migration (tested).
- **Pets, multiplayer, cleanup.** The first win over any monster captures it; pets are chosen in the
  Bag or from Keeper Pip, and can wear a cleared district's look. The look travels as six indexes
  (`a`) and a pet-look index (`pl`), validated on both sides; the server's screen list is updated.
  Old pixel art, the PixelLab extras, the code-drawn hats and the old importer are removed.
- **UI.** The art set's navy UI kit, scoped to the game (`.mq-game`); axe finds no serious problems.
- **Tests:** typecheck clean; 135 unit tests and the server tests pass; all e2e tests pass, including
  the multiplayer ones against the local server (`MP_E2E=1`).

**Needs Sathvik:**
- **Redeploy the multiplayer server** (`wrangler deploy` for staging, then production) before this
  branch goes live: the old server doesn't know the new screen names, so classes wouldn't see each
  other. Single-player works either way.
- **Review the drafts:** monster names' attack text and lessons (`monster-roster.json`), the
  topic-to-district mapping, guide tips and NPC lines (`dialogue.ts`), hat rarities and prices.
- **Playtest on a Chromebook and an iPad.** Headless Chrome (software graphics) draws few frames a
  second with the 1280×720 canvas, so the 60 fps budget still has to be checked on real hardware.
- Known art issues carried from `QA_REPORT.md`: the ranger hat looks like the wizard hat; small hair
  flecks on the bandana, beret and tricorn; big hair can hide raised hands in the cheer clip.

---

### Attack effects, charged spells and boss facing (done 2026-11-17)

On Sathvik's request, carried over from the first build onto the new art (branch `features-on-v2`).

- **Monster attacks.** `src/game/attackFx.ts` gives every attack in `monster_attacks.json` its own
  code-drawn effect (particles, shockwaves, trails and outlined icons drawn on canvases at load),
  tied to what the monster is: the Kraken's tentacles and price-tag wave, the Peacock's eye-spot
  dazzle and balance scale, the Mammoth's frost charge and ice spikes, the Scorpion's chains and
  padlock and tail jabs, the Leviathan's crashing chart line and slow current, the Roc's storm and
  tornado, the Phish Queen's web, the Debt Dragon's lingering violet fire, and one per regular
  monster. A boss plays its attack clip inside one of its attacks and moves by code in the other, so
  its two attacks never look alike; later hits of a multi-hit attack play a short version.
- **Spells.** Each spell has its own effect (rune circle, then a beam, orbs, a whirlpool, a coin rain,
  growing orbs, lightning or crossing slashes). Reduced motion keeps the art set's plain VFX strips.
- **Charged spells.** Spells cost 1–3 right answers (`cost` in `spells.ts`): Budget Beam fires at
  once; bigger spells hit much harder, but the monster gets a free hit after each charging answer, and
  a wrong answer keeps the charge. The card shows the cost and charge pips.
- **Boss facing.** Clips drawn facing right (Debt Dragon, Peacock, Leviathan, Roc idle; Mammoth idle
  and attack) are mirrored in battle so every boss faces the player.
- **Boss demo.** `VITE_BOSS_DEMO=1` builds a picker for any fight with every spell (`src/dev/BossDemo.tsx`);
  it is not in the normal build.
- **Tests:** typecheck clean; unit tests pass, including the charged-spell rules and a test that every
  attack and every spell has an effect.

**Needs Sathvik:** playtest the spell balance (costs and damage) and the effects on a Chromebook.

### The open world: everyone online without a class code (done 2026-11-17)

Sathvik asked for everyone who opens the game to share one world, not only classes with codes, and
chose the open-world option (guests with no teacher) over turning world mode on for every class.

- **Guests.** A save that hasn't joined a class (and isn't set to "Play offline") asks the server for
  a guest token (`POST /api/guest`, 60 per IP per hour) and gets a generated name. The token is kept on
  the device (`localStorage` `mq-guest`), shared by every class-less save there; the server keeps only
  its hash, the name and when it was last used (migration `0003_open_world.sql`).
- **One world.** Guests connect to the same `WorldScreen` shards as world-mode classes. Each guest
  counts as its own class there, so everyone sees everyone (the nearest 15, shards of 40). Classes with
  world mode off still see only classmates, as before.
- **Safety.** Emotes and preset phrases only, the same rate limits, local mute and report. Reports
  about or from guests go to the NHSQA admin view (`reporter_guest`, `target_guest`), which can block a
  guest from the open world on every screen at once (`/api/admin/guests/:id/world`). Guests unused for
  90 days are deleted by the daily clean-up. Privacy policy (draft) updated.
- **Tests:** 3 new server tests (guest tokens and limit, admin block, retention) and a new
  multiplayer e2e test (`openworld.spec.ts`): two guests see each other, a world-mode class sees them,
  a wave reaches the other guest. All multiplayer e2e tests pass against the local server.

**Needs Sathvik:** apply migration 0003 and deploy the server (staging, then production) as in
`server/README.md`. Until then guests just play alone (the game retries quietly every minute).
NHSQA should review the privacy policy change: players with no teacher are now online by default.

### Smoother avatar walk and cleaner hair (done 2026-11-21)

Sathvik found the walk awkward (fast, hopping steps; the back walk swaying) and the hair a little off.
No new art: all of it is in how the avatar is baked (`src/game/avatarBake.ts`).

- **Walk.** The walk clips came from generated video, so the body hopped and drifted. Baking now
  holds each frame's planted foot on the ground and keeps the head (front walk) or the body (back walk)
  on one line, with a small even bob; the near-still frames at the ends are left out of the loop
  (`clipOrder`), and both walks play at 9 fps instead of 14, since each loop holds about six steps.
  Walking sideways (which mirrors the front walk; there is no side view) leans 5° into the direction.
- **Hair.** The front and back hair pieces meet along a straight cut with soft edges, which showed as a
  see-through line beside the face; the back piece's cut edge is made solid and tucked 2 px under the
  front piece. The bald head's teal rim light, which peeked out by the ears, is blended into the outline.
- **Tests:** typecheck clean; unit tests pass; all browser tests pass run one at a time (two timed out
  once with parallel workers on a slow machine, and passed when rerun).

### The game is called Make Bank (2026-11-21)

Sathvik renamed the game: the title screen shows the Make Bank logo (`public/brand/make-bank-logo.webp`,
cut out of the image he sent), and the browser tab, page description and in-game text say Make Bank.
The repo, code names, teacher dashboard and the privacy and teacher-notice pages still say MoneyQuest;
rename those when NHSQA is ready. Browser tests pass one at a time; the pet-follow step in
`cosmetics.spec.ts` sometimes fails on a slow machine, also on the code from before this change.

### Continue and save codes, no accounts (done 2026-11-21)

Sathvik asked about accounts. Most players are under 13, so instead of email-and-password accounts
(which bring COPPA consent, password resets and personal data) the game got:

- **Continue** on the title screen for the save played last (`playedAt`, set when a slot opens). The
  three slots stay, for shared devices.
- **Save codes.** Settings → Save code → "Get a save code" backs up the open slot on the server
  (`POST /api/backup`) and shows a code like `SUNNY-OTTER-482173` (about 860 million codes; 10
  restore tries per IP per hour). The slot then backs up as it changes (`PUT /api/backup`, 20 s after a
  change and when the tab is hidden; paused by Play offline). Title → "Have a save code?" loads it into
  a free slot under a nickname typed on that device (`POST /api/backup/restore`). The nickname and class
  membership are stripped before sending (and again by the server); only a keyed hash of the code is
  stored; unused for 400 days → deleted. Migration `0004_save_codes.sql`; save format v5 (`playedAt`,
  `backup`), with a migration test. Privacy policy (draft) updated.
- **Play offline for everyone.** The switch was only shown to class members; players without a class
  (in the open world) now have it too.
- **Tests:** 4 new server tests; new e2e `savecode.spec.ts` (code on one device, loaded on another);
  smoke test expects Continue. All pass (three slow-machine timeouts passed on rerun).

**Needs Sathvik:** apply migration 0004 and deploy the server (staging, then production).

### The Stock Board (done 2026-11-21)

Sathvik asked for a pretend stock market at the notice board in Ledgerhold's plaza. Walk up to it and
press Space ("Open the Stock Board"; the board's `ui:quest-board` hotspot from the art set).

- **Stocks** (`src/core/market.ts`): six made-up companies from steady (Bookworm Books) to wild (Rocket
  Rides), plus the Vault 6 Fund (the average of all six, to show diversifying). Names, blurbs and the
  tips are DRAFTS. Prices change once a minute from a fixed formula of the clock (layered smooth
  noise), so everyone sees the same prices, a chart of the last hour is free, and prices move while the
  game is closed. They wander within a range (never 0, never runaway); risky stocks swing more.
- **Trading** with game coins, whole shares (1, 5 or 10 at a time), at the minute's price. Trades use
  the later of the device clock and the last trade, so setting the clock back gains nothing (setting it
  forward can still peek ahead; it's pretend money). Selling doesn't count toward `coinsEarned` (the
  class leaderboard counts coins won in battle).
- **Save format v6** (`market: { holdings, lastTrade }`) with a migration test. Save codes back it up.
- **Tests:** market unit tests (prices repeatable and bounded, risk ordering, buy/sell, refusals,
  clock-back) and an e2e test (walk to the board, Space, buy and sell).

### The Daily Wheel (done 2026-11-21)

Sathvik asked for a once-a-day coin wheel from the NPC by the fountain (Headmaster Goldwhisker).
After his usual advice he offers "Spin the wheel!" / "Maybe later"; once spun, he says to come back
tomorrow. The wheel (`src/core/wheel.ts`, `src/ui/Wheel.tsx`) has eight slices (5, 10, 15, 25, 50
and a rare 100 coins; weighted so small prizes are common). The prize is picked and saved the moment
the spin starts, so closing mid-spin can't re-roll it; one spin per calendar day on the device, and a
clock set back before the last spin gives nothing. Wheel coins don't count toward `coinsEarned`.
Reduced motion skips the spin animation. Save format v7 (`daily.spun`) with a migration test; unit
tests and an e2e test; the smoke test now answers "Maybe later".

### Gear: armor, wands and potions (done 2026-11-21)

Sathvik wanted more to spend coins on. Shopkeeper Bix's shop now has a second tab next to Hats:
- **Armor** (Leather Vest, Iron Plate, Crystal Armor, Dragonscale Armor: 50/120/250/450 coins) blocks
  1–4 damage from every monster hit (a hit always does at least 1); the battle shows it as blocked.
- **Wands** (Oak, Silver, Crystal, Star: same prices) add 1–4 to every spell's damage (before level
  scaling, like a pet's bonus).
- **Healing Potions** (30 coins, carry up to 5): drunk by themselves once a battle when health falls
  below a third, healing 40%; one is used up only if it was drunk (win or faint).
One armor and one wand are in use at a time; bought gear is put on at once, and owned gear can be
switched. Names, prices and strengths are DRAFTS (`src/core/gear.ts`); armor icons are drawn in SVG,
wands and potions use emoji (no art generated). Bix's lines mention gear. The battle shows
"Armor −N", "🪄 +N" and potions left. Save format v8 (`gear`) with a migration test; unit tests (buying,
equipping, potion limit, armor and wand in battle, one potion per battle) and an e2e test.

### Music (done 2026-11-21)

Sathvik's own songs, made with Suno and downloaded by him (`public/music/`, AAC, about 3 MB):
"Adventure Awaits" loops on the title screen and while exploring, the fight song loops in every
monster and boss battle, and the victory song plays once on a win (silence after fainting until you
leave). `src/music.ts` crossfades between them, loads each song only when it's first needed, starts
after the first tap or key press (browsers block sound before that), drops to a quarter while text is
read aloud, pauses when the tab is hidden, and follows a Music switch (in Settings and a 🔊 button
on the title screen) kept on the device. Sound effects are still not in the game. E2E test
`music.spec.ts` checks which song plays and that the switch turns it off.
If the songs were made on Suno's free plan, its terms may limit use outside Suno: Sathvik to check.

### Phones (done 2026-12-22)

Phones now get a layout of their own (`src/ui/useStage.ts`, `App.tsx`). Held sideways (the way to
play), the canvas fills the screen and the menus, HUD, shop and battle cards are scaled down with CSS
`zoom` to fit the short height (never below 62%); the arrows stay full size for thumbs, the action
button moves to the bottom right with no "Space" label on touch screens, and the arrows hide while a
panel is open. Held upright (narrower than 600 px), a "Turn your phone sideways" screen
(`src/ui/RotatePrompt.tsx`) asks to rotate, with "Play upright anyway", which keeps the canvas on top
and gives the menus the rest of the screen. iPads are unchanged. **Update (same day):** turning sideways is now required on phones (no
"play upright" option, at the user's request: in India the game is mostly played on phones); the
menus scale with a CSS transform instead of `zoom` so every browser draws them the same; where the
browser allows it (Android Chrome) the rotate screen and Settings' Full screen button go full screen
and lock the screen sideways; and a web manifest (`public/manifest.webmanifest`, icons in
`public/brand/`) makes "Add to Home Screen" open the game full screen and sideways. The title screen scrolls when it
doesn't fit; the page uses `100dvh` and no double-tap zoom. E2E test `phone.spec.ts` checks both
ways of holding the phone.

### More questions (done 2026-12-22)

Players said they kept seeing the same questions: each battle pool had only 11 (15 per topic and
band, minus the 4 held out for the Money Check). 300 new questions, 25 per topic and band, are in
`src/data/questions-extra.json` (game-side, edited by hand, ids ending `-Xnn` so they never clash
with the CSV bank), joined to the imported bank in `src/data/bank.ts`. Battle pools now have 36.
The Money Check forms are unchanged. **AI-written drafts: Sathvik to review** (the note in the file
says so). Saves need no migration: a pool's bag picks up the new questions when it next refills.

### Duels (done 2026-12-22)

Players asked to fight each other. Tap another player's name tag (a classmate, or anyone in the open
world) → "Challenge to a duel" with a bet of 0 (for fun), 10, 25, 50 or 100 coins (decided by the
user: turn-based, coins bet). The other player has 20 s to accept (only if they have the coins).
Each has 3 hearts; they take turns, each answering a question from their own grade band (battle
questions, Money Check held out), 20 s per question; a right answer takes one of the other's hearts.
Both see every question, the right answer and its explanation. First to 0 hearts loses; after 20
questions the one with more hearts wins (equal: a tie). Giving up or leaving loses. Both bets go in
when the duel starts; the winner gets both, a tie returns each bet; if the connection is lost
mid-duel the bet comes back. The server (`server/src/duels.ts`, used by both the class room and world
screens) picks the questions and checks the answers; coins stay in each game's save, so no save
change. Rules and timings: `src/net/duel.ts`; UI: `src/ui/Duel.tsx`; wire messages `duel*` in
`protocol.ts` (no free text). Players can't walk while a challenge or duel is open, and show ⚔ to
others while dueling. Tests: `server/test/duel.test.ts`, `tests/e2e/duel.spec.ts` (MP_E2E).
**Needs the server deployed** (an older server ignores challenges; the game stops waiting after 25 s).

## 12. The assets_v2 rebuild (started 2026-11-16)

The pixel art is being replaced by the `assets_v2` set (bold vector cartoon, "Style A"). The prompt
that drives this work is `docs/ASSETS_V2_PROMPT.md`. Work happens on the `assets-v2` branch; nothing
merges into `main` (the live site) until Sathvik says so.

**How this is being run.** Sathvik asked for the build to run in one cloud session with the inputs
copied in from his Mac, told me to **use my own recommendation for all eight decisions**, and to
**not stop between phases**. So the answers below are my picks, not his: each one is open to change,
and anything that is learning text or a label is a draft for his review.

### Decisions (assets_v2)

**1. Rendering.**
- The game's coordinate space stays **640×360**. Every position in assets_v2 (1920×1080 screens) is
  divided by 3 by the importer, so room layouts, collision, walking speed, the edge rules and the
  multiplayer wire format keep their numbers.
- The canvas is drawn at **1280×720** (camera zoom 2) with smooth filtering: `pixelArt: false`,
  antialiasing on, no `image-rendering: pixelated`. The canvas still fills the window at 16:9.
- Art is exported for that size: screens at 1280×720, sprites at 2× their on-screen size.
- Clips use the **16-frame sprite sheets**, not the WebM files. WebM with alpha doesn't play on
  iPad Safari, and sheets are smaller.
- Sizes on the 640×360 stage: player 64 px tall on the overworld and about 110 in battle; pets 40;
  monsters 64 on the overworld and 100 in battle; bosses 96 on the overworld and 192 in battle.
- Text stays React in Fredoka at 18 px or more.
- CLAUDE.md's Rendering section is rewritten to say this. The `fronts` cut-outs go away: props are
  separate sprites sorted by their anchor y, and each screen's `overhang` layer draws above everything.

**2. World and topics.**
- **Ledgerhold** (9 screens) replaces the Coin Academy as the hub. The seven districts open in the
  order on the world map. Travel between places is only through the world map (the HUD map button
  or a waystone), which teleports you to the place's waystone.
- Topics (draft mapping, by the closest theme):

  | # | District | Topic | Why |
  |---|---|---|---|
  | 1 | Coinfall Docks | Spending and Saving | budgets and subscriptions |
  | 2 | The Sprawl | Financial Decision Making | impulse buys against planned choices |
  | 3 | Frostvault | Employment and Income | what you earn against what things cost (the loosest fit) |
  | 4 | Credit Citadel | Credit and Debt | |
  | 5 | Compound Rift | Investing | compound growth |
  | 6 | The Exchange | Risk and Insurance | ups and downs, and protecting against them |
  | 7 | Phish Fens | mixed, all six topics | takes the place of the four bonus zones |
  | final | Debt Dragon, at Ledgerhold's arena gate | mixed | |

- Each district has its **two monster species and its boss**. A boss waits until both are beaten.
- Districts 1–6 open in order, each after the boss before it. **Phish Fens opens after the sixth boss
  and Money Check 2** (the old bonus-portal rule). The **Debt Dragon opens after all seven bosses**.
- Money Check 1 stays in the opening flow. Money Check 2 is taken with the Headmaster in Ledgerhold.
- The four bonus zones have no new art and are retired. Their "mixed questions, weighted to your
  weaker topics" rule moves to Phish Fens and the Debt Dragon.
- Spells unlock in the same order as before, one per topic boss (boss 1 gives the second spell, and
  so on). The Insurance Scroll is sold by The Exchange's guide.

**3. Monster data.**
- `src/data/monster_attacks.json` stays the only file the game reads for monster data, and stays
  generated. A new tool, `npm run import:monsters`, builds it from two inputs:
  - `../MoneyQuest Assets/monsters/monster_attacks.json` (read-only): the mechanics. Each new monster
    takes the effect text, damage and effect rule of one old monster.
  - `src/data/monster-roster.json` (in the repo, edited by hand): the new roster. For each monster:
    its district, its art, its name, which old monster it takes its mechanics from, and new attack
    names, descriptions and lessons. **Those texts are AI drafts for review.**
- Ids follow the old pattern: `mon_budget_breaker`, `boss_overspend_kraken`. `effectRules.ts` is
  re-keyed to the new ids, with the same tests.
- CLAUDE.md's rule is reworded to match.

**4. Pets.**
- Pets and monsters are the same creatures. **The first win over any monster captures it.** You pick
  one captured monster as your pet at the Pet Trader in Ledgerhold or in the Bag.
- Regular monsters give +2 damage. **Bosses are legendary pets: +4.** The shop no longer sells pets.
- Skins: a captured monster starts in its home look. Beating a district's boss unlocks that
  district's look for every captured monster. They are cosmetic only.
- The `fire` look is not used as a skin, except for the Bull Calf (below).

**5. Bull Calf and Laurel Wreath.**
- **Bull Calf (`pet-bull`)** is drawn as the Hype Bull in its `fire` look at a smaller size. That
  look appears nowhere else, so the reward pet is visibly its own thing. It stays legendary,
  reward-only, visible in the Bag as a locked prize, and `buy()` refuses it (tested).
- **Laurel Wreath** keeps the id `hat-laurel`; its art comes from the `laurel-wreath` folder. The
  importer maps the id, the game never renames it.
- The reward code files are untouched.

**6. Customization, economy and saves.**
- The character creator (in the opening flow, and at the Stylist in Ledgerhold any time, free):
  skin, eyes, hairstyle, hair colour and face.
- **Hats:** 24 for sale at the Shopkeeper, priced by rarity (drafts): common 40, rare 80, epic 140,
  legendary 220 coins. The Laurel Wreath is never sold. Rarity labels are drafts.
- **Costume colour sets are earned, not bought:** Arcane Blue from the start, and one more for each
  district boss beaten (seven bosses, seven sets). Coins are for hats.
- Save version 4. New fields: `look` (indexes into the option lists: skin, eyes, hair, hair colour,
  face, costume), `progress.captured`, `inventory.petLook`. `progress.tamed` goes away.
- Migrating a version-3 save:
  - Zones cleared carry over **by count**: someone who cleared three zones has the first three
    districts cleared, with those districts' monsters beaten and captured. Regular monsters beaten
    in an unfinished zone carry over by count too.
  - Hats: `hat-top`, `hat-wizard` and `hat-crown` become the new top hat, wizard hat and crown.
    `hat-laurel` stays.
  - Pets: each bought or tamed pet becomes one captured monster, by a fixed table. Professor Owl
    becomes the Volatility Roc. The Bull Calf stays the Bull Calf.
  - Level, XP, coins, spells, question history, Money Check results, redeemed cards, settings and
    class membership are kept as they are.

**7. Multiplayer.**
- The look travels as **numbers only**: `a: [skin, eyes, hair, hairColour, face, costume]`, each an
  index checked against the list lengths on both sides, plus the hat and pet ids already sent and a
  pet-look index. The lists are append-only, like emotes and phrases. No free text is added, so the
  privacy rules hold.
- The screen list in `protocol.ts` changes to the new screens, so **the server must be redeployed**
  (`wrangler deploy`, which only Sathvik can do) before multiplayer works with the new art. Until
  then the game plays single-player and carries on quietly, as the rules require.
- The teacher dashboard's zone and monster names come from the same lists and change with them.

**8. Old art.**
- When nothing uses it (Phase 5), the game drops the old pixel art in `public/assets/`, the `fronts`
  system, the old room layouts, the code-drawn hats, the PixelLab extras and the old importer. Git
  history keeps all of it.
- `../MoneyQuest Assets/` stays a read-only input (the monster importer reads it).
  `assets-src/v1/` stays in the repo untouched: it is the only copy of the v1 art.
- PixelLab is no longer used, so no generations are needed.

### Where things run

- The importers read folders that sit next to the repo: `../assets_v2`, `../MoneyQuest Assets/` and
  `../make-bank-question-bank.csv`. They are not in the repo. Everything the game and the tests need
  from them is exported into the repo by the importers.
- `npm test` and `npm run typecheck` pass in a plain clone with none of those folders: tests that
  need an input skip with a message when it is missing.
