const assert = require('assert');
const L = require('../logic.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// data sanity
ok(L.TASKS.length === 30, '30 tasks');
ok(L.accounts().includes('X') && L.accounts().includes('Binance'), 'accounts list');

// ranking: only selected accounts, sorted by score desc
const r = L.rankTasks(['X', 'GitHub', 'Google', 'Spotify', 'Discord', 'CapCut']);
ok(r.length === 9, 'Lena example = 8 tasks incl capcut+discord, got ' + r.length);
for (let i = 1; i < r.length; i++) ok(r[i-1].score >= r[i].score, 'sorted');
ok(r[0].rate >= 0.8, 'top task high finish rate');
ok(!r.some(t => t.account === 'Binance'), 'unselected excluded');
ok(L.rankTasks([]).length === 0, 'empty selection');

// totals
const t = L.planTotals(r);
ok(t.tasks === 9 && Math.abs(t.costUsd - 0.45) < 1e-9, 'cost 8*5c');
ok(t.expectedDone > 5 && t.expectedDone < 9, 'expected done sane: ' + t.expectedDone);
ok(Math.abs(t.expectedDone + t.expectedFail - 9) < 0.11, 'done+fail=tasks');

// triage: exact, composite, pasted text, family, unknown
ok(L.triage('00002').who === 'wait', 'timeout -> wait');
ok(L.triage('00006').who === 'you', 'extension -> you');
ok(L.triage('00104').who === 'skip', 'rule -> skip');
ok(L.triage('30001:403').title.includes('blocked'), 'composite 403');
ok(L.triage('30001:429').wait.includes('hour'), '429 wait');
ok(L.triage('Error code: 00002. Redirecting').code === '00002', 'extract from paste');
ok(L.triage(' 30001:401 ').who === 'you', 'trim + session');
ok(L.triage('10002').who === 'wait', 'network family');
ok(L.triage('50003').who === 'primus', 'internal family');
ok(L.triage('30006').who === 'primus', 'parse family');
ok(L.triage('77777').known === false, 'unknown code');
ok(L.triage('') === null, 'empty');

console.log(n + ' tests passed');
