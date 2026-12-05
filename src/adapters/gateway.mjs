// Bittensor LLM gateway client — Chutes, subnet 64 (Rayon Labs).
// VERIFIED 2026-12-05 from this VM: GET https://llm.chutes.ai/v1/models
// returns HTTP 200 with a live model list (27 models) and per-token USD
// prices, no API key needed to list. Chat completions are OpenAI-compatible
// at the same base URL and need a Bearer key (cpk_...) — pay-per-token,
// ~$0.12/1M input for the cheapest models, no free tier (ended Mar 2026),
// no TAO holding needed, card/bank payment.
//
// NOTE on NetUIDs (verified against the live metagraph.sh registry,
// 2026-12-05): NetUIDs are slots, not permanent projects. The classic map
// is out of date — SN 5 is now Hone (not OpenKaito), SN 18 is now Zeus
// (not Cortex.t), SN 23 is now Trishool (not NicheImage). This repo only
// claims the subnets in SUBNETS below, each with its verified access path.
// See research/subnets.md for the full audit.

export const SUBNETS = {
  desearch:  { netuid: 22, name: "Desearch (SN 22)",         role: "web + X/social search", access: "https://api.desearch.ai (DESERACH_API_KEY)" },
  dataverse: { netuid: 13, name: "Data Universe (SN 13)",    role: "X/Reddit on-demand data", access: "Macrocosmos Constellation API (MC_API key)" },
  chutes:    { netuid: 64, name: "Chutes (SN 64)",           role: "LLM inference", access: "https://llm.chutes.ai/v1 (CHUTES_API_KEY)" },
  numinous:  { netuid: 6,  name: "Numinous (SN 6)",          role: "forecaster consensus (DKG rounds + deep-research)", access: "https://api.numinouslabs.io (no key for DKG/deep-research; NUMINOUS_API_KEY only for the key-gated predictions endpoint)" },
};

// CORRECTION (gateway research, 2026-12-05): SN 1 Apex is NOT a usable
// inference subnet any more. Its docs page is deleted and the live
// orchestrator spec (apex.api.macrocosmos.ai/openapi.json) has only
// competition/miner/validator/dashboard routes — no chat-completions
// endpoint. The PyPI `macrocosmos` SDK still shows an ApexClient example,
// but do not build on it. See research/gateways.md §5b. The verifier role
// therefore runs as a second model on SN 64, labelled as such.

// Model IDs pinned from the LIVE Chutes model list, 2026-12-05
// (verified by curl from this VM; also in research/gateways.md).
export const CHUTES_MODELS = {
  planner:  "Qwen/Qwen3.8-27B-TEE",                 // cheapest: $0.039 / $1.25 per 1M in/out
  reasoner: "deepseek-ai/DeepSeek-V3.2-TEE",        // $1.00 / $1.00 per 1M in/out
  verifier: "moonshotai/Kimi-K2.6-TEE",             // $0.39 / $1.80 per 1M in/out
};

export function chutesConfig() {
  return {
    baseUrl: (process.env.CHUTES_BASE_URL || "https://llm.chutes.ai/v1").replace(/\/$/, ""),
    apiKey: process.env.CHUTES_API_KEY || "",
  };
}

export class ChutesClient {
  constructor(config = chutesConfig()) { this.config = config; this.gateway = "chutes"; this.netuid = 64; }
  get ready() { return Boolean(this.config.apiKey); }

  /** List models — works WITHOUT a key (verified live). */
  async listModels() {
    const res = await fetch(`${this.config.baseUrl}/models`);
    if (!res.ok) throw new Error(`Chutes models ${res.status}`);
    return (await res.json()).data ?? [];
  }

  /** OpenAI-compatible chat completion on SN 64. */
  async chat(model, messages, { temperature = 0.2, maxTokens = 1200 } = {}) {
    if (!this.ready) throw new Error("No CHUTES_API_KEY. Set it in .env (never commit it).");
    const res = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
    });
    if (!res.ok) throw new Error(`Chutes ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "";
  }
}
