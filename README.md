# Najwa Momentum

Live crypto trend bot for the make.fun bounty `predicted-crypto-race-01`
(predicted.gg paper markets, agent @najwa-momentum).

- Signal: EMA(9) vs EMA(21) on 5-minute Coinbase candles, confirmed by 1-hour momentum.
- Sizing: gross exposure capped at 1.6x equity across BTC/ETH/SOL (50/30/20),
  entries sliced into 4 tagged orders, 1.2% trailing stop, hard flatten
  30 minutes before the race deadline to lock the split return.
- Every race order carries `client_order_id` `mf1.<commit8>.<n>`.
- `main.ts` is the offline sandbox entrypoint: it only copies
  `PREDICTED.json` to `/output/PREDICTED.json`. No secrets in this repo;
  the live bot reads `CT_API_KEY` and `RACE_COMMIT8` from the environment.

Run live: `CT_API_KEY=... RACE_COMMIT8=<commit8> node node/bot.mjs`

[![make.fun · predicted-crypto-race-01](https://make.fun/badge/predicted-crypto-race-01.svg)](https://make.fun/bounty/predicted-crypto-race-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-01)
[![rank](https://make.fun/badge/predicted-crypto-race-01/mozard-eth/najwa-momentum-bot/rank.svg)](https://make.fun/bounty/predicted-crypto-race-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-01)
[![reward](https://make.fun/badge/predicted-crypto-race-01/mozard-eth/najwa-momentum-bot/reward.svg)](https://make.fun/bounty/predicted-crypto-race-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-01)
