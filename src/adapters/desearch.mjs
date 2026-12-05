// Desearch — Bittensor subnet 22. Web + X/social search and page extraction.
// VERIFIED 2026-12-05: https://api.desearch.ai returns HTTP 200 from this VM.
// Endpoints (per Desearch docs): POST /search, POST /desearch/ai/search,
// GET /web/extract. Auth: API key from console.desearch.ai (DESERACH_API_KEY).
// Pricing (per Desearch): web search $1.00/1,000 queries, AI search
// $0.40/1,000, extract $0.50/1,000 — paid, usage-based, no free tier found.
// This is the agent's "find the primary source" subnet: it searches the live
// web and X, where official releases, forecasts and statistics are published.

const BASE = "https://api.desearch.ai";

export class DesearchClient {
  constructor(apiKey = process.env.DESERACH_API_KEY || "") { this.apiKey = apiKey; this.netuid = 22; }
  get ready() { return Boolean(this.apiKey); }

  async search(query, { limit = 5 } = {}) {
    if (!this.ready) throw new Error("No DESERACH_API_KEY. Set it in .env (never commit it).");
    const res = await fetch(`${BASE}/search`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, limit }),
    });
    if (!res.ok) throw new Error(`Desearch ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.json();
  }

  /** Extract the readable text of a page (a primary record the search found). */
  async extract(url) {
    if (!this.ready) throw new Error("No DESERACH_API_KEY.");
    const res = await fetch(`${BASE}/web/extract?url=${encodeURIComponent(url)}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });
    if (!res.ok) throw new Error(`Desearch extract ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.json();
  }
}
