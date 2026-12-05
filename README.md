# VeriTau — Evidence agent for prediction markets, powered by Bittensor

**2026 Bittensor Global Hackathon · Track 3 — Build with Bittensor Subnets**
Deadline: submission closes **12 Jan 2027, 23:59 UTC+8 (22:59 +07)**.
Hackathon page: https://www.hackquest.io/hackathons/2026-Bittensor-Global-Hackathon

## One-sentence pitch

Paste a prediction-market question; VeriTau finds the **primary official record**
that decides it, does the arithmetic, and returns a verdict with citations —
with every reasoning step run on a different Bittensor subnet.

## How it works

```
Question
  │  0. Live subnet registry (metagraph.sh — no key, verified live)
  ▼
  1. Planner — SN 64 Chutes: resolution criterion + primary source + queries
  2. Searcher — SN 22 Desearch: live web + X search for the primary record
  2b. Data — SN 13 Data Universe: on-demand X/Reddit posts (leads only)
  3. Fetchers — direct HTTP to the primary record (Wikipedia siteinfo,
     NWS + Open-Meteo forecasts, Pegelonline/BfG, Node.js + Go release
     indexes, World Bank CPI, CoinGecko BTC). No LLM involved.
  3c. Forecaster consensus — SN 6 Numinous: live DKG round + deep-research
      lookup for the question (no key needed). A cross-check signal, never
      the verdict; often the honest answer is "no matching forecast".
  3b. Deterministic check — src/evidence/verdict.mjs: arithmetic the judges
      can verify without trusting the LLM. Decides YES/NO only when the
      primary record itself settles the question (a release index listing
      the version; a count already at/above target; a current price vs a
      threshold). Future-threshold questions stay UNCLEAR with the gap
      and the recent trend shown in numbers.
  4. Reasoner — SN 64 Chutes: verdict YES/NO/UNCLEAR + calculation
  5. Verifier — SN 64 Chutes, second model: independent second opinion
```

**4 distinct Bittensor subnets → +8 multi-subnet bonus points** (Track 3:
1 subnet +0, 2 +3, 3 +6, 4 +8, 5+ +10). SN 1 Apex was dropped on
2026-12-05: its chat API is retired — docs page deleted, live spec has no
chat endpoint (see `research/gateways.md` §5b) — so the verifier is a second,
different model on SN 64, labelled as such. The 4th subnet is SN 6
Numinous (forecaster consensus), verified live 2026-12-05 with no key —
see `research/fourth-subnet.md` for the full candidate audit (SN 96
Verathos and SN 28 SayGM are documented there as future 5th-subnet
options, SN 19 blockmachine and SN 32 ItsAI were checked and rejected).

### Why primary records?

Lesson from Hạnh's Gensyn/Delphi evidence agent (18 submissions, 2026-12):
widely-reported news is almost always duplicate — only primary-record
forecasts and calculations earned rewards (e.g. the BfG Rhine forecast).
VeriTau therefore quotes the official statistic/forecast itself, with URL
and fetch time, and the verdict must show its working in numbers.

## Subnets — verified live 2026-12-05 (see `research/subnets.md`)

| NetUID | Subnet | Role | How it is called |
|---|---|---|---|
| 64 | Chutes (Rayon Labs) | Planner + reasoner + verifier LLM | `https://llm.chutes.ai/v1` (OpenAI-compatible, `CHUTES_API_KEY`). Model list verified live, no key needed to list; cheapest $0.039/1M input, no free tier, no TAO needed. |
| 22 | Desearch | Searcher (web + X search) | `https://api.desearch.ai` (`DESERACH_API_KEY`), ~$1/1,000 searches. Falls back to DuckDuckGo, labelled, without a key. |
| 13 | Data Universe (Macrocosmos) | Social data depth (X/Reddit) | Constellation API (`MC_API` key), $5 free credits reported. Skipped, labelled, without a key. |
| 6 | Numinous | Forecaster consensus (DKG rounds + deep-research) | `https://api.numinouslabs.io` — **no key needed**: health, DKG rounds/board and deep-research all verified live 2026-12-05. `NUMINOUS_API_KEY` only for the key-gated predictions endpoint (key obtainability unverified). |

**Dropped, not usable:** SN 1 Apex (chat API retired — docs page deleted,
live spec has no chat endpoint; see `research/gateways.md` §5b), Corcel
(SN 18 Cortex.t — API host returns empty replies from this VM, and SN 18 is
now Zeus anyway), SN 19 blockmachine (registry API only — no inference
endpoint; see `research/fourth-subnet.md`), SN 32 ItsAI (AI-detection API,
Enterprise-gated keys, not relevant to evidence), SN 4 Targon (now GPU
rental, no inference API). Taostats (`api.taostats.io/v1`, free tier 10k credits/mo,
key required) and Bittensor.ai (`api.bittensor.ai/api/v2`, free 500 req/day)
are verified data-API fallbacks for the registry if metagraph.sh ever fails.

**NetUIDs are slots, not permanent projects.** The classic map is out of
date: SN 5 is now Hone (not OpenKaito), SN 18 is now Zeus (not Cortex.t),
SN 23 is now Trishool (not NicheImage), SN 42 is now CADmind (not Masa).
This repo only claims the four subnets above. Direct dendrite querying
needs a wallet + TAO; all four paths above are plain HTTPS (+ API key
where stated; Numinous needs none).

## Run it

```bash
cp .env.example .env   # fill in keys; NEVER commit .env
node src/cli.mjs "Has Node.js v26.14.0 been released?"
node src/cli.mjs "Will the Rhine water level at Kaub be below 85 cm at 12:00 UTC on Dec 7, 2026?"
node src/cli.mjs "Will English Wikipedia reach 7,275,500 articles by Dec 10, 2026?"
node src/cli.mjs "Is Bitcoin above \$50,000?"
npm test               # 18 tests, no keys needed
npm run serve          # web UI at http://localhost:8080
```

No dependencies, no build step — Node ≥ 20 only. No keys → MOCK mode
(labelled in every output). **Mock mode still decides decidable questions:**
the deterministic check runs on the live primary records, so
"Has Node.js v26.14.0 been released?" returns YES (released 2026-11-30,
LTS Lithium) and "Has Go 1.27.5 been released?" returns NO (newest stable
is go1.27.4) — both with the calculation shown. Future-threshold questions
(Rhine, Wikipedia, BTC) stay UNCLEAR with the gap and trend in numbers.

## Worked examples (all with live primary-source data, 2026-12-05)

| Question | Verdict | Why |
|---|---|---|
| Has Node.js v26.14.0 been released? | YES (0.95) | Official release index lists v26.14.0, 2026-11-30, LTS Lithium — `examples/node-mock.json` |
| Has Go 1.27.5 been released? | NO (0.95) | Not in the official release history; newest stable is go1.27.4 — `examples/go-mock.json` |
| Is Bitcoin above $50,000? | NO (0.90) | CoinGecko live price below the threshold at fetch time — `examples/bitcoin-mock.json` |
| What was US consumer price inflation in 2024? | UNCLEAR (fact given) | World Bank: 2.95% in 2024 — `examples/cpi-mock.json` |
| Rhine at Kaub below 85 cm on Dec 7? | UNCLEAR | Live Pegelonline level + 24h trend, gap shown — `examples/rhine-mock.json` |
| Wikipedia 7,275,500 articles by Dec 10? | UNCLEAR | Live siteinfo count, gap + articles/day needed — `examples/wikipedia-mock.json` |
| Central Park low below 32°F on Dec 10? | UNCLEAR (0.40) | Two live forecasts (NWS + Open-Meteo): Dec 10 low 41.8°F, gap +9.8°F — a forecast is not the settled record — `examples/weather-mock.json` |
| US sanctions on Russia in Dec 2026? | UNCLEAR (0) | Numinous SN 6: deep-research found no matching storyline, but the live DKG round is forecasting the United States and Russia entities — `examples/numinous-mock.json` |

## Environment variables

| Variable | Needed for | Without it |
|---|---|---|
| `CHUTES_API_KEY` | Live LLM (planner/reasoner/verifier, SN 64) | Mock mode (labelled); deterministic verdicts still work |
| `DESERACH_API_KEY` | Live search (SN 22 Desearch) | Best-effort DuckDuckGo fallback, labelled |
| `MC_API` | Social data (SN 13 Data Universe) | Step skipped, labelled |
| `NUMINOUS_API_KEY` | Forecaster predictions endpoint (SN 6, key-gated) — optional | Not needed: DKG rounds + deep-research work with no key |
| `BITTENSOR_AI_API_KEY` | Registry fallback (optional) | metagraph.sh registry works key-free |

All keys are pay-as-you-go with no TAO and no wallet. See `.env.example`.

## Costs (if all keys are set)

Chutes pay-per-token (cheapest $0.039/1M in) + Desearch ~$1/1,000 searches
+ Macrocosmos $5 free credits reported. A demo run costs a few cents;
a day of heavy testing is a few dollars. No TAO, no wallet, no testnet.

## Repo map

- `src/agent.mjs` — the pipeline (plan → search → fetch → forecaster consensus → deterministic check → reason → verify)
- `src/adapters/` — one file per subnet: `gateway.mjs` (SN 64 Chutes),
  `desearch.mjs` (SN 22), `dataverse.mjs` (SN 13), `numinous.mjs` (SN 6),
  `registry.mjs` (live metagraph.sh registry), `mock.mjs`
- `src/evidence/fetchers.mjs` — primary-record fetchers (Wikipedia, NWS +
  Open-Meteo forecasts, Pegelonline Rhine, Node.js/Go indexes, World Bank CPI, CoinGecko BTC)
- `src/evidence/verdict.mjs` — deterministic verdict engine (no LLM):
  parses the question's threshold/version/count and checks it against the
  fetched primary records; decides YES/NO only when the record settles it
- `src/cli.mjs`, `src/server.mjs`, `public/index.html` — CLI + web UI
- `research/` — subnet + gateway verification notes, incl. `fourth-subnet.md`
  (SN 6 verdict + rejected/optional candidates)
- `examples/` — sample outputs (mock mode, labelled)
- `PLAN.md` — milestones to 12 Jan, what's done, what's blocked

## GitHub — ready to push (not pushed yet)

The repo is initialised locally (`git init`, first commit on `main`,
author Hoàng Nguyễn <hanhphuong02848@gmail.com>). To publish it under
Hạnh's GitHub account, create an **empty public repo** named `veritau`
on github.com/Nguyenhuong74, then run:

```bash
cd ~/workspace/bittensor-agent
git remote add origin https://github.com/Nguyenhuong74/veritau.git
git push -u origin main
```

`.env` is gitignored; no keys, wallets or Delphi/Gensyn credentials are
in the repo. Do not push before the empty repo exists — pushing to a
non-existent remote will fail, and nothing here creates GitHub repos.

## What is NOT in this repo

No Delphi/Gensyn keys, wallets or accounts — this is a Bittensor project
and submits nothing to Gensyn/Delphi. No credentials of any kind.
