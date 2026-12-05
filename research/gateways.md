# Bittensor inference gateways — research for the Track 3 evidence-agent prototype

**Date checked:** 2026-12-05 (all times +07; live curl tests run from this VM on 2026-12-05 ~01:20 +07)
**Purpose:** find gateways a hackathon prototype can call from a plain VM with **no TAO, no wallet, no paid account** — for Hạnh's 2026 Bittensor Global Hackathon Track 3 project (AI evidence agent for prediction markets).
**Method:** each gateway verified against its own docs/site where possible, plus live `curl` tests from this VM. Nothing was registered, signed up for, paid, or submitted. Where a call needs a key, that is stated plainly — no working keyed call was invented.

## Live-test results (from this VM, 2026-12-05)

| Probe | Result |
|---|---|
| `GET https://llm.chutes.ai/v1/models` | **200**, 27 models, 22,957 bytes, ~1.0 s — public, no key |
| `POST https://llm.chutes.ai/v1/chat/completions` (no key) | **401** `{"error":"Missing or invalid auth header"}` — key required, as documented |
| `GET https://api.chutes.ai/openapi.json` | **200** (management API spec) |
| `GET https://api.corcel.io/v1/models` | **000 — empty reply from server** (TLS connects, then the server closes the connection; retried with `--http1.1`, `/v1/text/chat`, `/docs` — all 000). `https://corcel.io` itself returns **200** (114-byte page). `https://app.corcel.io` same empty-reply failure |
| `GET https://api.taostats.io/api/subnet/latest/v1?limit=1` (no key, old base) | **410 Gone** `{"error":"This endpoint has been retired.","migration_url":"https://api.taostats.io/v1"}` — the old `/api/` base is dead |
| `GET https://api.taostats.io/v1/subnets/pools?limit=1` (no key) | **401** `{"status_code":401,"message":"Authorization Token is missing. Check the Authorization header."}` |
| `GET https://api.taostats.io/openapi.json` | **200**, 600,988 bytes, OpenAPI 3.1.0, **147 paths** |
| `GET https://api.bittensor.ai/api/v2/openapi.json` | **200**, 6,637,824 bytes, **224 paths** |
| `GET https://api.bittensor.ai/api/v2/subnets?limit=1` (no key) | **401** `UNAUTHORIZED` (RFC 9457 problem+json; `api-version: 1.218.0`) |
| `GET https://api.metagraph.sh/api/v1/subnets` (no key) | **200**, 134 subnets, no auth at all |
| `GET https://apex.api.macrocosmos.ai/openapi.json` | **200**, 77,953 bytes, OpenAPI 3.1.0, 32 paths — all competition/miner/validator/dashboard, **no chat-completions endpoint** |
| `GET https://apex.api.macrocosmos.ai/dashboard/code` (no params) | **422** (missing `competition_id` + `hotkey` query params) — host is live, but this is not an inference API |

---

## 1. Chutes (chutes.ai) — ✅ best option, verified end-to-end (except the paid call)

**What it is:** decentralized serverless inference for open-source models, running on **Bittensor subnet 64 (SN64)**. OpenAI-compatible API. This is the only inference gateway in this report that was verified live from the VM.

- **Inference base URL:** `https://llm.chutes.ai/v1`
- **Management base URL:** `https://api.chutes.ai` (keys, billing, usage, OAuth)
- **Auth:** `Authorization: Bearer cpk_...` — Chutes API keys start with `cpk_`. `X-API-Key` is **not** supported for inference (silently ignored → anonymous rate-limit path / 429). `GET /v1/models` needs **no key**.
- **How to get a key:** sign up at `https://chutes.ai/signup` (Google, GitHub, or a username — Chutes mints a fingerprint credential; **no Bittensor wallet needed**), then create a key in the app dashboard. Programmatic registration also exists (`POST https://api.chutes.ai/users/register`), but the fingerprint is shown once — do this in the browser, not in a script you lose.
- **Free tier: NONE.** Pricing page FAQ (read 2026-12-05): *"We do not offer a free tier at this time. Top up your account in the app to get started. Pay-as-you-go has no minimum commitment."* The old 200-requests/day Early Access perk was retired 27 Feb 2026. Monthly plans are no longer sold either (existing ones end at the billing period, then PAYG).
- **Cost (live `GET /v1/models`, 2026-12-05):** pay-as-you-go per 1M tokens. Cheapest input: `Qwen/Qwen3.8-27B-TEE` **$0.039/M in / $1.25/M out**; `google/gemma-4-31B-turbo-TEE` $0.12 / $0.37; `deepseek-ai/DeepSeek-V4-Flash-0731-TEE` $0.44 / $1.32; `zai-org/GLM-5.1-TEE` (good for agents/coding) $0.90 / $2.90. 27 models in the catalog on the day checked; prices move often — always re-read `/v1/models` before budgeting. Payment: 25+ Stripe methods (card, crypto, bank transfer) plus TAO and Bittensor alpha tokens. A small top-up (a few dollars) buys a very large number of short evidence-agent calls at the cheapest models.
- **Subnets served:** SN64 only. It does **not** route to other subnets — you pick a model, not a NetUID.
- **No-key/demo endpoint:** `GET /v1/models` is the only public endpoint; there is **no free demo chat endpoint**. Unauthenticated chat completions return 401 (verified live).
- **Verified live:** yes — model list 200, unauthenticated chat 401, OpenAPI spec 200, pricing-page FAQ read.

```bash
# Public: list models + live prices (no key) — VERIFIED 200
curl https://llm.chutes.ai/v1/models

# Needs key + topped-up balance (NOT tested — no key was created)
curl https://llm.chutes.ai/v1/chat/completions \
  -H "Authorization: Bearer $CHUTES_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "deepseek-ai/DeepSeek-V4-Flash-0731-TEE",
       "messages": [{"role": "user", "content": "hello"}]}'
# Equivalent in Python: point any OpenAI client at base_url https://llm.chutes.ai/v1
```

---

## 2. Corcel (api.corcel.io / corcel.io) — ⚠️ NOT verifiable from this VM; do not rely on it

**What it is (historically):** gateway for **subnet 18 Cortex.t** — an OpenAI-compatible text/image API. Corcel's own homepage (cached copy crawled 2025-10-26; live fetch returns a 114-byte stub page) advertises a free API Playground and shows a `cortext-ultra` model example against `https://api.corcel.io/.../chat`.

- **Base URL (from secondary sources, not Corcel's live docs):** `https://api.corcel.io/v1/` — corroborated by the dltHub Corcel connector doc (base `https://api.corcel.io/v1/`, resources `chat/completions`, `condense/organic`, `v1/text/vision/chat`) and the Raycast extension (API key from Corcel, chat models "Cortext Ultra, Mixtral").
- **Auth:** Bearer token (API key), per dltHub (`"auth": {"type": "bearer"}`); missing/invalid key → 401.
- **How to get a key:** create an account at `https://app.corcel.io/dashboard` (per the llm-interface doc: `https://app.corcel.io/dashboard`). **Could not verify live** — `app.corcel.io` returns an empty reply from this VM (see below), and a browser fetch of it failed in this session.
- **Free tier / pricing: UNVERIFIED on Corcel's own current pages.** Secondary sources only, treat as unconfirmed: llm-interface doc says *"The Corcel API is a commercial product but offers a $1 credit to get started. No credit card is required initially"*; dltHub's error-handling notes say trial accounts get max 2 API keys, 10 req/min, 1 req per 10 s, and *"250 free conversions before needing to enter a credit card"*. No current per-token price list could be verified. Corcel's model is pay-as-you-go per token (per Wikiprompt/StartupSeeker summaries).
- **Subnets served: ⚠️ STALE — SN18 is no longer Cortex.t.** Live registry data from Metagraphed (2026-12-04) lists **netuid 18 as "Zeus"** (website zeussubnet.com), not Cortex.t. Corcel's Cortex.t subnet repo (github.com/corcel-api/cortex.t) describes miners needing their own OpenAI/Google/Anthropic/Groq/AWS keys — i.e. the subnet itself was a router over third-party models. Whether Corcel's hosted API still serves anything, and on which NetUID, could not be established.
- **Verified live:** NO. From this VM, `api.corcel.io` and `app.corcel.io` complete TLS and then return an **empty reply** on every path tried (`/v1/models`, `/v1/text/chat`, `/docs`, `/`). This may be VM-egress-specific or the service may be down/degraded — it needs a re-check from another network before anyone plans around Corcel. `corcel.io` homepage itself returns HTTP 200 but only a stub.
- **Bottom line:** do not build the prototype on Corcel until someone can load `app.corcel.io` and make a keyed call from a normal network.

```bash
# Documented shape (from dltHub / Corcel homepage example) — NOT tested, host unreachable from this VM
curl https://api.corcel.io/v1/chat/completions \
  -H "Authorization: Bearer $CORCEL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "cortext-ultra", "messages": [{"role": "user", "content": "hello"}]}'
# NOTE: from this VM this returns curl exit 52 (empty reply), not a 401 — the host, not the key, is the problem here.
```

---

## 3. Taostats (taostats.io) — ✅ chain/subnet data API, free tier exists, key required

**What it is:** the Bittensor block explorer + read-only data API (accounts, blocks, subnets, validators, miners, dTAO pools, EVM, OTC, prices). **Data only — no LLM inference.** Useful for the prototype to look up subnet metadata, prices, and metagraphs, not to generate text.

- **Base URL (current):** `https://api.taostats.io/v1` — ⚠️ the older base `https://api.taostats.io/api/` is **retired** (verified live: 410 Gone with `migration_url: https://api.taostats.io/v1`). Old docs at `docs2.taostats.io` still show the retired base — do not use them.
- **Auth:** `Authorization: <YOUR_API_KEY>` — the raw key, **no `Bearer` prefix**. (Browsers/WebSockets can pass `?authorization=<key>` instead.) Missing key → 401 (verified live).
- **How to get a key:** sign up at `https://taostats.io/pro` (Google, GitHub, or email) → dashboard → Create API key. No wallet, no TAO needed.
- **Free tier: YES.** Every account starts on Free: **1 API key, 5 API credits/min, 10,000 API credits/month**. Paid: Power $9/mo (50 keys, 20 credits/min, 20,000/month), Develop $49/mo (unlimited keys, 60/min, 50,000/month), Scale $199/mo (240/min, 500,000/month). One-off credit top-ups exist (250k credits $99; 1m $199) but do not raise the per-minute limit. Over quota → 429, honour `Retry-After`.
- **Endpoints:** **147 endpoints** in the live OpenAPI spec (`https://api.taostats.io/openapi.json`, fetched 200). Subnet-relevant groups include Subnets (36 endpoints in the old docs count), Gamma (subnet service credits), Validators, Metagraph, dTAO pools, Prices, Accounts. Note the spec counts differ between doc generations (146–156 endpoints cited) — the fetched spec says 147 paths.
- **Verified live:** yes — old base 410, new base 401 without key, OpenAPI spec 200.

```bash
# Needs free key (NOT tested — no account was created)
curl -H "Authorization: $TAOSTATS_API_KEY" \
  "https://api.taostats.io/v1/subnets/pools?limit=5"
# One subnet's pool price/reserves:
curl -H "Authorization: $TAOSTATS_API_KEY" \
  "https://api.taostats.io/v1/subnets/pools?netuid=64"
# Subnet snapshot / list:
curl -H "Authorization: $TAOSTATS_API_KEY" \
  "https://api.taostats.io/v1/subnets?limit=5"
# Public spec (no key) — VERIFIED 200:
curl -o taostats-openapi.json https://api.taostats.io/openapi.json
```

---

## 4. Bittensor.ai API (api.bittensor.ai/api/v2) — ✅ chain/subnet data API, free tier exists, key required

**What it is:** the official bittensor.ai explorer/data API (subnets, accounts, blocks/extrinsics, EVM, dTAO markets, validators, staking). **Data only — no LLM inference.** 200 endpoints (API release 1.218.0 at check time).

- **Base URL:** `https://api.bittensor.ai/api/v2`
- **Auth:** API key on every request, either `Authorization: Bearer <key>` or `X-API-Key: <key>` (one header only — two different keys → 401 `AMBIGUOUS_CREDENTIALS`). OAuth 2.0 access tokens also accepted on data-read endpoints. Missing/invalid key → 401 `UNAUTHORIZED` (verified live). Only the OpenAPI docs need no credential.
- **How to get a key:** create a free account on bittensor.ai → Settings → API keys (key shown once at creation).
- **Free tier: YES — Explorer, free.** **1 API key, 500 requests/day, 10 req/min**, 2 wallets. Paid: Holder $5/mo (2 keys, 2,000/day, 30/min), Trader $19/mo (10 keys, 10,000/day, 120/min), Pro $49/mo (25 keys, 25,000/day, 300/min). Plans are flat monthly, card-paid; requests are not charged on top. Unauthenticated / free-key traffic also counts against a 200/min per-IP limit (429 if exceeded). Responses carry `X-RateLimit-Limit/Remaining/Reset`.
- **Endpoints:** **224 paths** in the live OpenAPI spec (`https://api.bittensor.ai/api/v2/openapi.json`, fetched 200, 6.6 MB), including **44 subnet-related paths**: `/api/v2/subnets`, `/api/v2/subnets/{netuid}/metagraph`, `/validators`, `/gamma`, `/candles`, `/trades`, `/repo`, `/repo-requirements`, `/weights`, `/epoch`, `/links`, `/advisories`, `/web-presence`. Token amounts are integer strings in rao; `null` means unknown, never zero.
- **Verified live:** yes — OpenAPI spec 200, unauthenticated `/subnets` 401 with a proper RFC 9457 error body.

```bash
# Needs free key (NOT tested — no account was created)
curl "https://api.bittensor.ai/api/v2/subnets?limit=10" \
  -H "Authorization: Bearer $BITTENSOR_API_KEY"
# One subnet's metagraph / validators:
curl "https://api.bittensor.ai/api/v2/subnets/64/metagraph" \
  -H "X-API-Key: $BITTENSOR_API_KEY"
# Public spec (no key) — VERIFIED 200:
curl -o bittensor-openapi.json https://api.bittensor.ai/api/v2/openapi.json
```

---

## 5. Other public gateways found

### 5a. Metagraphed (api.metagraph.sh) — ✅ key-free subnet registry, verified live
- **Base URL:** `https://api.metagraph.sh/api/v1` (web UI at `https://metagraph.sh`). OpenAPI at `/metagraph/openapi.json`. MCP at `https://api.metagraph.sh/mcp`.
- **Auth:** none for the REST registry reads (verified live — no key, no signup). MCP is account-authenticated (free sign-in, OAuth).
- **Cost:** free for the public registry reads (no pricing found for the read API; it is a community registry, not an official OpenTensor project).
- **What it gives:** all 128 subnets (134 rows returned, including testnet mirrors), each subnet's published APIs/schemas, whether endpoints answered the last 15-min probe, repo/docs/website links, economics. Live check 2026-12-04 data: SN1 Apex (48 surfaces), SN18 **Zeus** (18 surfaces — confirms SN18 is no longer Cortex.t), SN19 blockmachine (38), SN64 Chutes (76 surfaces, 19 official).
- **Use for the prototype:** discover which subnets expose a public API and whether it is healthy, before writing any integration code. This is the best "map" of Bittensor's builder surface.
- **Verified live:** yes — `GET /api/v1/subnets` 200 with 134 items; `GET /api/v1/subnets/{1,18,64}` 200.

```bash
# VERIFIED 200, no key
curl https://api.metagraph.sh/api/v1/subnets
curl https://api.metagraph.sh/api/v1/subnets/64
```

### 5b. Apex / Macrocosmos SN1 — ❌ NOT a chat-inference API anymore
- The old SN1 "prompting" API (`/v1/chat/completions`, `/web_retrieval` via the Macrocosmos SDK `ApexClient`) is gone from the current docs: `https://docs.macrocosmos.ai/developers/api-documentation/sn1-apex` returns **"Page Not Found"** (verified 2026-12-05), and the live orchestrator spec `https://apex.api.macrocosmos.ai/openapi.json` (200, 32 paths) contains **only** competition/miner/validator/dashboard routes (`/miner/submission`, `/validator/global_miner_scores`, `/dashboard/competitions/...`, `/healthcheck`) — no chat endpoint. SN1 is now an **algorithm-competitions** platform (solvers submit code, validators score it). The PyPI `macrocosmos` SDK still documents an `ApexClient.chat.completions` example, but with the docs page deleted and no chat route in the live spec, do not build on it.
- **Verdict:** no usable public inference endpoint for a plain-VM prototype; skip SN1.

### 5c. Native Bittensor route (for completeness — NOT no-wallet)
- Bittensor's own docs describe per-subnet services paid with **Gamma credits**: a hotkey acts as the API key, you mint Gamma with TAO (`btcli gamma mint --netuid 1 ...`), and call the subnet's published OpenAI-compatible endpoint. This needs a wallet + TAO, so it fails the "no TAO, no wallet" constraint. The subnet services directory itself can be listed with `btcli query services --netuid <n>` — also needs a local Bittensor install. Not recommended for the prototype; Chutes already wraps SN64 without any of this.
- **SN19** (inference subnet, now "blockmachine") was not found to expose a documented public no-key gateway in this pass; Metagraphed lists 38 surfaces for it if someone wants to dig further.

---

## Summary table

| Gateway | Base URL | Auth | Key: how obtained | Free tier / cost | NetUIDs served | Inference? | Verified live from VM |
|---|---|---|---|---|---|---|---|
| **Chutes** | `https://llm.chutes.ai/v1` | `Bearer cpk_...` | Signup at chutes.ai (Google/GitHub/username, no wallet) → dashboard | **No free tier.** PAYG per token; cheapest $0.039/M in, $1.25/M out; no minimum | SN64 only | ✅ Yes, OpenAI-compatible | ✅ Yes — `/models` 200, no-key chat 401 |
| **Corcel** | `https://api.corcel.io/v1/` | Bearer API key | Account at app.corcel.io/dashboard | Unverified; secondary sources say $1 starting credit / 250 free conversions, then PAYG | SN18 historically (Cortex.t) — **SN18 is now Zeus** | Claimed OpenAI-compatible | ❌ No — API host returns empty reply from this VM; needs re-check elsewhere |
| **Taostats** | `https://api.taostats.io/v1` | `Authorization: <key>` (no Bearer) | Signup at taostats.io/pro → Create API key | **Free:** 1 key, 5 credits/min, 10k/month. Paid from $9/mo | All subnets (data) | ❌ No — chain/subnet data only | ✅ Yes — old base 410, new base 401 w/o key, OpenAPI 200 (147 paths) |
| **Bittensor.ai** | `https://api.bittensor.ai/api/v2` | `Bearer <key>` or `X-API-Key` | Free bittensor.ai account → Settings → API keys | **Free Explorer:** 1 key, 500 req/day, 10/min. Paid from $5/mo | All subnets (data) | ❌ No — chain/subnet data only | ✅ Yes — OpenAPI 200 (224 paths), no-key 401 |
| **Metagraphed** | `https://api.metagraph.sh/api/v1` | None for REST reads | — (no signup for reads) | Free (public registry) | All 128 subnets (registry + health) | ❌ No — discovery/registry only | ✅ Yes — `/subnets` 200, 134 rows, no key |
| **Apex (SN1)** | `https://apex.api.macrocosmos.ai` | `X-API-Key` (dashboard routes) | Via Macrocosmos/Constellation account (unverified) | Unknown | SN1 | ❌ No — competitions API only now | Partially — OpenAPI 200, but no chat endpoint exists |

## Recommendation for the Track 3 prototype

1. **LLM calls: Chutes.** It is the only inference gateway verified working from a plain VM with no wallet/TAO. Cost is the blocker, not access: no free tier, so budget a small top-up (a few USD on the cheapest model covers thousands of short evidence-analysis calls). Signup needs only an email/Google/GitHub — no card is needed to *create the account and key*, but a top-up (card/crypto/TAO) is needed before the first paid call. If Hạnh wants a strictly $0 prototype, the LLM has to come from elsewhere (e.g. a free-tier non-Bittensor model, or Delphi's own tooling) and Bittensor enters via the data APIs below.
2. **Subnet/chain data: Taostats free tier** (10k credits/month is generous for a prototype) **or Bittensor.ai free tier** (500 req/day). Either works; Taostats' credit model is roomier per month, Bittensor.ai's is simpler to reason about per day. Both need only a free account + key — no wallet, no card.
3. **Subnet discovery: Metagraphed** — no key at all; use it to check whether any specific subnet (e.g. a prediction-market or search subnet) exposes a callable public API before integrating.
4. **Do not plan around Corcel or Apex SN1** for this prototype: Corcel could not be reached from this VM and its SN18 mapping is stale; Apex no longer offers a chat API.

## Sources (all read 2026-12-05)
- Chutes starter guide: https://chutes.ai/docs/guides/starter-guide ; pricing + FAQ: https://chutes.ai/pricing ; llms.txt: https://chutes.ai/llms.txt ; live `GET https://llm.chutes.ai/v1/models`
- Corcel homepage: https://corcel.io ; dltHub Corcel connector: https://dlthub.com/context/source/corcel-vision-inpaint ; llm-interface api-keys doc (GitHub samestrin/llm-interface, docs/api-keys.md); Raycast Corcel extension: https://www.raycast.com/corcel.io/corcel
- Taostats quickstart (current): https://docs2.taostats.io/api/quickstart/ (note: shows retired `/api/` base — the live 410 proves it); Taostats Pro plans: https://taostats.io/docs/understanding-taostats/taostats-pro/your-taostats-account ; live `https://api.taostats.io/openapi.json`
- Bittensor.ai API basics + plans: https://bittensor.ai/docs/basics , https://bittensor.ai/api-plans ; live `https://api.bittensor.ai/api/v2/openapi.json`
- Metagraphed: https://api.metagraph.sh/api/v1/subnets (live); module page http://odel.app/modules/jsonbored/metagraphed
- Apex: https://apex.api.macrocosmos.ai/openapi.json (live); Macrocosmos docs SN1 page 404 at https://docs.macrocosmos.ai/developers/api-documentation/sn1-apex ; macrocosmos PyPI SDK: https://pypi.org/project/macrocosmos/ (ApexClient example)
- Bittensor Gamma/services model: https://dai.report/story/3795910075fb49b79e8de5e16e9bbab1 (secondary summary of bittensor.com docs)
