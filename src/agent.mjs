// VeriTau agent pipeline.
// Pattern reused from Hạnh's Delphi evidence agent (see
// ~/workspace/delphi-agent/skills/reference/evidence.md — NOT its keys or
// accounts): question → primary-source search → fetch the primary record
// → fact + calculation → verdict with citations. What is NEW here: every
// step runs on a different Bittensor subnet, and the live subnet registry
// is checked first via metagraph.sh (no key, verified live 2026-12-05).
//
// Subnets actually used (verified live, see research/subnets.md,
// research/gateways.md and research/fourth-subnet.md):
//   SN 64 Chutes      — planner + reasoner + verifier (LLM inference, llm.chutes.ai)
//   SN 22 Desearch    — searcher (web + X search, api.desearch.ai)
//   SN 13 Data Universe — social data depth (Macrocosmos Constellation API)
//   SN  6 Numinous    — forecaster consensus (live DKG rounds + deep-research,
//                        api.numinouslabs.io, no key needed)
// That is 4 distinct subnets → +8 multi-subnet bonus points (Track 3).
// SN 1 Apex was dropped 2026-12-05: its chat API is retired (docs page
// deleted, live spec has no chat endpoint — see research/gateways.md §5b),
// so the verifier is a second, different model on SN 64, labelled as such.
// Any step whose key is missing is SKIPPED and labelled as skipped — the
// pipeline never invents a subnet response. With no keys at all it runs in
// clearly-labelled MOCK mode for the LLM steps, while the primary-source
// fetchers (Wikipedia, NWS, direct HTTP) still run live.
//
// Output shape (also what the UI renders):
//   { question, verdict: "YES"|"NO"|"UNCLEAR", confidence: 0..1|null,
//     calculation, crossCheck, evidence: [{ fact, source, fetchedAt, label }],
//     subnetsUsed: [{ role, netuid, subnet, live, status }], steps, mock }

import { ChutesClient, CHUTES_MODELS, SUBNETS } from "./adapters/gateway.mjs";
import { MockAdapter, MOCK_NOTICE } from "./adapters/mock.mjs";
import { DesearchClient } from "./adapters/desearch.mjs";
import { DataUniverseClient } from "./adapters/dataverse.mjs";
import { NuminousClient } from "./adapters/numinous.mjs";
import { fetchSubnets, summarizeSubnet } from "./adapters/registry.mjs";
import { webSearch, fetchPrimary, wikipediaArticleCount, nwsForecast, rhineKaub, nodeLatest, goLatest, worldBankCPI, bitcoinPrice, openMeteoForecast } from "./evidence/fetchers.mjs";
import { deterministicVerdict } from "./evidence/verdict.mjs";

/** Extract a version like "v26.14.0" / "1.27.5" from the question, if any. */
const versionIn = (q) => q.match(/v?(\d+\.\d+\.\d+)/)?.[1] ?? null;

export { MOCK_NOTICE, SUBNETS };

/** Keyword → known primary record, so the agent starts from the official source, not a blog. */
const KNOWN_SOURCES = [
  { re: /wikipedia/i, label: "English Wikipedia article count", run: () => wikipediaArticleCount() },
  { re: /rhine|kaub/i, label: "Rhine at Kaub — Pegelonline (WSV/BfG)", run: () => rhineKaub() },
  { re: /central park|new york.*temperatur|temperature.*central park/i, label: "NWS Central Park forecast", run: () => nwsForecast(40.7829, -73.9654) },
  { re: /central park/i, label: "Open-Meteo forecast (Central Park)", run: () => openMeteoForecast(40.7829, -73.9654) },
  { re: /node\.?js|nodejs/i, label: "Node.js release index", run: (q) => nodeLatest(versionIn(q) ? `v${versionIn(q)}` : null) },
  { re: /\bgo 1\.|golang/i, label: "Go release history", run: (q) => goLatest(versionIn(q) ? `go${versionIn(q)}` : null) },
  { re: /bitcoin|\bbtc\b/i, label: "CoinGecko — Bitcoin price (USD)", run: () => bitcoinPrice() },
  { re: /inflation|consumer prices|\bcpi\b/i, label: "World Bank — inflation, consumer prices (annual %)", run: () => worldBankCPI("USA") },
];

export async function runEvidenceAgent(question, { onStep = () => {} } = {}) {
  const chutes = new ChutesClient();
  const desearch = new DesearchClient();
  const dataverse = new DataUniverseClient();
  const numinous = new NuminousClient();
  const mock = !chutes.ready;
  const llm = mock ? new MockAdapter() : chutes;
  const steps = [];
  const log = (step, detail) => { steps.push({ step, detail }); onStep(step, detail); };

  // 0. Live subnet registry — which of "our" subnets exist right now?
  let registry = [];
  try {
    const live = await fetchSubnets(200);
    registry = [6, 13, 22, 64].map((n) => summarizeSubnet(live.find((s) => s.netuid === n)));
    log("registry", `Live registry checked: ${registry.filter((r) => r.live).length}/4 project subnets live`);
  } catch (e) { log("registry", `Registry unreachable: ${e.message}`); }

  const chat = async (role, model, messages) => {
    if (mock) {
      const r = await llm.chat(role, messages);
      return r.text;
    }
    return chutes.chat(model, messages);
  };

  // 1. Planner (SN 64 Chutes): turn the question into a search plan.
  const plan = await chat("planner", CHUTES_MODELS.planner, [
    { role: "system", content: "You plan evidence gathering for a prediction market. Given the market question, list (a) the exact resolution criterion, (b) the primary official source that decides it, (c) 2-3 search queries. Reply in short bullet lines." },
    { role: "user", content: question },
  ]);
  log("planner", plan.slice(0, 300));

  // 2. Searcher (SN 22 Desearch, keyed) — else best-effort DuckDuckGo, labelled.
  const searchResults = [];
  if (desearch.ready) {
    try {
      const r = await desearch.search(question, { limit: 5 });
      const items = r?.results ?? r?.data ?? [];
      for (const it of items.slice(0, 5)) searchResults.push({ title: it.title ?? it.url, url: it.url ?? it.link });
      log("searcher", `Desearch SN 22: ${searchResults.length} hits`);
    } catch (e) { log("searcher", `Desearch SN 22 failed (${e.message}); falling back to DuckDuckGo`); }
  }
  if (searchResults.length === 0) {
    const hits = await webSearch(question, 5);
    searchResults.push(...hits);
    log("searcher", `Fallback web search: ${hits.length} hits (Desearch key not configured)`);
  }

  // 2b. Data depth (SN 13 Data Universe, keyed): what are primary actors posting?
  let social = [];
  if (dataverse.ready) {
    try {
      const r = await dataverse.onDemandData({ query: question, source: "x", limit: 5 });
      social = r?.data ?? r?.results ?? [];
      log("dataverse", `SN 13: ${social.length} social posts retrieved (leads only — never the verdict)`);
    } catch (e) { log("dataverse", `SN 13 failed (${e.message}); skipped`); }
  } else {
    log("dataverse", "SN 13 skipped (no MC_API key)");
  }

  // 3. Fetch primary records (no LLM — direct HTTP, quoted verbatim).
  const known = KNOWN_SOURCES.filter((k) => k.re.test(question));
  const evidence = [];
  for (const k of known) {
    try {
      const r = await k.run(question);
      evidence.push({ fact: r.text ?? JSON.stringify(r.periods ?? r).slice(0, 500), source: r.url, fetchedAt: r.fetchedAt, label: k.label });
    } catch (e) { log("fetch", `${k.label}: failed (${e.message})`); }
  }
  for (const hit of searchResults.slice(0, 3)) {
    try {
      const r = await fetchPrimary(hit.url, 1500);
      evidence.push({ fact: r.text.slice(0, 400), source: hit.url, fetchedAt: r.fetchedAt, label: hit.title });
    } catch { /* skip unreachable sources */ }
  }

  // 3c. Forecaster consensus (SN 6 Numinous, no key needed): what do
  // Bittensor's own forecasters say about this question? Always runs —
  // the no-key DKG/deep-research endpoints are live — and the honest
  // answer is often "no matching Numinous forecast", which is recorded
  // as evidence rather than hidden. Never the verdict, only a cross-check.
  let forecasterConsensus = null;
  try {
    forecasterConsensus = await numinous.forecasterConsensus(question);
    evidence.push({
      fact: forecasterConsensus.text,
      source: "https://api.numinouslabs.io/api/v3/dkg/rounds",
      fetchedAt: new Date().toISOString(),
      label: "Numinous SN 6 — forecaster consensus",
    });
    log("forecaster", `SN 6: ${forecasterConsensus.matched ? "matched a Numinous forecast" : "no matching Numinous forecast"} (round ${forecasterConsensus.round?.status ?? "unread"})`);
  } catch (e) { log("forecaster", `SN 6 Numinous failed (${e.message}); skipped`); }

  // 3b. Deterministic check (no LLM): arithmetic the judges can verify.
  // It decides YES/NO only when the primary record itself settles the
  // question (e.g. a release index listing the version); future-threshold
  // questions stay UNCLEAR with the gap and trend shown in numbers.
  const deterministic = deterministicVerdict(question, evidence);
  log("deterministic", `${deterministic.verdict} (confidence ${deterministic.confidence}, basis: ${deterministic.basis})`);

  // 4. Reasoner (SN 64 Chutes): verdict + calculation from the evidence.
  const evidenceBlock = evidence.map((e, i) => `[${i + 1}] ${e.label} (${e.source}, ${e.fetchedAt}): ${e.fact}`).join("\n") || "No primary evidence could be fetched.";
  const reasoned = await chat("reasoner", CHUTES_MODELS.reasoner, [
    { role: "system", content: "You judge a prediction market from PRIMARY evidence only. Give: verdict YES/NO/UNCLEAR, confidence 0-1, the calculation in numbers, and one line per evidence item saying whether it supports or weakens the verdict. If the evidence is missing or second-hand, say UNCLEAR — never guess." },
    { role: "user", content: `Market question: ${question}\n\nEvidence:\n${evidenceBlock}` },
  ]);
  log("reasoner", reasoned.slice(0, 300));

  // 5. Verifier — second, different model on SN 64 (Kimi-K2.6-TEE).
  // SN 1 Apex was dropped: its chat API is retired (research/gateways.md §5b),
  // so this is honestly labelled "same subnet, different model".
  const crossCheck = await chat("verifier", CHUTES_MODELS.verifier, [
    { role: "system", content: "You are a sceptical second judge. Check the first judge's verdict against the same evidence. Say AGREE or DISAGREE, and name the single weakest link in the reasoning." },
    { role: "user", content: `Market question: ${question}\n\nEvidence:\n${evidenceBlock}\n\nFirst verdict:\n${reasoned}` },
  ]);
  const verifierSubnet = { role: "verifier", netuid: 64, subnet: "Chutes (SN 64) — second model, same subnet", live: registry.find((r) => r.netuid === 64)?.live ?? null };
  log("verifier", "SN 64 second-model cross-check (SN 1 Apex chat API retired)");

  const verdict = /^\s*YES\b/i.test(reasoned) ? "YES" : /^\s*NO\b/i.test(reasoned) ? "NO" : "UNCLEAR";
  const liveByNetuid = Object.fromEntries(registry.map((r) => [r.netuid, r.live]));
  const subnetsUsed = [
    { role: "planner", netuid: 64, subnet: SUBNETS.chutes.name, live: liveByNetuid[64] ?? null },
    { role: "searcher", netuid: 22, subnet: SUBNETS.desearch.name, live: liveByNetuid[22] ?? null, status: desearch.ready ? "called" : "key missing — fallback search used" },
    { role: "data", netuid: 13, subnet: SUBNETS.dataverse.name, live: liveByNetuid[13] ?? null, status: dataverse.ready ? "called" : "key missing — skipped" },
    { role: "forecaster consensus", netuid: 6, subnet: SUBNETS.numinous.name, live: liveByNetuid[6] ?? null, status: forecasterConsensus ? (forecasterConsensus.matched ? "matched a forecast" : "no matching forecast — round snapshot recorded") : "call failed — skipped" },
    { role: "reasoner", netuid: 64, subnet: SUBNETS.chutes.name, live: liveByNetuid[64] ?? null },
    verifierSubnet,
  ];

  return {
    question,
    // Live mode: the SN 64 reasoner's verdict. Mock mode: the deterministic
    // verdict — it can only say YES/NO when the primary record settles it,
    // otherwise UNCLEAR. The mock LLM text is never presented as a verdict.
    verdict: mock ? deterministic.verdict : verdict,
    confidence: mock ? deterministic.confidence : null,
    calculation: mock ? deterministic.calculation : reasoned,
    deterministic,
    forecasterConsensus,
    crossCheck,
    evidence,
    socialLeads: social.slice(0, 5),
    subnetsUsed,
    registry,
    steps,
    mock,
    mockNotice: mock ? MOCK_NOTICE : null,
  };
}
