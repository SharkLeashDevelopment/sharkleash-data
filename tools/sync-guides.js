// sync-guides.js (Dec 22 2026): adds guides David approved from the "Get listed free" form to charters.json.
// Reads the Reports Apps Script (?guides=approved). Only NEW ids are added; a guide already in charters.json is never
// changed here (hand edits win). Beaches are checked against shark-data.json ids; unknown ones are dropped.
// Writes charters.json in the same format (indent 1) and prints what it added. Exit 0 either way.
'use strict';
const fs = require('fs');
const URL = process.env.GUIDES_URL || 'https://script.google.com/macros/s/AKfycbzO-9-krA8DIvmFRk1N-uIw6rYV1O75beHxxIi9IRthrOnoGBBSci6MONJU9apbPecACA/exec?guides=approved';
(async () => {
  let j;
  try { const r = await fetch(URL, { redirect: 'follow' }); j = await r.json(); } catch (e) { console.log('fetch failed: ' + e.message); return; }
  if (!j || !j.ok || !Array.isArray(j.guides)) { console.log('bad reply'); return; }
  const file = 'charters.json', C = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ids = new Set(C.charters.map(c => c.id));
  const SD = JSON.parse(fs.readFileSync('shark-data.json', 'utf8')), beachPos = {};
  SD.beaches.forEach(b => { beachPos[b.id || (b.name + '-' + b.state).toLowerCase().replace(/[^a-z0-9]+/g, '-')] = [b.lat, b.lon]; });
  const miles = (a, b) => { const R = 3958.8, r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]);
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const beachIds = new Set(JSON.parse(fs.readFileSync('shark-data.json', 'utf8')).beaches.map(b => b.id || (b.name + '-' + b.state).toLowerCase().replace(/[^a-z0-9]+/g, '-')));
  const https = u => /^https:\/\/[^\s<>"']+$/.test(u || '') ? u : '';
  let added = 0;
  for (const g of j.guides) {
    const id = String(g.id || '').replace(/[^a-z0-9-]/g, '').slice(0, 40);
    if (!id || ids.has(id)) continue;
    const beaches = (g.beaches || []).filter(b => beachIds.has(b));
    const pts = beaches.map(b => beachPos[b]).filter(Boolean);
    let span = 0; for (const p of pts) for (const r of pts) span = Math.max(span, miles(p, r));
    if (span > 200 || beaches.length > 25) { console.log('skipped ' + g.id + ' (beaches span ' + Math.round(span) + ' mi / ' + beaches.length + ' beaches; rule is 200 mi, 25 beaches)'); continue; }
    const phone = String(g.phone || '').replace(/[^0-9]/g, '');
    const c = { id, name: String(g.name || '').slice(0, 80) };
    if (https(g.url)) c.url = https(g.url);
    if (/^https:\/\/(www\.)?(instagram\.com|ig\.me|facebook\.com|m\.me)\//.test(g.dm || '')) c.dm = g.dm;
    if (g.blurb) c.blurb = String(g.blurb).slice(0, 160);
    if (https(g.photo)) c.photo = https(g.photo);
    if (phone.length === 10) c.phone = phone;
    c.beaches = beaches; c.live = true; c.source = 'signup'; c.added = new Date().toISOString().slice(0, 10);
    if (!c.name || !beaches.length || !(c.phone || c.dm || c.url)) { console.log('skipped ' + id + ' (missing name, beaches or contact)'); continue; }
    C.charters.push(c); ids.add(id); added++;
    console.log('added ' + id + ' on ' + beaches.join(', '));
  }
  if (added) fs.writeFileSync(file, JSON.stringify(C, null, 1) + '\n');
  console.log(added + ' new guide(s)');
})();
