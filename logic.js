// Final Stretch Planner logic — pure functions, shared by page + tests.
(function (root) {
  'use strict';

  // Task data: groups + finish rates from airdropsea analysis of 10 days of
  // public Base proof logs (Dec 5-15, 2026), updated Dec 15, 2026.
  // Points per task are NOT public without connecting a wallet, so ranking
  // uses finish rate and effort only — no invented points.
  var GROUPS = {
    trading:  { label: 'Trading results', rate: 0.91 },
    videos:   { label: 'Videos made', rate: 0.88 },
    accounts: { label: 'Accounts', rate: 0.82 },
    where:    { label: 'Where & what', rate: 0.80 },
    exchange: { label: 'Exchange level', rate: 0.75 },
    ai:       { label: 'AI use', rate: 0.62 },
    identity: { label: 'Identity', rate: 0.51 }
  };

  // account: what the user ticks. effort: rough minutes incl. login.
  var TASKS = [
    { id:'aster-pnl',    name:'Aster — trading result (30d)',      account:'Aster',      group:'trading',  minutes:3 },
    { id:'fomo-pnl',     name:'fomo — trading result (30d)',       account:'fomo',       group:'trading',  minutes:3 },
    { id:'hl-pnl',       name:'Hyperliquid — trading result (30d)',account:'Hyperliquid',group:'trading',  minutes:3 },
    { id:'poly-pnl',     name:'Polymarket — trading result (30d)', account:'Polymarket', group:'trading',  minutes:3 },
    { id:'veed',         name:'Veed — videos made',                account:'Veed',       group:'videos',   minutes:3 },
    { id:'dreamina',     name:'Dreamina — videos made',            account:'Dreamina',   group:'videos',   minutes:3 },
    { id:'capcut',       name:'CapCut — videos made',              account:'CapCut',     group:'videos',   minutes:3 },
    { id:'hailuo',       name:'Hailuo — videos made',              account:'Hailuo',     group:'videos',   minutes:3 },
    { id:'x-account',    name:'X — account',                       account:'X',          group:'accounts', minutes:2 },
    { id:'tiktok',       name:'TikTok — account',                  account:'TikTok',     group:'accounts', minutes:3 },
    { id:'github-acct',  name:'GitHub — account',                  account:'GitHub',     group:'accounts', minutes:2 },
    { id:'luma-acct',    name:'Luma — account',                    account:'Luma',       group:'accounts', minutes:3 },
    { id:'spotify',      name:'Spotify — account',                 account:'Spotify',    group:'accounts', minutes:2 },
    { id:'google',       name:'Google — account / email',          account:'Google',     group:'accounts', minutes:2 },
    { id:'naver',        name:'Naver — account',                   account:'Naver',      group:'accounts', minutes:4 },
    { id:'linkedin-acct',name:'LinkedIn — account',                account:'LinkedIn',   group:'accounts', minutes:3 },
    { id:'discord-tz',   name:'Discord — timezone',                account:'Discord',    group:'where',    minutes:2 },
    { id:'github-proj',  name:'GitHub — projects',                 account:'GitHub',     group:'where',    minutes:3 },
    { id:'linkedin-loc', name:'LinkedIn — location',               account:'LinkedIn',   group:'where',    minutes:3 },
    { id:'binance',      name:'Binance — account level',           account:'Binance',    group:'exchange', minutes:4 },
    { id:'okx',          name:'OKX — account level',               account:'OKX',        group:'exchange', minutes:4 },
    { id:'bybit',        name:'Bybit — account level',             account:'Bybit',      group:'exchange', minutes:4 },
    { id:'bitget',       name:'Bitget — account level',            account:'Bitget',     group:'exchange', minutes:4 },
    { id:'chatgpt',      name:'ChatGPT — AI use',                  account:'ChatGPT',    group:'ai',       minutes:3 },
    { id:'cursor',       name:'Cursor — AI use',                   account:'Cursor',     group:'ai',       minutes:3 },
    { id:'minimax',      name:'MiniMax — AI use',                  account:'MiniMax',    group:'ai',       minutes:3 },
    { id:'deepseek',     name:'DeepSeek — AI use',                 account:'DeepSeek',   group:'ai',       minutes:3 },
    { id:'x-followers',  name:'X — followers',                     account:'X',          group:'identity', minutes:2 },
    { id:'luma-events',  name:'Luma — events attended',            account:'Luma',       group:'identity', minutes:3 },
    { id:'github-contrib',name:'GitHub — contributions',           account:'GitHub',     group:'identity', minutes:3 }
  ];

  var COST_PER_TASK_USD = 0.05; // ~0.000035 ETH + Base gas, Dec 15 2026

  function accounts() {
    var seen = {}, out = [];
    TASKS.forEach(function (t) { if (!seen[t.account]) { seen[t.account] = 1; out.push(t.account); } });
    return out.sort();
  }

  // Rank: expected finishes per minute (finish rate / minutes).
  function rankTasks(selectedAccounts) {
    var sel = {};
    (selectedAccounts || []).forEach(function (a) { sel[a] = 1; });
    return TASKS.filter(function (t) { return sel[t.account]; })
      .map(function (t) {
        var rate = GROUPS[t.group].rate;
        return Object.assign({}, t, {
          rate: rate, groupLabel: GROUPS[t.group].label,
          score: rate / t.minutes, costUsd: COST_PER_TASK_USD
        });
      })
      .sort(function (a, b) { return b.score - a.score || b.rate - a.rate; });
  }

  function planTotals(ranked) {
    var minutes = ranked.reduce(function (s, t) { return s + t.minutes; }, 0);
    var expected = ranked.reduce(function (s, t) { return s + t.rate; }, 0);
    return {
      tasks: ranked.length,
      costUsd: +(ranked.length * COST_PER_TASK_USD).toFixed(2),
      minutes: minutes,
      expectedDone: +expected.toFixed(1),
      expectedFail: +(ranked.length - expected).toFixed(1)
    };
  }

  // Error triage. Messages grounded in zktls-js-sdk src/error.ts ErrorCodeMAP;
  // verdicts (who acts / retry / wait) are this tool's plain-language layer.
  // who: 'you' | 'wait' | 'primus' | 'skip'
  var ERRORS = {
    '00000': { title:'Too many tries', who:'wait', retry:'later', wait:'a few hours',
      what:'Primus is rate-limiting you — too many attempts in a short window.',
      next:'Stop retrying now. Come back in a few hours and do one task at a time.' },
    '00001': { title:'Algorithm failed to start', who:'you', retry:'now', wait:'—',
      what:'The proof engine did not start in your browser.',
      next:'Refresh the page, make sure the Primus extension is enabled, then try once more.' },
    '00002': { title:'Verification timed out', who:'wait', retry:'later', wait:'15–30 minutes',
      what:'The proof took too long and gave up. This is one of the most common failures.',
      next:'Check you are logged into the target site in the same browser, then retry once. If it times out twice, leave it for today.' },
    '00003': { title:'Another verification is running', who:'wait', retry:'later', wait:'until the current one finishes',
      what:'Only one verification can run at a time.',
      next:'Wait for the running one to finish (or fail), then start this one. Do not open tasks in parallel tabs.' },
    '00004': { title:'You cancelled it', who:'you', retry:'now', wait:'—',
      what:'The verification was cancelled from your side.',
      next:'Just run it again when ready.' },
    '00005': { title:'Invalid parameters', who:'primus', retry:'no', wait:'—',
      what:'The task sent bad parameters to the SDK — not something you typed.',
      next:'Screenshot the code + task name and report it in the Primus Discord. Retrying rarely helps.' },
    '00006': { title:'Extension not found', who:'you', retry:'now', wait:'—',
      what:'The Primus browser extension is not installed or not enabled.',
      next:'Install/enable the Primus extension (Chrome/Edge desktop), refresh the page, retry. Tasks do not work on a phone.' },
    '00007': { title:'Target page would not load', who:'you', retry:'now', wait:'—',
      what:'The site being verified could not be loaded.',
      next:'Open the site yourself in a tab, log in, then retry the task.' },
    '00013': { title:'No verifiable data found', who:'you', retry:'now', wait:'—',
      what:'Primus looked at your account and found nothing to prove — usually you are not logged in, or the account has no activity yet.',
      next:'Log into the site in this browser first and check the account actually has the thing being proved. Empty/new accounts fail here.' },
    '00014': { title:'Connection dropped mid-proof', who:'wait', retry:'later', wait:'a few minutes',
      what:'Your connection interrupted the verification.',
      next:'Retry on a stable connection. Avoid VPN switches mid-task.' },
    '00019': { title:'Primus backend issue', who:'primus', retry:'later', wait:'a few hours',
      what:'A Primus server-side problem, not your setup.',
      next:'Wait a few hours. If it persists, report code + task name in Discord.' },
    '00102': { title:'You do not meet the rule', who:'skip', retry:'no', wait:'—',
      what:'Your account does not satisfy what this task requires (followers, level, activity…).',
      next:'Skip this task. Retrying will not change the result — do tasks for accounts where you genuinely qualify.' },
    '00103': { title:'Account already linked to another wallet', who:'skip', retry:'no', wait:'—',
      what:'One account goes with one wallet, and this account was already proved with a different wallet.',
      next:'Use the original wallet for this account, or skip the task. Do not keep retrying with new wallets.' },
    '00104': { title:'Requirements not met', who:'skip', retry:'no', wait:'—',
      what:'Your account does not meet this task\u2019s requirements.',
      next:'Skip it and spend your time/fees on tasks you qualify for.' },
    '01000': { title:'Attestation timed out', who:'wait', retry:'later', wait:'15–30 minutes',
      what:'The attestor did not finish in time.',
      next:'Retry once later. Repeated timeouts usually mean network congestion — come back another hour.' },
    '30001': { title:'Site response error', who:'wait', retry:'later', wait:'30+ minutes',
      what:'The target site returned an error to the verification request.',
      next:'Log into the site normally first, then retry later. If it keeps failing, the site may be blocking automated checks.' },
    '30001:401': { title:'Session expired', who:'you', retry:'now', wait:'—',
      what:'Your login session on the target site expired.',
      next:'Log into the site again in this browser, then retry immediately.' },
    '30001:403': { title:'Site blocked the request', who:'wait', retry:'later', wait:'a few hours',
      what:'The site\u2019s risk control blocked the verification request. Retrying right away usually makes the block longer.',
      next:'Do NOT hammer retry. Wait a few hours, make sure you are logged in normally, then try once.' },
    '30001:404': { title:'Request URL not detected', who:'primus', retry:'no', wait:'—',
      what:'Primus could not find the expected request — the site may have changed.',
      next:'Report code + task name in the Primus Discord. This needs a template update on their side.' },
    '30001:429': { title:'Rate-limited by the site', who:'wait', retry:'later', wait:'1–2 hours',
      what:'The site is throttling requests from your account/IP.',
      next:'Wait 1–2 hours before retrying. Spread tasks out instead of doing them back-to-back.' },
    '99999': { title:'Undefined error', who:'wait', retry:'later', wait:'30+ minutes',
      what:'Something failed without a specific code.',
      next:'Retry once later. If the same task keeps giving 99999, report it in Discord with the task name and time.' }
  };

  var WHO_LABEL = {
    you: 'You can fix this',
    wait: 'Wait, then retry',
    primus: 'Only Primus can fix this',
    skip: 'Skip this task'
  };

  function triage(raw) {
    if (!raw) return null;
    var code = String(raw).trim().toUpperCase().replace(/\s+/g, '');
    // Extract a code-looking token from pasted text, e.g. "Error code: 00002."
    var m = code.match(/-?\d{5}(?::\d{3})?/);
    if (m) code = m[0];
    var hit = ERRORS[code];
    if (!hit && code.indexOf(':') > -1) hit = ERRORS[code.split(':')[0]];
    if (!hit) {
      // Family fallbacks by prefix
      if (/^1\d{4}$/.test(code)) hit = { title:'Network interruption', who:'wait', retry:'later', wait:'a few minutes',
        what:'Your connection to the attestation or data-source server dropped.',
        next:'Retry on a stable connection.' };
      else if (/^[245]\d{4}/.test(code)) hit = { title:'Internal Primus error', who:'primus', retry:'later', wait:'a few hours',
        what:'An internal algorithm/runtime error on the Primus side.',
        next:'Wait and retry once. If it repeats, report code + task name in Discord.' };
      else if (/^3000[2-6]$/.test(code)) hit = { title:'Response could not be parsed', who:'primus', retry:'later', wait:'a few hours',
        what:'The site\u2019s response did not match what Primus expected — the site may have changed.',
        next:'Retry once later; if it persists it needs a template fix from Primus.' };
    }
    if (!hit) return { code: code, known: false,
      title:'Unknown code', who:'wait', retry:'later', wait:'30+ minutes',
      what:'This code is not in the public SDK error map we checked.',
      next:'Retry once later. If it repeats, report the exact code + task name in the Primus Discord.' };
    return Object.assign({ code: code, known: true, whoLabel: WHO_LABEL[hit.who] }, hit);
  }

  var api = { GROUPS: GROUPS, TASKS: TASKS, COST_PER_TASK_USD: COST_PER_TASK_USD,
    accounts: accounts, rankTasks: rankTasks, planTotals: planTotals,
    ERRORS: ERRORS, WHO_LABEL: WHO_LABEL, triage: triage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FinalStretch = api;
})(typeof window !== 'undefined' ? window : globalThis);
