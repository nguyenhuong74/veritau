// VeriTau smoke tests — run: node --test test/
// Only tests things that need no API key: the live registry, the public
// primary-source fetchers, and the mock-mode pipeline (labelled).
import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchSubnets } from "../src/adapters/registry.mjs";
import { wikipediaArticleCount, rhineKaub } from "../src/evidence/fetchers.mjs";
import { runEvidenceAgent } from "../src/agent.mjs";

test("live registry lists our four subnets as active", async () => {
  const subnets = await fetchSubnets(200);
  for (const netuid of [6, 13, 22, 64]) {
    const s = subnets.find((x) => x.netuid === netuid);
    assert.ok(s, `SN ${netuid} missing from registry`);
    assert.equal(s.status, "active", `SN ${netuid} not active`);
  }
});

test("wikipedia siteinfo returns a plausible article count", async () => {
  const r = await wikipediaArticleCount();
  assert.ok(r.articles > 7_000_000, `articles=${r.articles}`);
});

test("rhine Kaub measurement returns a plausible level", async () => {
  const r = await rhineKaub();
  assert.ok(r.level > 0 && r.level < 1000, `level=${r.level}`);
});

test("mock-mode pipeline returns UNCLEAR and labels itself", async () => {
  const report = await runEvidenceAgent("Will English Wikipedia reach 7,275,500 articles by Dec 10, 2026?");
  assert.equal(report.mock, true);
  assert.equal(report.verdict, "UNCLEAR");
  assert.ok(report.mockNotice?.includes("MOCK"));
  assert.ok(report.evidence.length >= 1);
});

import { deterministicVerdict } from "../src/evidence/verdict.mjs";
import { nodeLatest, goLatest, bitcoinPrice, worldBankCPI, openMeteoForecast } from "../src/evidence/fetchers.mjs";
import { NuminousClient } from "../src/adapters/numinous.mjs";

test("numinous SN 6 health is ok and a DKG round is live, no key", async () => {
  const n = new NuminousClient();
  const h = await n.health();
  assert.equal(h.status, "ok");
  const rounds = await n.rounds();
  assert.ok(rounds.length >= 1, "no DKG rounds");
  const current = rounds.find((r) => r.status === "accepting") ?? rounds[0];
  assert.ok(current.questions > 0, "current round has no questions");
});

test("numinous deep-research returns found:false for an ad-hoc question, no key", async () => {
  const n = new NuminousClient();
  const dr = await n.deepResearch("Will the Rhine water level at Kaub be below 85 cm on Dec 7, 2026?");
  assert.equal(dr.found, false);
});

test("numinous forecaster consensus matches round entities for a US/Russia question", async () => {
  const n = new NuminousClient();
  const c = await n.forecasterConsensus("Will the United States impose new sanctions on Russia in December 2026?");
  // Deep-research has no storyline for the ad-hoc question, but the live
  // DKG round does ask about the United States / Russia entities.
  assert.equal(c.deepResearch?.found, false);
  assert.ok(c.matched, "expected an entity match in the live round");
  assert.ok(c.matchedEntities.length >= 1, `matchedEntities=${c.matchedEntities}`);
  assert.ok(c.round, "no round in consensus");
  assert.ok(c.text.includes("Numinous"), c.text);
});

test("open-meteo forecast returns 7 daily lows/highs for Central Park", async () => {
  const r = await openMeteoForecast(40.7829, -73.9654);
  // Open-Meteo's free tier rate-limits by IP; when limited, the fetcher
  // must say so honestly instead of faking a forecast.
  if (r.error) {
    assert.ok(r.text.includes("rate-limited"), r.text);
    assert.equal(r.daily.length, 0);
    return;
  }
  assert.equal(r.daily.length, 7);
  const dec10 = r.daily.find((d) => d.date === "2026-12-10");
  assert.ok(dec10, "no Dec 10 entry");
  assert.ok(dec10.minF < dec10.maxF, `minF=${dec10.minF} maxF=${dec10.maxF}`);
});

test("deterministic verdict: Central Park Dec 10 low stays UNCLEAR with the forecast gap", () => {
  const d = deterministicVerdict("Will the low temperature in Central Park be below 32°F on Dec 10, 2026?", [
    { label: "Open-Meteo forecast (Central Park)", fact: "Open-Meteo 7-day forecast (Central Park area, °F): 2026-12-10 low 41.8°F / high 47.1°F. This is a forecast, not the settled record — the market resolves on the actual measured low." },
  ]);
  assert.equal(d.verdict, "UNCLEAR");
  assert.ok(d.calculation.includes("41.8°F") && d.calculation.includes("32°F"), d.calculation);
});

test("mock-mode pipeline uses 4 distinct subnets (bonus +8)", async () => {
  const report = await runEvidenceAgent("Has Node.js v26.14.0 been released?");
  assert.equal(report.mock, true);
  const distinct = new Set(report.subnetsUsed.map((s) => s.netuid));
  assert.deepEqual([...distinct].sort((a, b) => a - b), [6, 13, 22, 64]);
  assert.ok(report.subnetsUsed.some((s) => s.netuid === 6 && s.role === "forecaster consensus"));
  assert.ok(report.forecasterConsensus?.round, "no forecaster consensus in report");
  assert.ok(report.evidence.some((e) => e.label.includes("Numinous SN 6")));
});

test("node release index lists v26.14.0 with a date", async () => {
  const r = await nodeLatest("v26.14.0");
  assert.ok(r.found, "v26.14.0 not found in Node index");
  assert.equal(r.found.version, "v26.14.0");
  assert.ok(r.found.date, "no release date");
});

test("go release history does not list go1.27.5 yet", async () => {
  const r = await goLatest("go1.27.5");
  assert.equal(r.found, null);
  assert.ok(r.latestStable?.version?.startsWith("go1."), `latestStable=${r.latestStable?.version}`);
});

test("bitcoin price returns a plausible USD price", async () => {
  const r = await bitcoinPrice();
  assert.ok(r.usd > 1000 && r.usd < 1_000_000, `usd=${r.usd}`);
});

test("world bank CPI returns a recent non-null US value", async () => {
  const r = await worldBankCPI("USA");
  assert.ok(r.year >= 2023, `year=${r.year}`);
  assert.ok(r.value > 0 && r.value < 20, `value=${r.value}`);
});

test("deterministic verdict: released version is YES", () => {
  const d = deterministicVerdict("Has Node.js v26.14.0 been released?", [
    { label: "Node.js release index", fact: "Node.js v26.14.0 was released on 2026-11-30 (LTS: Lithium, npm 11.21.3). It is listed in the official release index." },
  ]);
  assert.equal(d.verdict, "YES");
  assert.ok(d.confidence >= 0.9);
});

test("deterministic verdict: unreleased version is NO", () => {
  const d = deterministicVerdict("Has Go 1.27.5 been released?", [
    { label: "Go release history", fact: "Go go1.27.5 is NOT listed in the official release history. Newest stable release: go1.27.4." },
  ]);
  assert.equal(d.verdict, "NO");
  assert.ok(d.confidence >= 0.9);
});

test("deterministic verdict: future Rhine threshold stays UNCLEAR with the gap", () => {
  const d = deterministicVerdict("Will the Rhine water level at Kaub be below 85 cm at 12:00 UTC on Dec 7, 2026?", [
    { label: "Rhine at Kaub — Pegelonline (WSV/BfG)", fact: "Rhine at Kaub: latest measurement 97 cm at 2026-12-04T19:15:00+01:00 (Pegelonline REST API). Change over the last 24h: -9 cm." },
  ]);
  assert.equal(d.verdict, "UNCLEAR");
  assert.ok(d.calculation.includes("97 cm") && d.calculation.includes("85 cm"), d.calculation);
});

test("mock-mode pipeline now decides the Node release question", async () => {
  const report = await runEvidenceAgent("Has Node.js v26.14.0 been released?");
  assert.equal(report.mock, true);
  assert.equal(report.verdict, "YES");
  assert.ok(report.deterministic?.basis === "release-index");
  assert.ok(report.evidence.length >= 1);
});
