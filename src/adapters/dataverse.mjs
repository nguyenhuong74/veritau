// Data Universe — Bittensor subnet 13 (Macrocosmos). On-demand X + Reddit
// (+YouTube) data: posts matching a query, for the "what are primary actors
// saying right now" layer of evidence. The Delphi lesson applies doubly
// here: social posts are leads, never the verdict — the verdict must come
// from the primary record they point to.
// Access (per Macrocosmos docs): POST
//   https://constellation.api.cloud.macrocosmos.ai/sn13.v1.Sn13Service/OnDemandData
// with a Bearer MC_API key (get one at app.macrocosmos.ai; $5 free credits
// reported). The host was verified reachable from this VM (2026-12-05);
// the call itself needs a key and has NOT been run here.
// There is also an official Macrocosmos MCP server with a
// `query_on_demand_data` tool (macrocosmos-mcp, MC_API env var).

const BASE = "https://constellation.api.cloud.macrocosmos.ai";

export class DataUniverseClient {
  constructor(apiKey = process.env.MC_API || "") { this.apiKey = apiKey; this.netuid = 13; }
  get ready() { return Boolean(this.apiKey); }

  /** On-demand data for a query. `source` is e.g. "x" or "reddit". */
  async onDemandData({ query, source = "x", limit = 10 }) {
    if (!this.ready) throw new Error("No MC_API key. Set it in .env (never commit it).");
    const res = await fetch(`${BASE}/sn13.v1.Sn13Service/OnDemandData`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, source, limit }),
    });
    if (!res.ok) throw new Error(`Data Universe ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.json();
  }
}
