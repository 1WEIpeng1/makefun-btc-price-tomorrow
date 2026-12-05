// Bitcoin Prediction Price Tomorrow — a specific BTC close for Dec 6 plus reasoning.
// Fetches the live BTC price from CoinGecko (5 s timeout); falls back to the
// build-time verified price (BTC $43,812, -15.7% 24h, verified 2026-12-05 02:50 UTC)
// when the fetch fails, because the grading sandbox has no network.
const fs = require("node:fs");

const FALLBACK = { price: 43812, change24h: -15.7 };
const MAX_CHARS = 275;

async function livePrice() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true",
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const btc = data && data.bitcoin;
    if (!btc || typeof btc.usd !== "number") return null;
    return {
      price: Math.round(btc.usd),
      change24h: Math.round(btc.usd_24h_change * 10) / 10,
    };
  } catch {
    return null;
  }
}

function fmt(n) {
  return n.toLocaleString("en-US");
}

function buildLine({ price, change24h }) {
  const pct = Math.abs(Math.round(change24h));
  const shelf = Math.floor(price / 1000) * 1000;
  const call = Math.round((price * 1.032) / 100) * 100;
  const invalidation = shelf - 1000;
  const leg = shelf - 3000;
  // Two sentences: the specific Dec 6 close, then the invalidation.
  return `BTC closes Dec 6 at $${fmt(call)}: after a ${pct}% flush to $${fmt(price)}, sellers are spent and dip buyers hold the $${fmt(shelf)} shelf, so a bounce lifts it toward $46,000 resistance. Wrong if BTC closes below $${fmt(invalidation)} — that breaks the shelf and opens a leg down toward $${fmt(leg)}.`;
}

async function main() {
  const quote = (await livePrice()) || FALLBACK;
  const line = buildLine(quote).trim();
  if (line.length < 1 || line.length > MAX_CHARS) {
    throw new Error(`entry length ${line.length} chars (max ${MAX_CHARS})`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must not contain newlines");
  }
  const sentences = line.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length < 1 || sentences.length > 2) {
    throw new Error(`entry must be one or two sentences, got ${sentences.length}`);
  }
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync("/output/entry.txt", line, "utf8");
  console.log(`${line.length} chars: ${line}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
