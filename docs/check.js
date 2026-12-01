// Run from the repo root: NODE_PATH=<folder with jsdom>/node_modules node docs/check.js [html]
const fs = require('fs'), { JSDOM } = require('jsdom');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost/' }).window;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const find = s => w.eval(`(findTeam(${JSON.stringify(s)})||{}).name`);
for (const [s, t] of Object.entries({ USA: 'United States', us: 'United States', 'U.S.': 'United States', Turkey: 'Türkiye', turkiye: 'Türkiye', 'Czech Republic': 'Czechia',
  'Bosnia and Herzegovina': 'Bosnia & Herz.', bosnia: 'Bosnia & Herz.', Holland: 'Netherlands', "Côte d'Ivoire": 'Ivory Coast', 'Cabo Verde': 'Cape Verde', curacao: 'Curaçao', congo: 'DR Congo',
  arabia: 'Saudi Arabia', arg: 'Argentina', aus: 'Australia', Korea: 'South Korea', zealand: 'New Zealand' })) ok(find(s) === t, `search "${s}": ${find(s)}`);
for (const s of ['xyz', 'land', 'tria']) ok(!find(s), `search "${s}" finds nothing: ${find(s)}`);
w.eval('TEAMS').forEach(t => ok(find(t.name) === t.name, 'full name ' + t.name));
// model: every favourite adds up, for every pair of teams
w.eval('globalThis.T=TEAMS;globalThis.G=groupProbs;globalThis.K=koWinProb');
for (const a of w.T) for (const b of w.T) { const p = w.G(a, b); ok(Math.abs(p.pa + p.pd + p.pb - 1) < 1e-12 && Math.min(p.pa, p.pd, p.pb) >= 0 && Math.abs(w.K(a, b) + w.K(b, a) - 1) < 1e-12, a.name + ' v ' + b.name); }
// knockout: each slot used once, every later match is fed by two earlier ones
const fed = w.eval('LATER').flatMap(m => m.s); ok(new Set(fed).size === 30 && fed.length === 30, 'each match feeds one later match');
(async () => {
  w.document.getElementById('simCount').value = 2000; w.Element.prototype.scrollIntoView = () => {}; w.eval('run()');
  for (let i = 0; i < 400 && w.document.querySelectorAll('#bracket .bround').length < 6; i++) await new Promise(r => setTimeout(r, 100));
  const cols = [...w.document.querySelectorAll('#bracket .bround')].slice(0, 5).map(c => [...c.querySelectorAll('.bmatch')].map(m => [...m.querySelectorAll('.bteam span:first-of-type')].map(s => s.textContent)));
  ok(cols.map(c => c.length).join() === '16,8,4,2,1', 'columns ' + cols.map(c => c.length));
  for (let c = 1; c < cols.length; c++) cols[c].forEach((m, i) => m.forEach((t, k) => ok(cols[c - 1][2 * i + k].includes(t), `column ${c + 1} match ${i + 1}: ${t} comes from the match beside it`)));
  console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
