# Primus Final Stretch Planner 🏁

**Live:** https://rezaets.github.io/primus-final-stretch/

Community XP is winding down (Dec 27 last submissions, Dec 31 XP ends) and
about 1 in 5 Primus proof tasks fails with a cryptic error code. This little
tool helps ordinary users spend their remaining time and fees wisely:

1. **Account picker** — tick the accounts you already have (X, GitHub,
   Binance, Spotify…). No new-account grind.
2. **Ranked plan** — the ~30 AlphaNet proof tasks ranked by finish rate ÷
   effort, with total estimated cost (~$0.05/task on Base), time, and how
   many to expect to fail. Mark tasks done/failed; progress is saved in
   your browser.
3. **Preflight checklist** — desktop, extension on, logged in first, email
   match, a little Base ETH.
4. **Fix-my-verification** — paste an error code (`30001:403`, `00002`, …)
   and get a plain-language verdict: what happened, who can fix it
   (you / wait / Primus / skip), whether to retry, and the exact next step.

Everything runs client-side. No wallet connection, no backend, no tracking.

## Data sources

- Task list, group finish rates (51–91%) and costs: airdropsea's analysis
  of 10 days of public Base proof logs, Dec 5–15, 2026
  (https://www.airdropsea.app/primus/thirty-tasks-for-a-dollar-fifty).
  Points per task aren't public without connecting a wallet, so the tool
  ranks by finish rate and effort only — no invented points.
- Error meanings: the public `ErrorCodeMAP` in
  [primus-labs/zktls-js-sdk](https://github.com/primus-labs/zktls-js-sdk)
  (`src/error.ts`). The retry/wait/skip advice is this tool's
  plain-language layer.
- Deadlines: Primus Discord announcements as relayed publicly.

## Run / test

Static site — open `index.html`, or:

```bash
node test/logic.test.js   # ranking + error-triage tests
```

Unofficial community tool, not affiliated with Primus Labs.
