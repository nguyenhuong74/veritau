// Live Bittensor subnet registry, via metagraph.sh (https://api.metagraph.sh).
// Verified 2026-12-05 from this VM: GET /api/v1/subnets?limit=5 returns
// HTTP 200, live metagraph data from the Finney chain (bittensor SDK 10.4.0),
// no API key required. This is the agent's "which subnets exist and are
// live right now" layer — chain-direct data, not a static list.
// Fallback: Bittensor.ai API (https://api.bittensor.ai/api/v2/openapi.json,
// also reachable without a key for the spec) needs an API key for data.

const METAGRAPH_API = "https://api.metagraph.sh/api/v1";

/** Fetch the live subnet list (paginated by the API). Returns raw entries. */
export async function fetchSubnets(limit = 20) {
  const res = await fetch(`${METAGRAPH_API}/subnets?limit=${limit}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`metagraph.sh ${res.status}`);
  const data = await res.json();
  return data?.data?.subnets ?? [];
}

/** One subnet by NetUID, or null if not found. */
export async function fetchSubnet(netuid) {
  const subnets = await fetchSubnets(200);
  return subnets.find((s) => s.netuid === netuid) ?? null;
}

/** Small summary the UI shows next to each role: live? how many participants? */
export function summarizeSubnet(s) {
  if (!s) return { live: false, note: "not found in live registry" };
  return {
    netuid: s.netuid,
    name: s.name ?? s.native_name ?? `subnet-${s.netuid}`,
    live: s.status === "active" && s.lifecycle === "active",
    status: s.status,
    participants: s.participant_count ?? null,
    tempo: s.tempo ?? null,
    website: s.website_url ?? null,
    repo: s.source_repo ?? null,
  };
}
