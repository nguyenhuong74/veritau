// Bittensor forecaster-consensus client — Numinous, subnet 6.
//
// VERIFIED 2026-12-05 from this VM (no key, no account, no payment):
//   GET https://api.numinouslabs.io/api/health
//     → 200 {"status":"ok"}
//   GET https://api.numinouslabs.io/api/v3/dkg/rounds
//     → 200, live rounds; the current accepting round (id
//       d41663d1-54e2-4091-a6de-5af5ecdbf784) has 68 questions, deadline
//       2026-12-05, horizon end 2027-01-04
//   GET https://api.numinouslabs.io/api/v3/dkg/rounds/{round_id}
//     → 200, the round's questions (entity-based, e.g. Amazon,
//       ServiceNow, France — a decentralised knowledge graph of
//       entity-relationship statements, not arbitrary market questions)
//   GET https://api.numinouslabs.io/api/v3/dkg/board
//     → 200, live miner leaderboard (85 miners scored in the last round)
//   GET https://api.numinouslabs.io/api/v1/deep-research/?question=...
//     → 200; returns {"found": false, ...} for ad-hoc questions with no
//       matching storyline (tested live for a Rhine question, a US-Russia
//       sanctions question and a France election question — all
//       found:false). A "found" result is a real Numinous storyline match,
//       not a generic web answer.
//
// Role in VeriTau: FORECASTER CONSENSUS. After the primary records are
// fetched, the agent asks Numinous (a) whether its deep-research store has
// a storyline matching the question, and (b) what the live DKG round is
// forecasting, including any round question whose entity the market
// question mentions. It is a cross-check signal, never the verdict:
// Numinous forecasts entity relationships, so for most market questions
// the honest answer is "no matching Numinous forecast" — and the agent
// says exactly that.
//
// The key-gated endpoint (GET /api/v1/forecasters/predictions — 401
// without a key, verified by the research subagent 2026-12-05) is NOT
// used: how to obtain a Numinous API key is unverified, and this repo
// creates no accounts. If a NUMINOUS_API_KEY is ever configured, the
// adapter will call it; until then it is labelled as unavailable.

const BASE = "https://api.numinouslabs.io";
const UA = { "User-Agent": "VeriTau/0.1 (Bittensor Hackathon demo; contact: hanhphuong02848@gmail.com)" };

export function numinousConfig() {
  return {
    baseUrl: (process.env.NUMINOUS_BASE_URL || BASE).replace(/\/$/, ""),
    apiKey: process.env.NUMINOUS_API_KEY || "",
  };
}

async function getJson(url, { apiKey = "" } = {}) {
  const headers = { ...UA };
  if (apiKey) headers["X-API-Key"] = apiKey;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal });
    if (!res.ok) throw new Error(`Numinous ${res.status} for ${url}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

export class NuminousClient {
  constructor(config = numinousConfig()) { this.config = config; this.netuid = 6; }
  get ready() { return true; } // the no-key DKG/deep-research endpoints need no key
  get keyed() { return Boolean(this.config.apiKey); }

  /** Health check — works without a key (verified live). */
  async health() {
    return getJson(`${this.config.baseUrl}/api/health`);
  }

  /** Deep-research lookup for the exact question (no key). */
  async deepResearch(question) {
    const url = `${this.config.baseUrl}/api/v1/deep-research/?question=${encodeURIComponent(question)}`;
    return getJson(url);
  }

  /** Live DKG rounds (no key). Returns the raw rounds array. */
  async rounds() {
    const data = await getJson(`${this.config.baseUrl}/api/v3/dkg/rounds`);
    return data?.rounds ?? [];
  }

  /** One round with its questions (no key). */
  async roundDetail(roundId) {
    return getJson(`${this.config.baseUrl}/api/v3/dkg/rounds/${roundId}`);
  }

  /** Live miner leaderboard (no key). */
  async board() {
    return getJson(`${this.config.baseUrl}/api/v3/dkg/board`);
  }

  /** Key-gated forecaster predictions — only called when a key exists.
   *  Without a key it throws a labelled error (callers treat it as
   *  "unavailable", never as a forecast). */
  async forecasterPredictions(forecasterName, eventId) {
    if (!this.keyed) throw new Error("No NUMINOUS_API_KEY — forecaster predictions endpoint is key-gated (401 without a key).");
    const url = `${this.config.baseUrl}/api/v1/forecasters/predictions?forecaster_name=${encodeURIComponent(forecasterName)}&event_id=${encodeURIComponent(eventId)}`;
    return getJson(url, { apiKey: this.config.apiKey });
  }

  /**
   * Forecaster consensus for a market question. Always returns a summary —
   * including the honest "no matching forecast" case — and never throws
   * for missing data (callers log it and move on).
   * @returns {{ matched: boolean, deepResearch: object|null,
   *             round: object|null, matchedEntities: string[],
   *             topMiners: object[], text: string }}
   */
  async forecasterConsensus(question) {
    const qLower = question.toLowerCase();
    let dr = null;
    try { dr = await this.deepResearch(question); } catch { /* unavailable */ }
    let round = null, board = null;
    try {
      const rounds = await this.rounds();
      round = rounds.find((r) => r.status === "accepting") ?? rounds[0] ?? null;
    } catch { /* unavailable */ }
    let matchedEntities = [];
    if (round?.id) {
      try {
        const detail = await this.roundDetail(round.id);
        const entities = [...new Set((detail?.questions ?? []).map((x) => x?.question?.entity).filter(Boolean))];
        matchedEntities = entities.filter((e) => qLower.includes(e.toLowerCase()));
      } catch { /* unavailable */ }
    }
    try { board = await this.board(); } catch { /* unavailable */ }
    const topMiners = Array.isArray(board?.miners) ? board.miners.slice(0, 3).map((m) => ({ rank: m.rank, uid: m.uid, score: m.score, forecasts: m.forecasts })) : [];
    const found = dr?.found === true;
    const lines = [];
    if (found) {
      lines.push(`Numinous deep-research MATCHED this question (storyline: ${dr.storyline_name ?? "unnamed"}, topic: ${dr.topic ?? "—"}, run ${dr.run_date ?? "—"}).`);
    } else {
      lines.push("Numinous deep-research has no storyline matching this question (found:false) — no Numinous forecast to quote for it.");
    }
    if (round) {
      lines.push(`Live DKG round ${round.id.slice(0, 8)}…: status ${round.status}, ${round.questions ?? "?"} questions, deadline ${round.deadline_at ?? "—"}, horizon ends ${round.horizon_end_at ?? "—"}.`);
      lines.push(matchedEntities.length > 0
        ? `Round questions mention these entities from the market question: ${matchedEntities.join(", ")} — entity-level forecaster activity exists, but the round does not publish a per-question probability for them.`
        : "No round question mentions an entity from the market question — the live round is forecasting other entities.");
    } else {
      lines.push("Numinous DKG rounds could not be read right now.");
    }
    if (topMiners.length > 0) {
      lines.push(`Top forecasters this round: ${topMiners.map((m) => `#${m.rank} uid ${m.uid} (score ${Number(m.score).toFixed(1)}, ${m.forecasts} forecasts)`).join("; ")}.`);
    }
    return {
      matched: found || matchedEntities.length > 0,
      deepResearch: dr,
      round,
      matchedEntities,
      topMiners,
      text: lines.join(" "),
    };
  }
}
