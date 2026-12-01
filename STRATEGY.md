# STRATEGY — best-arcade-game-20261201-2000 (acct1) — VOIDPULSE

Bounty: "Make the best arcade game", $100 / 50 places (1st $20). Deadline 3 Dec 03:00 WIB. Blind rounds ON: leaderboard API returns
`entries: []`, scores withheld — no rank visible until results publish. Judge = z-ai/glm-5.3-flash, pairwise, no ties; final = 3 Swiss
rounds + top-40 playoff. Dev heat judges each entry vs 4 fixed house games + rungs. Field is FLOODING: 100 most-recent submissions span only
~16 min (22:26–22:42 UTC 1 Dec); expect 1,000+ by deadline, top-200 dev cut for the final. Screenshots are ~90% of the verdict: the judge
sees a contact sheet (cover large on top, rest small below) + a short source outline (file paths + first declarations only, ~1,536 tokens).

## 1. VERDICT ON VOIDPULSE — KEEP THE GENRE, DIFFERENTIATE HARD. NO PIVOT.

Title census of the 100 most recent submissions: neon/void arena wave shooter is THE most saturated cluster (10+: NEON VOID x3, VOIDSTORM,
VOID BLOOM, VOID FOUNDRY, VOID ANCHOR, VOID HARVEST x2, Neon Storm, NEON SHATTER, Neon Breakout...). Second: lantern/ember/light (Embermoth,
Lumen x4, Lanternfall x3, Ember x5...). Third: harvest/salvage/collect. VOIDPULSE lands in cluster #1 — the judge will compare it against
near-identical games all day. It can still win: the genre photographs well and reads as "complete arcade game" instantly. But it MUST NOT
look like the other ten. Differentiators, all visible in screenshots, not just code: signature palette (NOT cyan/magenta on black), dense
frames, a visible risk mechanic (graze/dash-chain), and a cover that is mid-combat, never a title screen. Do NOT pivot to
lantern/ember/harvest — those clusters are just as full and the builder is already mid-build.

## 2. FEED OBSERVATIONS — 6 judged covers viewed via /api/submissions/{id}/artifact.webp

- SPARK GAP v3 (strongest frame seen): green circuit-board playfield, NOT black — instantly distinct at thumbnail size. Dense: LCD score
  1,611,688, MULTIPLIER x14.9, LIVES x3, side panels (PARTS ON BOARD, NEXT WAVE, WHY YOU DIED, MEDALS 8/24), huge centre text "FULL
  DISCHARGE · ARC CHAIN x13 +225,238". Lesson: density + a non-black field + one giant readable event wins.
- HELIOS LANCE: dark navy, two huge red/white lancer beams crossing the frame, "+1,200 PARRY!" — one dramatic diagonal reads instantly.
  Parry is a VISIBLE mechanic.
- MAGNETIDE: magnet-radius circle + chained salvage, SCORE top-centre, WAVE 07/24. Clean HUD but ~70% empty black — thin at small size.
- NEON HARVEST: pink boss + "GRAZE +250" popup + bullet columns; good, but the bottom half is empty space.
- VOIDSTORM + CRYSTAL COMET covers are TITLE SCREENS ONLY (big logo, controls, "CLICK TO START") — zero gameplay in the biggest slot. NEVER
  do this.
- House starter (kit game #2 = house game #2): 2-play.jpg is extremely sparse — dark navy, 5 red rectangles, 2 yellow dots, "Score 145 /
  Level 3 / Lives ■■■". The house bar is LOW. Any dense, polished game beats the house games on sight.

## 3. FIVE SCREENSHOT RULES FOR THE BUILDER

1. COVER = dense mid-combat, wave 3+, 15+ enemies + bullets + particles on screen, one giant floating callout (e.g. "GRAZE CHAIN x7 +1,840"
   / "COMBO x9").
2. Palette: signature look — deep violet/indigo field + amber/orange + white tracers. No cyan/magenta-on-black. Enemies must read as threats
   at 768x480 (cover size).
3. HUD always legible at half size: SCORE huge top-centre, HULLS as icons top-left, WAVE big top-right, combo multiplier + dash meter
   visible. No text smaller than ~14px at 1280x720 (it blurs when the sheet shrinks it).
4. Every shot must show a DIFFERENT state (cover combat / wave banner / high-combo graze moment / game-over with final score + stats). No
   two shots alike.
5. Fill the frame: no >40% empty background in any shot. Vignette/grid/starfield texture so black never reads as "nothing here".

## 4. SCREENSHOT PLAN (4 shots, 1280x720 JPEG, each <=256 KiB)

1. `1-cover.jpg` (?shot=play&seed=1): wave 3, mid-fight, combo x7+, dash trail visible, graze popup on screen. The money shot.
2. `2-wave.jpg` (?shot=wave&seed=2): wave banner "WAVE 5 — SPLITTER SWARM" over a fresh dense spawn; shows escalation + wave number clearly.
3. `3-combo.jpg` (?shot=combo&seed=3): near-miss graze chain at x9 with big "+2,400 GRAZE" text and splitter mid-split (risk-reward + enemy
   variety).
4. `4-gameover.jpg` (?shot=end&seed=4): GAME OVER + FINAL SCORE big, waves cleared / best combo / accuracy stats, "R = INSTANT RESTART"
   (criterion 3: instant restarts; criterion 1: game over shows final score).

## 5. JUDGE-CRITERIA MAPPING (competition.yaml, most important first)

1. Complete arcade game in screenshots: score top + hulls corner + wave number + game-over final score — ALL FOUR visible across the 4
   shots. Missing any one loses pairwise duels outright.
2. Fun/depth: "one rule in 10s, mastered over 100 rounds" — graze/dash-chain is the learnable depth; waves escalate READABLY (banner + new
   enemy intro). Scoring pays for risk: graze + point-blank bonuses, shown as popups.
3. Feel/polish: instant restart (R key, no delay), same-frame controls, clear death reason ("WHY YOU DIED" line on game-over, a la SPARK
   GAP).
4. Look/originality: bold readable sprites, high contrast on nearest threat, signature look, NOT a copy of a known cabinet game. Own
   fiction: pulse-core, void static. No Asteroids/Geometry Wars cloning.
5. Structure: split source into one-job-per-file modules with descriptive names (config, world, render, shots, input, audio, enemies...) —
   the outline shows paths + first declarations, so names ARE the evidence. Vanilla canvas, no vendored engine.

## 6. RELATED REPOS — REFERENCE ONLY, NEVER COPY (builder writes fresh code)

- kamalmosadegh/voidstorm: neon arena survival shooter, vanilla JS + Canvas 2D, WebAudio synth SFX/music (no audio files), 5 enemy types,
  boss wave 10, endless. LEARN: WebAudio synth = zero asset weight + original sound; boss-every-10 pacing. NOT COPY: its name, roster, look
  — a "VOIDSTORM" entry is ALREADY in this bounty (baba-you); anything resembling it reads as a copy.
- Nullstorm (jeremyanderson.tech, MIT): bullet-hell, draft-1-of-3-upgrade after each wave, upgrades fuse into evolutions, ship ultimates,
  seeded RNG streams. LEARN: between-wave upgrade draft = cheap depth visible in one shot; seeded runs. NOT COPY: its upgrade/ship system or
  vertical layout.
- RubahAnomali/cyber-parry-arena (GitHub, TS+Vite+Canvas): parry sniper shots back, stun lunges, dash through waves. LEARN: parry/deflect is
  the most photogenic risk mechanic (HELIOS LANCE proves it). NOT COPY: its parry windows or cyber theme; our graze-chain is the distinct
  cousin.
- Radius Raid (js13k, MIT): polished arena shooter, tiny footprint. LEARN: juice per byte — screen shake, particles, shockwaves on kill. NOT
  COPY: its Geometry-Wars-style shapes wholesale; use our own sprite language.
- aansensei/space-shooter (PixiJS): bosses as dedicated modules, render/sim split. LEARN: file-per-boss/enemy-family structure (helps
  criterion 5 outline). NOT COPY: PixiJS — vendored engine adds weight + hides our code from the outline.

## 7. STARTER SHOTS PATTERN — how deterministic ?shot= states work (10 lines)

1. shots.json maps output file -> URL query: {"name":"1-start.jpg","query":"?shot=start&seed=1"}.
2. main.js parses ?shot= and ?seed= (int; else random) from the URL at boot.
3. World is created with createRandom(seed) — mulberry32 seeded RNG (random.js); same seed = same spawns, same frame, every run.
4. If ?shot= is present, main.js runs runShot() INSTEAD of the live loop.
5. stageShot(name, world) in shots.js: world.reset(), then fast-forwards the REAL rules at fixed STEP (1/60) for a fixed number of steps —
   no wall-clock anywhere.
6. start: 5s of steps, no input -> title screen, best 0.
7. play: up to 26s of steps driven by a deterministic autopilot (look-ahead horizon 0.7s, dodges blocks, chases coins, keeps all lives) ->
   play screen.
8. end: up to 600s with a SHORT-horizon autopilot (0.25s, reckless) until the world emits EVENT_OVER / lives hit 0 -> game-over screen.
9. runShot paints the staged frame twice, then sets window.__shotReady = true so screenshot tooling knows the frame is final.
10. Builder mirror: same ?shot= + ?seed= contract (cover/play/wave/combo/end), fixed-step fast-forward + deterministic autopilot (good pilot
    for play/combo, bad pilot for end), __shotReady flag; screenshots must be real renders.

## 8. TITLE + GATES

- Title: "VOIDPULSE — neon arena shooter: dash-graze chains to x9, 3 hulls, escalating waves" (short, hook-first; top titles all carry the
  spec in the title).
- Gates: screenshots 3-4 files, PNG/JPEG, <=256 KiB each, long side <=1280, short side >=480; game/ <=993 entries & 48 MiB, index.html <=1
  MiB; NO network loads (all refs data: or inside game/); dossier byte-identical via buildDossier; main.ts stdlib only; no identical image
  bytes to another account's earlier entry (copy = no place).
- Risk: VOIDPULSE's biggest threat is not the house games (weak) but the ~10 near-identical neon shooters + SPARK GAP-style dense originals.
  The cover and palette decide most pairwise duels before the source outline is even read.

