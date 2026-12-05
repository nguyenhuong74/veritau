// Mock adapter — used ONLY when no gateway API key is configured.
// It returns clearly-labelled canned reasoning so the pipeline, UI and demo
// can be exercised end-to-end without a live subnet. The UI and CLI always
// print "MOCK — no live Bittensor call was made" when this adapter is used,
// so a judge can never mistake demo output for a live subnet response.
//
// The mock is question-aware: it quotes the evidence numbers it was given
// back, so the demo shows the real primary-record data even though the
// *judgement* is a placeholder. The verdict itself never comes from the
// mock — see src/evidence/verdict.mjs (deterministic, primary-record only).

export const MOCK_NOTICE = "MOCK — no live Bittensor subnet call was made (no gateway API key configured). Set CHUTES_API_KEY in .env to call live subnets on SN 64 Chutes.";

const pick = (text, re) => text.match(re)?.[0] ?? null;

export class MockAdapter {
  constructor() { this.gateway = "mock"; }
  get ready() { return true; }
  async chat(role, messages) {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const q = lastUser?.content || "";
    const evidenceLines = q.split("\n").filter((l) => /^\[\d+\]/.test(l.trim())).slice(0, 5);
    let text;
    if (role === "planner") {
      const criterion = pick(q, /(below|above)\s+[\d,.]+[^.\n]*/i) ?? "the threshold stated in the question";
      text = [
        `[MOCK ${role}] Plan (placeholder — live mode runs this on SN 64 Chutes):`,
        `- Resolution criterion: ${criterion}.`,
        "- Primary source: the official record for the thing being measured (see evidence below), not news coverage.",
        "- Queries: official statistics / forecast / release index for the named item.",
        "Weakest link: no live LLM call was made, so this plan is keyword-derived, not reasoned.",
      ].join("\n");
    } else if (role === "verifier") {
      text = [
        `[MOCK ${role}] Cross-check (placeholder — live mode runs a second model on SN 64 Chutes):`,
        "- AGREE/DISAGREE cannot be given without a live second opinion.",
        "- Weakest link: the verdict above comes from the deterministic check of the primary records, not from an LLM judge.",
        evidenceLines.length ? `- Evidence quoted: ${evidenceLines.map((l) => l.slice(0, 160)).join(" | ")}` : "- No evidence items were available to check.",
      ].join("\n");
    } else {
      // reasoner (and any other role): quote the evidence numbers back.
      text = [
        `[MOCK ${role}] Reasoning (placeholder — live mode runs this on SN 64 Chutes):`,
        evidenceLines.length
          ? evidenceLines.map((l) => `- ${l.slice(0, 300)}`).join("\n")
          : "- No primary evidence could be fetched for this question.",
        "Verdict: see the deterministic calculation in the report — it is computed from these numbers, not from this placeholder.",
      ].join("\n");
    }
    return { text, role, subnet: `mock:${role}`, netuid: null, model: "mock", gateway: "mock" };
  }
}
