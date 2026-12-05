# VeriTau — HackQuest submission text

**Hackathon:** 2026 Bittensor Global Hackathon, Track 3 — Build with Bittensor Subnets.
**Submission closes:** 12 Jan 2027 23:59 UTC+8 (22:59 +07). Judging 13–16 Jan, winners 19 Jan.
**Team:** Hoàng Nguyễn (solo), hanhphuong02848@gmail.com, GitHub Nguyenhuong74.
**Repo:** https://github.com/Nguyenhuong74/veritau (public; create the empty repo first, then push — see "GitHub push" below).

## Project name

**VeriTau**

## One-sentence pitch

Paste a prediction-market question; VeriTau finds the primary official record
that decides it, does the arithmetic, and returns a verdict with citations —
with every reasoning step run on a different Bittensor subnet.

## The problem

Prediction markets need evidence, not opinions. Today an agent that "finds
evidence" usually returns a news article or a model's guess: widely-reported
news is almost always already known (and therefore worthless as evidence),
and a confident-sounding answer with no source cannot be checked. Traders,
market creators and researchers need a verdict they can verify in numbers,
traced to the official record that actually settles the question.

## The solution

VeriTau is an AI evidence agent that runs a fixed pipeline and shows its
working at every step:

1. **Plan** — parse the question into a resolution criterion, the primary
   source that decides it, and the search queries.
2. **Search** — find the primary record live on the web and on X.
3. **Fetch** — pull the official record itself (release index, official
   statistic, government forecast, gauge reading), never a news summary.
4. **Forecaster consensus** — cross-check against live decentralised
   forecasts.
5. **Deterministic check** — do the arithmetic against the record in plain
   code the judges can verify without trusting any LLM. YES/NO only when
   the record itself settles the question.
6. **Reason + verify** — an LLM reasoner writes the verdict, and a second,
   different LLM model independently verifies it.

Every output carries the source URL, the fetch time, the calculation, and a
confidence — and when the record does not settle the question, VeriTau says
UNCLEAR with the gap in numbers instead of guessing.

## How it uses Bittensor subnets (4 distinct subnets → +8 multi-subnet bonus)

| NetUID | Subnet | What VeriTau uses it for |
|---|---|---|
| 64 | Chutes (Rayon Labs) | Planner, reasoner and verifier LLM — three roles, three pinned models, all inside hardware-attested TEEs |
| 22 | Desearch | Searcher — live web + X search to find the primary record |
| 13 | Data Universe (Macrocosmos) | Social-data depth — on-demand X/Reddit posts as leads pointing at primary sources |
| 6 | Numinous | Forecaster consensus — live DKG forecasting rounds + deep-research storyline lookup as a cross-check signal (never the verdict) |

All four were verified live from the build machine on 2026-12-05; the
verification notes are in `research/subnets.md`, `research/gateways.md` and
`research/fourth-subnet.md`. NetUIDs are slots, not permanent projects — the
classic NetUID map is out of date (SN 5 is now Hone, SN 18 is now Zeus,
SN 23 is now Trishool), and this project only claims the four subnets above.
SN 1 Apex was checked and dropped: its chat API is retired (docs page
deleted, live spec has no chat endpoint), so the verifier runs as a second
model on SN 64, labelled as such.

## What makes it different

- **Primary records, not news.** The verdict must come from the official
  statistic, forecast or release index itself, with URL and fetch time.
  This is a lesson learned the hard way: in the Gensyn/Delphi Evidence
  Mining hackathon (18 submissions), widely-reported news was almost always
  duplicate — only primary-record forecasts and calculations earned rewards
  (e.g. the BfG Rhine forecast, which paid $1.27 USDC.e).
- **Honest UNCLEAR verdicts.** Future-threshold questions stay UNCLEAR with
  the gap and the recent trend shown in numbers (e.g. Rhine at Kaub, live
  level 97 cm vs an 85 cm threshold; Wikipedia 7,273,383 articles vs a
  7,275,500 target). No invented confidence, no guessing.
- **Deterministic check separate from the LLM.** The arithmetic lives in
  plain code (`src/evidence/verdict.mjs`), so a judge can verify a verdict
  without trusting any model output.
- **Multi-subnet by design, not by decoration.** Each subnet does a
  different job in the pipeline (plan / search / social depth / forecaster
  consensus), and the UI shows which subnet produced each step.

## Target users

- Prediction-market traders and market creators (Polymarket, Delphi,
  Manifold-style markets) who need checkable evidence before placing or
  settling a bet.
- Researchers and journalists who need a sourced, arithmetic-backed answer
  to a verifiable question.
- Bittensor builders who want a working example of composing several
  subnets into one product.

## Growth / go-to-market plan

- **Ship the demo where the users already are:** post worked examples
  (Rhine, Wikipedia, Node/Go releases, BTC, CPI) as short threads on X,
  each showing the verdict, the calculation and the primary source.
- **One-click market questions:** a public demo page where anyone pastes a
  market URL and gets an evidence report — the fastest way for traders to
  try it without installing anything.
- **Grow the subnet count:** add a 5th subnet for the +10 bonus (best
  candidate: SN 96 Verathos, which returns a signed probability for yes/no
  questions) once its API key is available.
- **Grow the source library:** add more primary-record fetchers (official
  CPI releases, sports/official standings, election results) so more
  market categories are covered out of the box.
- **Community:** publish the subnet-verification notes (NetUID audit,
  dropped subnets, honest limits) so other Track 3 builders can reuse the
  research instead of repeating it.

## Current status — read this before judging

**Honest state of the prototype (2026-12-05): it runs in labelled mock
mode.** The pipeline, the deterministic verdict engine, the web UI and the
8 worked examples with live primary-source data all work, and the tests
pass — but there are no API keys yet, so the LLM steps (planner/reasoner/
verifier on SN 64) and the Desearch/Data Universe steps run as labelled
mocks or clearly-labelled fallbacks, and SN 6 Numinous runs live without a
key. **Live subnet calls need API keys:** `CHUTES_API_KEY` (Chutes, SN 64),
`DESERACH_API_KEY` (Desearch, SN 22) and `MC_API` (Macrocosmos, SN 13).
All three are pay-as-you-go, need no TAO and no wallet; a demo run costs a
few cents. Adding the keys turns on live mode with no code changes.

## Demo plan (video, 2–3 minutes)

1. (0:00–0:20) The problem in one line + the UI: paste a market question.
2. (0:20–1:10) Question 1 — "Has Node.js v26.14.0 been released?": run
   end-to-end, show the subnet badges (SN 64 plan, SN 22 search, SN 13
   data, SN 6 consensus), the official release index as the primary
   record, and the YES verdict with the calculation.
3. (1:10–2:10) Question 2 — "Will the Rhine water level at Kaub be below
   85 cm on Dec 7?": live Pegelonline reading, the 24h trend, and the
   honest UNCLEAR verdict with the gap in centimetres.
4. (2:10–2:30) The evidence report: citations, fetch times, confidence,
   and the labelled mock-mode note where keys are missing.

## How to run

```bash
cp .env.example .env   # fill in keys; NEVER commit .env
npm test               # 18 tests, no keys needed
npm run serve          # web UI at http://localhost:8080
node src/cli.mjs "Has Node.js v26.14.0 been released?"
```

No dependencies, no build step — Node ≥ 20 only. Environment variables:
`CHUTES_API_KEY` (SN 64, live LLM), `DESERACH_API_KEY` (SN 22, live
search — note the repo's spelling), `MC_API` (SN 13, social data),
`NUMINOUS_API_KEY` (SN 6, optional — DKG rounds + deep-research work
without a key). Without keys, mock mode is labelled in every output.

## GitHub push (not pushed yet — do this first)

Create an **empty public repo** named `veritau` on
github.com/Nguyenhuong74, then run:

```bash
cd ~/workspace/bittensor-agent
git remote add origin https://github.com/Nguyenhuong74/veritau.git
git push -u origin main
```

`.env` is gitignored; no keys, wallets or Delphi/Gensyn credentials are in
the repo. Or upload the provided `veritau-export.zip` through the GitHub
web UI (it contains the same files, without `.git`).

## HackQuest project creation checklist

- [ ] GitHub repo `Nguyenhuong74/veritau` public, README + install docs visible
- [ ] Demo video recorded (2–3 min, plan above) and linked
- [ ] Create project on HackQuest, pick Track 3 — Build with Bittensor Subnets
- [ ] Paste the pitch, problem/solution and subnet table above into the
      project description; paste the GTM bullets as the pitch/GTM summary
- [ ] Link repo + demo video
- [ ] Submit before **12 Jan 2027 22:59 (+07)**
