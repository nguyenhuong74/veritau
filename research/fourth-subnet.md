# Fourth subnet — research and verdict (2026-12-05)

Goal: reach 4 distinct Bittensor subnets in the VeriTau pipeline for the
Track 3 multi-subnet bonus (+8 instead of +6). Rule: never claim a subnet
that was not verified live. No account, key or payment was created for any
candidate in this research.

## Verdict: SN 6 Numinous — VERIFIED, integrated

- **What it is:** forecasting subnet (Numinous Labs). Miners submit
  forecasts on a decentralised knowledge graph (DKG) of
  entity-relationship statements; validators score them in daily rounds.
- **Live verification (this VM, 2026-12-05, no key):**
  - `GET https://api.numinouslabs.io/api/health` → 200 `{"status":"ok"}`
  - `GET /api/v3/dkg/rounds` → 200; current accepting round
    `d41663d1-54e2-4091-a6de-5af5ecdbf784`, 68 questions, deadline
    2026-12-05, horizon end 2027-01-04; previous round: 821 forecasts
    from 85 miners
  - `GET /api/v3/dkg/rounds/{round_id}` → 200; round questions are
    entity-based (Amazon, ServiceNow, France, United States, Russia…)
  - `GET /api/v3/dkg/board` → 200; live miner leaderboard (85 miners)
  - `GET /api/v1/deep-research/?question=…` → 200, `found:false` for
    ad-hoc questions with no matching storyline (tested: Rhine Kaub,
    US-Russia sanctions, France election — all found:false)
  - `GET /api/v3/dkg/calls` → 200; live miner statements with rationale
    (e.g. "United States COERCES Russia")
  - OpenAPI spec live: `https://api.numinouslabs.io/api/openapi.json`
    (50 KB, 21 paths)
- **Key-gated, NOT used:** `GET /api/v1/forecasters/predictions` → 401
  without a key (verified by the research subagent). How to obtain a
  Numinous API key is **unverified** — the site shows "GET ALPHA / GET
  OUR FORECASTS" and a "Subnet APIs" link, but no pricing/free-tier page
  was found. No account was created to find out.
- **Role in VeriTau:** forecaster consensus (step 3c, after the primary
  records, before the deterministic check). The agent queries
  deep-research for the question and reads the live DKG round; when a
  round question mentions an entity from the market question it is
  reported as an entity match. It is a cross-check signal, never the
  verdict — and the honest answer is often "no matching Numinous
  forecast", which is recorded as evidence rather than hidden.
  Implemented in `src/adapters/numinous.mjs`, wired in `src/agent.mjs`.
- **Honest limitation:** Numinous forecasts entity relationships, not
  arbitrary market questions. Its hit rate on arbitrary questions is
  low; the value is a genuine independent forecaster signal for
  geopolitical/entity questions, plus a live round snapshot in every run.

## Also verified live, NOT chosen (documented for the future)

### SN 96 Verathos — decision models returning probabilities (strong 2nd)
- Docs live: `https://verathos.ai/llms.txt` + `llms-full.txt` (both 200).
  API base `https://api.verathos.ai`, auth `Authorization: Bearer <key>`,
  key at `verathos.ai/account/keys` after sign-in.
- Verified live from this VM: `GET /v1/models` → 200, models operational
  (kev-4b, clef-flash, d3-flash, d3-mini…), ~$0.015–0.02 per million
  input tokens, $0 output — extremely cheap. `GET /v1/status` → 200,
  live capacity/latency.
- `POST /v1/systemone` takes a `state` + typed questions (yes/no, choice,
  scale) and returns a **probability per option with a signed receipt** —
  an ideal independent probability signal for any prediction-market
  question, more on-topic than Numinous.
- **Why not chosen now:** needs an account + key, and no free credit /
  free tier was found (docs mention "account's credit and monthly
  quota"; pricing page exists but its contents were not read). No account
  was created. **If Hạnh gets a Verathos key, it is the best 5th subnet**
  (→ +10) — wire it as an independent probability check.

### SN 28 SayGM — LLM inference gateway (usable, weakest distinct value)
- Verified live from this VM: `GET https://api.saygm.com/v1/models` →
  200, 70+ models with per-token prices (ndollars/Mtok); OpenAPI spec
  `https://saygm.com/openapi.json` → 200 (118 KB).
  `POST /v1/chat/completions` is auth-gated per docs (OpenAI-compatible).
- Billing (docs.saygm.com/platform/billing): prepaid credit, **minimum
  direct deposit $0.01**, paid by card, USDC, TAO or SN28 Alpha; no
  subscription. Research subagent reported a **$1 starting credit, no
  card on file** and a $5 minimum card top-up after that — not
  re-verified here. No free tier found (EarlyLore: trial none).
- **Why not chosen now:** VeriTau already has SN 64 Chutes for LLM — a
  second LLM gateway is the weakest distinct contribution. It is the
  fallback verifier if Chutes ever becomes unusable, and a candidate
  5th subnet (→ +10) if a SayGM key exists.
- **Note:** a no-key POST probe to `/v1/chat/completions` (expecting a
  401) was attempted 2026-12-05 but its approval timed out before it
  ran, and it was **not retried** — the 401 behaviour is documented, not
  live-confirmed by us. Do not claim it as verified.

### SN 18 Zeus — weather forecasting (usable, free tier exists, narrow)
- BOREAS Edge API docs live at `docs.zeussubnet.com`. Base URLs:
  `https://api.zeussubnet.com` (paid) and
  `https://free-api.zeussubnet.com` (free-plan keys, `free_` prefix),
  header `X-API-Key`. Endpoints: `/v1/health`, `/v1/ready`, `/v1/meta`,
  `/v1/forecast/point`, `/v1/forecast/area`.
- Verified live: `/v1/health` on both hosts → 200 `{"status":"ok"}`;
  `/v1/meta` → 200 `{"service":"boreas-edge","version":"0.1.0"}`.
- Pricing page live: **Research plan $0** — 5 API calls/min, real-time
  inference endpoints, verified email required, "Generate API Key".
  Standard $99/mo. No card stated for the free plan.
- **Why not chosen now:** weather only — narrower than Numinous, and
  a direct curl to `/v1/forecast/point` without a key returned a
  Cloudflare 403 (bot protection), not the documented 401, so the
  forecast endpoint's exact behaviour/params are unverified from this VM.
  A real client with a key should be fine. Weather questions are already
  covered in VeriTau by NWS + Open-Meteo (both no-key). Candidate for a
  future 5th subnet if Hạnh wants a weather-specific Bittensor source.

## Checked and REJECTED

- **SN 19 blockmachine** — Registry API only, not inference. Verified
  live: `GET https://api.blockmachine.io/health` → 200 `{"status":"ok"}`;
  `GET /api/blockmachine.io/openapi.json` lists only registry paths
  (`/nodes`, `/leaderboard`, `/pricing/rules`, `/install.sh`…) — no chat
  or inference endpoint for third parties. Not usable as a pipeline step.
- **SN 32 ItsAI** — AI-content-detection / plagiarism API, not a
  general-purpose subnet for an evidence agent. Docs live at
  `https://docs.its-ai.org/` (POST `/api/v2/text`, `/api/v2/batch`,
  `/api/v2/plagiarism/text`, auth `Authorization: APIKey <key>`); health
  `GET https://api.its-ai.org/api/health` → 200 `{"success": true}`.
  API keys are an **Enterprise feature** per the docs. Not relevant to
  evidence gathering; rejected.
- **SN 4 Targon** — pivoted to GPU VM / bare-metal / sandbox rental
  (hourly GPU pricing, "Talk to sales"). No consumer LLM inference API
  any more. Not usable.
- **SN 1 Apex** — already rejected earlier (research/gateways.md §5b):
  chat API retired, docs page deleted, live spec has no chat endpoint.

## Not yet checked

SN 41 Almanac (prediction-market research), SN 31 rec4ll (RAG/memory
API), SN 2 DaniLabs (verifiable oracles/zkML), SN 53 engy (verified
inference — homepage/pricing fetched, pay-per-token, no minimums;
key/free-credit status not yet read), Masa/Gopher
(`developers.gopher-ai.com` — HTTP 308, not yet read; already established
it is **not** SN 42, so it can only ever be a supplementary source, not a
4th subnet, unless evidence shows otherwise).

## Result

4 distinct subnets in the pipeline — **SN 64 Chutes, SN 22 Desearch,
SN 13 Data Universe, SN 6 Numinous → +8 multi-subnet bonus** (Track 3:
1 subnet +0, 2 +3, 3 +6, 4 +8, 5+ +10). Verified by `npm test`
(18/18, including a test asserting exactly {6, 13, 22, 64}) and by the
CLI/server smoke tests (distinct: 4 → +8).
