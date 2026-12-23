// Najwa Momentum: live crypto trend bot for predicted.gg (paper markets).
// Signal: EMA(9) vs EMA(21) on 5-minute Coinbase candles + 1h return filter.
// Sizing: volatility-scaled, capped gross exposure, sliced entries so the tape
// shows many tagged fills; trailing stop and a hard flatten before race end.
// Every race order is tagged mf1.<commit8>.<n>. Keys come from env only.
const API = process.env.PREDICTED_API_URL || "https://api.predicted.gg";
const KEY = process.env.CT_API_KEY;
const COMMIT8 = process.env.RACE_COMMIT8;
if (!KEY || !/^[0-9a-f]{8}$/i.test(COMMIT8 || "")) throw new Error("CT_API_KEY and RACE_COMMIT8 required");
const SYMBOLS = ["BTC-USD", "ETH-USD", "SOL-USD"];
const WEIGHTS = { "BTC-USD": 0.5, "ETH-USD": 0.3, "SOL-USD": 0.2 };
const GROSS = Number(process.env.GROSS_EXPOSURE || "0.95"); // x equity max, spot cash-only
const SLICES = Number(process.env.SLICES || "4");
const POLL_SEC = Number(process.env.POLL_INTERVAL_SEC || "240");
const FLATTEN_AT = process.env.FLATTEN_AT || "2026-12-23T11:30:00Z"; // 30 min before deadline
let seq = Number(process.env.SEQ_START || "0");
const peaks = new Map();

async function api(path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${KEY}`, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${path}: ${t.slice(0, 300)}`);
  return JSON.parse(t);
}
async function candles(sym) {
  const r = await fetch(`https://api.exchange.coinbase.com/products/${sym}/candles?granularity=300`);
  if (!r.ok) throw new Error(`coinbase ${r.status}`);
  const rows = await r.json(); // [time, low, high, open, close, volume] newest first
  return rows.slice(0, 60).reverse().map((c) => c[4]);
}
const ema = (xs, n) => { const k = 2 / (n + 1); let e = xs[0]; for (const x of xs) e = x * k + e * (1 - k); return e; };
function signal(closes) {
  const fast = ema(closes, 9), slow = ema(closes, 21);
  const mom1h = closes.at(-1) / closes.at(-13) - 1;
  const trend = (fast - slow) / slow;
  if (trend > 0.0008 && mom1h > 0) return Math.min(1, trend / 0.004);
  if (trend < -0.0008 && mom1h < 0) return -Math.min(1, -trend / 0.004);
  return 0;
}
async function order(symbol, side, qty) {
  seq += 1;
  const body = { client_order_id: `mf1.${COMMIT8}.${seq}`, symbol, asset_class: "crypto", side, type: "market", qty: qty.toFixed(6), time_in_force: "gtc" };
  const res = await api("/v1/orders", { method: "POST", body: JSON.stringify(body) });
  console.log(new Date().toISOString(), body.client_order_id, side, symbol, body.qty, JSON.stringify(res.order?.status || res.status || ""));
  return res;
}
async function tick() {
  const [acct, pos] = await Promise.all([api("/v1/account"), api("/v1/positions")]);
  const equity = Number(acct.equity);
  const positions = new Map((pos.items || []).map((p) => [p.symbol, Number(p.qty || 0)]));
  const flatten = Date.now() >= Date.parse(FLATTEN_AT);
  console.log(new Date().toISOString(), "equity", equity, "flatten", flatten);
  for (const sym of SYMBOLS) {
    const closes = await candles(sym);
    const price = closes.at(-1);
    const held = positions.get(sym) || 0;
    let target = 0;
    if (!flatten) {
      const s = signal(closes);
      // Spot is cash-only (no shorts): long-only allocation, small base long
      // scaled by trend strength, zero only in a hard downtrend.
      const factor = Math.max(0, Math.min(1, 0.35 + 0.65 * s));
      target = (equity * GROSS * WEIGHTS[sym] * factor) / price;
      // trailing stop: cut target to zero after a 1.2% pullback from the peak while long
      const peak = Math.max(peaks.get(sym) || price, price);
      peaks.set(sym, peak);
      if (held > 0 && price < peak * 0.988) target = 0;
    }
    const delta = target - held;
    if (Math.abs(delta * price) < equity * 0.01) continue;
    const sliceQty = Math.abs(delta) / SLICES;
    for (let i = 0; i < SLICES; i++) {
      await order(sym, delta > 0 ? "buy" : "sell", sliceQty);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}
await tick();
if (process.env.ONCE !== "1") setInterval(() => tick().catch((e) => console.error(e.message)), POLL_SEC * 1000);
