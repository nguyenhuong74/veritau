// VeriTau CLI: node src/cli.mjs "Will ... ?"
// Prints the evidence report as JSON, plus a short human summary.
// Needs no keys to run; without a gateway key it runs in clearly-labelled MOCK mode.
import { runEvidenceAgent } from "./agent.mjs";

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(`VeriTau — evidence agent for prediction markets, powered by Bittensor subnets.
Usage: node src/cli.mjs "Will the Rhine water level at Kaub be below 85 cm on Dec 7, 2026?"
       node src/cli.mjs --serve   (same as: npm run serve)

Without CHUTES_API_KEY in .env the agent runs in MOCK mode:
it still fetches live primary sources and checks the arithmetic
deterministically, but the LLM steps are labelled placeholders.`);
  process.exit(0);
}
if (args[0] === "--serve") {
  await import("./server.mjs");
  process.exit(0);
}

const question = args.join(" ");
const report = await runEvidenceAgent(question, {
  onStep: (step, detail) => console.error(`[${step}] ${detail}`),
});

console.log(JSON.stringify(report, null, 2));
console.log("\n--- SUMMARY ---");
console.log(`Question: ${report.question}`);
console.log(`Verdict:  ${report.verdict}${report.mock ? " (MOCK — no live subnet call)" : ""}`);
console.log(`Confidence: ${report.confidence ?? "—"} (basis: ${report.deterministic?.basis ?? "—"})`);
console.log(`Calculation: ${report.calculation}`);
console.log(`Evidence items: ${report.evidence.length}`);
for (const e of report.evidence) console.log(` - [${e.label}] ${e.source}`);
console.log(`Subnets used: ${report.subnetsUsed.map((s) => `SN ${s.netuid} ${s.subnet}${s.status ? ` (${s.status})` : ""}${s.live === false ? " (not live)" : ""}`).join(", ")}`);
console.log(`Distinct subnets: ${new Set(report.subnetsUsed.map((s) => s.netuid)).size} → multi-subnet bonus +${{ 1: 0, 2: 3, 3: 6, 4: 8 }[new Set(report.subnetsUsed.map((s) => s.netuid)).size] ?? 10}`);
