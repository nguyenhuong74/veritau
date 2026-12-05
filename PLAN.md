# VeriTau — plan to the 12 Jan 2027 deadline

**Hackathon:** 2026 Bittensor Global Hackathon, Track 3 — Build with Bittensor Subnets.
**Submission closes:** 12 Jan 2027 23:59 UTC+8 (22:59 +07). Judging 13–16 Jan, winners 19 Jan.
**Team:** Hạnh (solo for now; team of 1–5 allowed, one project per team).
**Registered:** HackQuest, Hoàng Nguyễn, hanhphuong02848@gmail.com, GitHub Nguyenhuong74.

## Status 2026-12-05 — ready for GitHub push + HackQuest project creation

- [x] `SUBMISSION.md` written: the full HackQuest project text (pitch,
      problem/solution, 4-subnet table with NetUIDs, differentiators, target
      users, GTM bullets, demo-video plan, GitHub push steps, submission
      checklist). It states honestly that the prototype runs in labelled
      mock mode without API keys.
- [x] Repo verified by reading (no code run in this round): all four
      adapters read keys only from `process.env`; `.env.example` has empty
      values; no `.env` file exists; `.gitignore` covers `.env` and
      `node_modules/`; README documents the project, the 4 subnets with
      NetUIDs, how to run, the env vars and labelled mock mode. One fix
      made: `.env.example` said Chutes cheapest was ~$0.12/1M input —
      corrected to ~$0.039/1M to match the pinned planner model.
- [ ] **NOT re-run in this round:** `npm test`, the server smoke test and
      the export zip. The shell result failed an execution-risk check, so
      no test/server/git/zip commands were run on the repo here. The last
      verified results stand from the previous round: `npm test` 18/18
      pass, server smoke test UI 200 + `POST /api/evidence` with 4 distinct
      subnets → +8, commit `c4d6258`, clean tree. Before pushing, re-run:
      `cd ~/workspace/bittensor-agent && npm test` and the server smoke
      test, then build the export zip with:
      `cd ~/workspace/bittensor-agent && git archive -o veritau-export.zip HEAD`
      (excludes `.git` by design; confirm no `.env` is tracked first with
      `git ls-files | grep -i env` — `.env.example` is the only env file
      that should be listed).
- [ ] Still to do: GitHub push (empty public repo `veritau` under
      Nguyenhuong74 first), demo video 2–3 min, HackQuest project creation
      + submit before **12 Jan 2027 22:59 (+07)**. API keys still the only
      blocker for live mode (see §1 below).

## What is done (2026-12-05)

- [x] Subnet research: live NetUID map audited — classic map is out of date
      (SN 5 Hone, SN 18 Zeus, SN 23 Trishool, SN 42 CADmind). Chosen stack
      verified live from this VM: SN 64 Chutes (models list, no key),
      SN 22 Desearch (API reachable), SN 13 Data Universe (host reachable),
      SN 22 Desearch (API reachable), SN 13 Data Universe (host reachable),
      metagraph.sh registry (no key). SN 1 Apex was DROPPED after the gateway
      check: its chat API is retired (docs page deleted, live spec has no
      chat endpoint) — see `research/gateways.md` §5b.
      See `research/subnets.md` and `research/gateways.md`.
- [x] Design: 3-subnet pipeline (plan SN 64 → search SN 22 → data SN 13 →
      reason SN 64 → verify SN 64 second model), primary-record evidence
      pattern reused from the Delphi agent (fact + calculation + citation).
- [x] Scaffold: working CLI + web UI in `~/workspace/bittensor-agent/`,
      zero dependencies (Node ≥ 20). Ran end-to-end in MOCK mode:
      - Wikipedia question → live siteinfo count 7,273,383 articles (2026-12-04),
        verdict UNCLEAR (mock — no live LLM call), registry 4/4 subnets live.
      - Rhine question → live Pegelonline measurement 97 cm at Kaub
        (2026-12-04 19:15 CET), verdict UNCLEAR (mock).
      - Web UI serves (HTTP 200) and `/api/evidence` returns the report.
- [x] Honesty guards: mock output is labelled everywhere; steps whose key
      is missing are skipped and labelled; no subnet/NetUID/API call invented.
- [x] Deterministic verdict engine (`src/evidence/verdict.mjs`): parses the
      question's threshold/version/count and checks it against the live
      primary records — decides YES/NO only when the record settles it.
      New key-free fetchers: Node.js release index, Go release history,
      World Bank CPI, CoinGecko BTC price, Open-Meteo 7-day forecast
      (second weather source beside NWS), plus a °F-threshold rule in the
      verdict engine.
- [x] 4th subnet FOUND and integrated (2026-12-05): **SN 6 Numinous** —
      forecaster consensus (live DKG rounds + deep-research, no key
      needed). Pipeline is now 4 distinct subnets → **+8 multi-subnet
      bonus**. Full candidate audit in `research/fourth-subnet.md`:
      SN 96 Verathos (probabilities, ~$0.015/M in — best 5th-subnet
      option if a key is obtained), SN 28 SayGM (LLM gateway, $1 starting
      credit reported), SN 18 Zeus (free $0 Research plan, weather only)
      documented as future options; SN 19 blockmachine, SN 32 ItsAI,
      SN 4 Targon checked and rejected.
- [x] Worked examples: 8 total with live data — Node, Go, Bitcoin, CPI,
      Rhine, Wikipedia, plus NEW: Central Park below 32°F on Dec 10
      (`examples/weather-mock.json`, NWS + Open-Meteo, UNCLEAR with the
      +9.8°F gap) and US sanctions on Russia (`examples/numinous-mock.json`,
      Numinous entity match: Russia + United States).
- [x] Tests: 18/18 passing (`npm test`), including a test asserting
      exactly 4 distinct subnets {6, 13, 22, 64} in the pipeline.
      Server smoke test: UI 200, `POST /api/evidence` returns the report
      with 4 distinct subnets → +8, mock labelled.

## What is blocked / still missing

1. **Live LLM calls need keys (Hạnh decides):**
   - `CHUTES_API_KEY` (chutes.ai, pay-per-token, cheapest $0.039/1M in) — enables
     planner + reasoner on SN 64. Without it the demo cannot show a real verdict.
   - `DESERACH_API_KEY` (console.desearch.ai, ~$1/1,000 searches) — enables SN 22
     search; without it the fallback DuckDuckGo search is used (0 hits in tests).
   - `MC_API` (app.macrocosmos.ai, $5 free credits reported) — enables SN 13
     Data Universe. Without it that step is skipped and labelled. (SN 1 Apex
     is NOT usable: its chat API is retired — see research/gateways.md §5b.)
   - Optional 5th subnet (→ +10): a Verathos key (SN 96, ~$0.015/M in,
     no free tier found) or a SayGM key (SN 28, $1 starting credit
     reported) or a Zeus free Research-plan key (SN 18, weather only).
     None is needed for the +8 claim — the 4-subnet pipeline is already
     verified live with no keys.
   - No TAO, wallet or testnet needed for any of these.
2. **Demo video** (required): record a 2–3 min walkthrough of the UI answering
    2 market questions end-to-end, showing the subnet badges and citations.
3. **GitHub repo**: push this folder to `Nguyenhuong74`'s GitHub as a public
    repo with install instructions + technical docs (submission requires it).
4. **HackQuest project**: create the project on HackQuest, pick Track 3,
    write the short pitch/GTM summary, link the repo + demo video, submit
    before 22:59 +07 on 12 Jan 2027.
5. **Polish before submission:** a second live demo question with a real
    verdict (needs keys), the multi-subnet bonus claim verified in the UI
    (done: UI/CLI show 4 distinct subnets → +8), README screenshots.

## Milestones

| When | Milestone |
|---|---|
| 5–7 Dec | Keys decision (above); first live end-to-end run with a real verdict |
| 8–15 Dec | Harden fetchers (more primary sources: CPI releases, sports/official standings); add tests |
| 16–22 Dec | Demo video script + recording; GitHub repo public |
| 23 Dec–5 Jan | Polish UI, pitch + GTM summary, dry-run submission |
| 6–12 Jan | Submit on HackQuest; buffer for fixes (deadline 12 Jan 22:59 +07) |

## Decisions Hạnh needs to make

1. **Keys / budget:** approve creating the three API accounts and topping up
   a few dollars (Chutes + Desearch; Macrocosmos $5 credits reported free).
   Without keys the entry can only demo in mock mode — weak for judging.
2. **Project name:** decided — "VeriTau" (confirmed by Hạnh 2026-12-05 01:57).
3. **Solo vs team:** stay solo, or look for teammates on HackQuest (team 1–5)?
4. **Demo questions:** which 2 market questions to showcase (Rhine + Wikipedia
   are already wired to live primary sources; Node/Go/BTC/CPI/weather/
   Numinous are also wired — 8 worked examples in `examples/`).
