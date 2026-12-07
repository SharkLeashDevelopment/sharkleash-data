// SharkLeash report pipeline v17: one endpoint, one Sheet tab per report type.
// v4 added ga_cid / ga_sid columns. v5 added the "rating" type and capped cooldowns at 6 h (Apps Script cache limit).
// v6 added the "bait" type ("Bait showing tonight?" yes / no), read back for 24 hours by the scoring job.
// v7 reads trip reports (session) back for 36 hours and adds ?type=beach&b=Name, ST so the page can show
//    anglers what others reported at that beach (bait + trips) and tell them when their report counted.
// v8 caps how many DIFFERENT beaches one phone can report in a time window (MULTI below). Reports past the cap
//    still get "thanks" but go to the "held" tab for review instead of the live data. Trusted tester codes are exempt.
// v9 privacy: trip reports (session) are read back publicly as a COUNT per beach only. Outcomes (landed / lost /
//    no bites) and species stay in the Sheet and are never sent to the page, so nobody can find another angler's hot spot.
// v10 adds a "night" column (YYYY-MM-DD) to every tab: the fishing night a report belongs to, in Eastern time.
//    A report sent before noon counts toward the PREVIOUS evening, so a 1 AM trip report lines up with the score
//    and history row of the night it was fished. Run fillNights() once to fill the column for existing rows.
// v11 adds beach_id (the beach's permanent id from shark-data.json, so a renamed beach keeps its reports) and,
//    for trip reports from a spot that isn't a listed beach, near_id + near_mi: the nearest listed beach and how
//    far it is in whole miles (worked out on the phone; the angler's location is never sent). Run fillIds() once.
// v12 adds the "rule" type: "Rule wrong or changed? Tell us" on the conditions panel. Reason in value, the angler's
//    note and the state in extra. Never read back by the page; David reviews the "rule" tab and fixes shark-data.json.
// v13 trip reports can say which night they're about (night_of). The page asks "How'd it go at <beach> last night?"
//    the next time a phone opens it, so a report sent the next afternoon still lands on the night it was fished.
//    Only the current night or the one before it is accepted; anything else falls back to the usual noon rule.
// v14 adds the "stamp" type: every catch stamp gets a code (SL-XXXX) printed on it and logged here with the beach,
//    time, Drop Score and conditions shown on the stamp. GET ?type=stamp&code=SL-XXXX looks a code up, so a contest
//    entry can be checked against what the app actually stamped. Nothing about the angler beyond the scrambled
//    device code is stored, and the lookup only answers for the exact code asked.
// v15 adds a "where" column to every tab: on_site (phone within about 1 mile of the beach it reported), nearby
//    (within 10 miles), far, or unknown (location off or not shared). The phone works this out itself and sends only
//    the tag, never its location. Clarity and bait read-backs now include "w": the same tallies weighted by WHERE_WEIGHT,
//    so a report from the sand counts more than one picked off the list from home. Old rows count as unknown.
// v16 mirrors every saved row into Firestore (Firebase) too, so the two can run side by side before any switch-over.
//    The Sheet stays the source of truth: the page and the scoring job still read only the Sheet, and a Firestore
//    failure never stops a report from saving. Each row becomes one document in a collection named after its tab,
//    with the document id <tab>_<row number>, so re-running the copy never makes duplicates.
//    Setup: Script property FIRESTORE_PROJECT = the Firebase project id (mirroring is off until it's set), the three
//    oauthScopes in appsscript.json, then run fsTest(), fsBackfill() once, and fsCheck() any time to compare counts.
// v17 (Dec 7 2026) adds the "grass" type: "Grass or weed in the water?" none / some / heavy, on the clarity tile.
//    Same columns, limits and "where" weighting as clarity; read back for 8 hours with GET ?type=grass. Display only:
//    the scoring job doesn't read it. The "grass" tab is created by the first report (or run testSetup()), and the
//    Firestore mirror picks it up on its own.
const DATA_URL = 'https://sharkleashdevelopment.github.io/sharkleash-data/shark-data.json';
const RECENT_HOURS = 8;
const TYPES = {
  // water clarity buttons on the conditions panel; read back live (recent) to override the outlook
  clarity: { values: ['clean', 'stained', 'dirty'], cooldownHours: 3, appCooldownHours: 1, recent: true },
  // v17: grass / weed buttons under the clarity buttons; read back live (recent, 8 h) and shown on the clarity tile
  grass: { values: ['none', 'some', 'heavy'], cooldownHours: 3, appCooldownHours: 1, recent: true },
  // "Bait showing tonight?" buttons; the Drop Score job reads the last 24 hours to override the bait calendar
  bait: { values: ['yes', 'no'], cooldownHours: 3, appCooldownHours: 1, recent: true, recentHours: 24 },
  // app rating card: love / ok / no, comment in the extra column. The page itself asks each person only once.
  rating: { values: ['love', 'ok', 'no'], cooldownHours: 6, appCooldownHours: 6, anyBeach: true },
  // v12: rule reports. One per beach per phone every 6 hours; works from unlisted spots too.
  rule: { values: ['outdated', 'new_rule', 'drone', 'other'], cooldownHours: 6, appCooldownHours: 6, anyBeach: true },
  // end-of-trip report ("How'd it go?"): one row per trip, saved with that night's score and conditions.
  // A spot that isn't one of the listed beaches is saved as "unlisted". v7: read back 36 h for the page.
  session: { values: ['landed', 'lost', 'no', 'rig_broke'], cooldownHours: 1, appCooldownHours: 0.5, anyBeach: true, recent: true, recentHours: 36,
    cols: ['species', 'held', 'drop_score', 'clarity', 'water_f', 'waves_ft', 'wind', 'wind_dir', 'used_oz', 'suggested_oz',
           'drop_yd', 'deep10_yd', 'drift_ok', 'current', 'sl_rig', 'drone', 'state'] },
  // v14: catch stamps. The value is the stamp code (kept in capitals). Several stamps from one beach are fine, so the
  // repeat limit is per code, only long enough to stop a double send.
  stamp: { code: /^SL-[A-Z0-9]{4}$/, cooldownHours: 0.02, appCooldownHours: 0.02, anyBeach: true, head3: 'code',
    cols: ['drop_score', 'water_f', 'air_f', 'sky', 'wind', 'wind_dir', 'waves_ft', 'clarity', 'tide', 'moon', 'stamped_at', 'test'] }
};
// v8: most different beaches one phone can report per type within the window. A real angler might check
// two or three spots in a night; nobody fishes ten. Max window is 6 h (Apps Script cache limit).
const MULTI = {
  clarity: { maxBeaches: 3, hours: 3 },
  grass:   { maxBeaches: 3, hours: 3 },
  bait:    { maxBeaches: 3, hours: 3 },
  session: { maxBeaches: 3, hours: 6 }
};
const HEADERS = ['timestamp','type','beach','value','predicted','predicted_vis_ft','score','trusted','device','extra'];
const HELD_HEADERS = ['timestamp','type','beach','value','device','app','beaches_in_window','report'];
// Anonymous Google Analytics ids, so a report can be matched to that phone's visits in BigQuery
// (ga_cid = user_pseudo_id, ga_sid = ga_session_id). Added at the end of every tab.
const GA_COLS = ['ga_cid', 'ga_sid'];
// v10: the fishing night, right after the GA ids. A night runs from noon to noon Eastern.
const NIGHT_COL = 'night';
const NIGHT_TZ = 'America/New_York';
const NIGHT_CUTOFF_HOUR = 12;
// v11: right after night. Every tab gets all three; near_id / near_mi are only filled for unlisted trip reports.
const LINK_COLS = ['beach_id', 'near_id', 'near_mi'];
// v15: right after the link columns, on every tab. Two unknown reports (1.5) still make a match, like before;
// a far report barely counts, so two people at home can't flip a beach.
const WHERE_COL = 'where';
const WHERE_WEIGHT = { on_site: 1, nearby: 0.85, unknown: 0.75, far: 0.25 };

function doPost(e) {
  try {
    const body = JSON.parse((e.postData && e.postData.contents) || '{}');
    const type = String(body.type || '').toLowerCase();
    const cfg = TYPES[type];
    if (!cfg) return json_({ ok: false, error: 'bad type' });
    // v14: stamp codes keep their capitals and must look like SL-XXXX; every other type is a fixed list, lower case
    const value = cfg.code ? String(body.value || '').toUpperCase().slice(0, 12) : String(body.value || '').toLowerCase().slice(0, 40);
    if (cfg.code && !cfg.code.test(value)) return json_({ ok: false, error: 'bad value' });
    if (cfg.values && cfg.values.indexOf(value) < 0) return json_({ ok: false, error: 'bad value' });
    let beach = String(body.beach || '').slice(0, 80);
    if (validBeaches_().indexOf(beach) < 0) {
      if (!cfg.anyBeach) return json_({ ok: false, error: 'unknown beach' });
      beach = 'unlisted';
    }
    const device = hash_(String(body.device || '').slice(0, 64));
    if (!device) return json_({ ok: false, error: 'no device' });

    const cache = CacheService.getScriptCache();
    // v14: stamps are limited per code, everything else per beach
    const rlKey = 'rl_' + type + '_' + device + '_' + hash_(cfg.code ? value : beach);
    if (cache.get(rlKey)) return json_({ ok: false, error: 'already reported' });

    const app = body.app === true; // opened from the home screen icon: shorter repeat limit
    const trusted = isTrusted_(body.tester);
    const now = new Date();
    const night = type === 'session' ? nightOf_(now, body.night_of) : night_(now);
    const ids = beachIds_();
    const bid = beach === 'unlisted' ? '' : (ids[beach] || '');
    const nearName = String(body.near || '').slice(0, 80), nearMi = Number(body.near_mi);
    const nid = beach === 'unlisted' && ids[nearName] ? ids[nearName] : '';
    const nmi = nid && isFinite(nearMi) && nearMi >= 0 && nearMi <= 500 ? Math.round(nearMi) : '';
    const where = ['on_site', 'nearby', 'far'].indexOf(String(body.where || '')) >= 0 ? String(body.where) : 'unknown';
    const link = [night, bid, nid, nmi, where];
    let held = false, mirror = null;
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      // v8: too many different beaches from one phone in the window -> keep it out of the live data
      const seen = trusted ? null : multiCheck_(cache, type, device, beach);
      held = !!(seen && seen.over);
      const f = body.f || {};
      const ga = [/^\d+\.\d+$/.test(String(body.ga_cid || '')) ? "'" + body.ga_cid : '',
                  /^\d+$/.test(String(body.ga_sid || '')) ? "'" + body.ga_sid : ''];
      if (held) {
        const hs = heldSheet_();
        const hn = HELD_HEADERS.length + GA_COLS.length + 1;
        [NIGHT_COL].concat(LINK_COLS, [WHERE_COL]).forEach(function (h, i) { if (hs.getRange(1, hn + i).getValue() === '') hs.getRange(1, hn + i).setValue(h); });
        // leading ' keeps Sheets from turning the ids into rounded numbers
        hs.appendRow([now, type, beach, value, device, app, seen.count,
          str_(JSON.stringify({ predicted: body.predicted, f: f, extra: body.extra }), 1000)].concat(ga, link));
        mirror = { sh: hs, row: hs.getLastRow() };
      } else {
        const sh = sheet_(type);
        const base = cfg.cols ? cfg.cols.length + 5 : HEADERS.length; // last column before the GA ids
        if (cfg.cols && sh.getRange(1, base).getValue() === '') sh.getRange(1, base).setValue('app');
        GA_COLS.forEach(function (h, i) { if (sh.getRange(1, base + 1 + i).getValue() === '') sh.getRange(1, base + 1 + i).setValue(h); });
        const nc = base + GA_COLS.length + 1;
        [NIGHT_COL].concat(LINK_COLS, [WHERE_COL]).forEach(function (h, i) { if (sh.getRange(1, nc + i).getValue() === '') sh.getRange(1, nc + i).setValue(h); });
        sh.appendRow((cfg.cols
          ? [now, beach, value].concat(cfg.cols.map(function (c) { return cell_(f[c]); })).concat([device, app])
          : [now, type, beach, value,
             str_(body.predicted, 20), num_(body.predictedVisFt), num_(body.score),
             trusted, device, str_(JSON.stringify(body.extra || {}), 500)]).concat(ga, link));
        mirror = { sh: sh, row: sh.getLastRow() };
      }
    } finally {
      lock.releaseLock();
    }
    // Apps Script's cache holds an entry for 6 hours at most (21600 s), so longer cooldowns are capped there.
    // Held reports get the same per-beach cooldown, so repeat taps don't flood the held tab.
    const secs = Math.round((app && cfg.appCooldownHours ? cfg.appCooldownHours : cfg.cooldownHours) * 3600);
    cache.put(rlKey, '1', Math.max(1, Math.min(21600, secs)));
    if (!held) cache.remove('recent_' + type);
    // v16: copy the saved row to Firestore. Off until FIRESTORE_PROJECT is set; a failure is counted, never shown.
    if (mirror) { try { fsMirror_(mirror.sh, mirror.row); } catch (x) { fsFail_(x); } }
    // the page shows the same "thanks" either way, so nothing tells a spammer the cap exists
    return json_({ ok: true, trusted: trusted });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

// v10: the fishing night a moment belongs to, as YYYY-MM-DD in Eastern time.
// Noon or later = that day's evening; before noon = the previous evening (a 1 AM report belongs to last night).
function night_(d) {
  const t = new Date(d);
  if (isNaN(t.getTime())) return '';
  const hr = Number(Utilities.formatDate(t, NIGHT_TZ, 'H'));
  const shifted = hr < NIGHT_CUTOFF_HOUR ? new Date(t.getTime() - 24 * 3600e3) : t;
  return "'" + Utilities.formatDate(shifted, NIGHT_TZ, 'yyyy-MM-dd'); // leading ' keeps Sheets from reformatting the date
}

// v13: the night a trip report asks for (night_of), if it's tonight or last night; otherwise the usual noon rule.
function nightOf_(now, asked) {
  const cur = night_(now);
  const a = String(asked || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a)) return cur;
  const curDay = cur.replace(/^'/, '');
  const prevDay = Utilities.formatDate(new Date(new Date(curDay + 'T12:00:00Z').getTime() - 24 * 3600e3), 'UTC', 'yyyy-MM-dd');
  return (a === curDay || a === prevDay) ? "'" + a : cur;
}

// v8: remembers which beaches this phone reported (per type) inside the window.
// Returns { over: true } when this would be one more different beach than MULTI allows.
function multiCheck_(cache, type, device, beach) {
  const m = MULTI[type];
  if (!m) return null;
  const key = 'mb_' + type + '_' + device;
  const now = Date.now(), cutoff = now - m.hours * 3600e3;
  let list = [];
  try { list = JSON.parse(cache.get(key) || '[]'); } catch (err) { list = []; }
  list = list.filter(function (x) { return x && x.t >= cutoff; });
  const beaches = [];
  list.forEach(function (x) { if (beaches.indexOf(x.b) < 0) beaches.push(x.b); });
  if (beaches.indexOf(beach) < 0 && beaches.length >= m.maxBeaches) return { over: true, count: beaches.length + 1 };
  list.push({ b: beach, t: now });
  cache.put(key, JSON.stringify(list.slice(-20)), Math.min(21600, Math.round(m.hours * 3600)));
  return { over: false, count: beaches.indexOf(beach) < 0 ? beaches.length + 1 : beaches.length };
}

// GET ?type=clarity|grass|bait|session  -> recent reports for every beach (used by the scoring job and the page)
// GET ?type=beach&b=Name, ST      -> recent bait + trip reports for one beach (used by the page)
// GET ?type=stamp&code=SL-XXXX    -> v14: was this stamp made in the app? beach, time and score if so
function doGet(e) {
  const p = (e && e.parameter) || {};
  const type = String(p.type || 'clarity').toLowerCase();
  if (type === 'stamp') return json_(stampLookup_(p.code));
  if (type === 'beach') {
    const b = String(p.b || '').slice(0, 80);
    const bait = recent_('bait'), sess = recent_('session');
    return json_({ ok: true, beach: b, generated: new Date().toISOString(),
      bait: bait.beaches[b] || null, baitHours: bait.hours,
      session: publicBeach_(sess.beaches[b]), sessionHours: sess.hours });
  }
  if (!TYPES[type] || !TYPES[type].recent) return json_({ ok: false, error: 'bad type' });
  return json_(type === 'session' ? public_(recent_(type)) : recent_(type));
}

// v14: look up one stamp code. Answers only for that exact code; never lists other stamps.
function stampLookup_(raw) {
  const code = String(raw || '').toUpperCase().trim();
  if (!TYPES.stamp.code.test(code)) return { ok: false, error: 'bad code' };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('stamp');
  if (!sh || sh.getLastRow() < 2) return { ok: true, code: code, found: false };
  const cols = TYPES.stamp.cols, width = 3 + cols.length;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues();
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][2]).toUpperCase() !== code) continue;
    const out = { ok: true, code: code, found: true, beach: rows[i][1], logged: new Date(rows[i][0]).toISOString() };
    cols.forEach(function (c, k) { out[c] = rows[i][3 + k]; });
    return out;
  }
  return { ok: true, code: code, found: false };
}

// v9: what the public may see of trip reports: how many came from each beach and when, never what was caught.
function public_(r) {
  const out = { ok: r.ok, type: r.type, generated: r.generated, hours: r.hours, beaches: {} };
  Object.keys(r.beaches || {}).forEach(function (b) { out.beaches[b] = publicBeach_(r.beaches[b]); });
  return out;
}
function publicBeach_(x) {
  if (!x) return null;
  let n = 0; Object.keys(x.counts || {}).forEach(function (k) { n += x.counts[k]; });
  return { counts: { reports: n }, latest: x.latest };
}

// Recent reports for one type, grouped by beach. Cached 2 minutes; a new report clears the cache.
function recent_(type) {
  const cfg = TYPES[type];
  const hours = cfg.recentHours || RECENT_HOURS;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('recent_' + type);
  if (hit) return JSON.parse(hit);

  const out = { ok: true, type: type, generated: new Date().toISOString(), hours: hours, beaches: {} };
  const sh = sheet_(type);
  const last = sh.getLastRow();
  // standard tabs: beach in column 3, value in 4, trusted in 8. Trip tab: beach 2, outcome 3, species 4.
  // v15: standard tabs also read the where column (after the GA ids, night and link columns) to weight each report
  const WI = HEADERS.length + GA_COLS.length + 1 + LINK_COLS.length;
  const BI = cfg.cols ? 1 : 2, VI = cfg.cols ? 2 : 3;
  const width = cfg.cols ? 4 : Math.min(WI + 1, Math.max(HEADERS.length, sh.getLastColumn()));
  if (last > 1) {
    const n = Math.min(last - 1, 2000);
    const rows = sh.getRange(last - n + 1, 1, n, width).getValues();
    const cutoff = Date.now() - hours * 3600e3;
    rows.forEach(function (r) {
      const t = new Date(r[0]).getTime();
      if (!(t >= cutoff)) return;
      const b = out.beaches[r[BI]] || (out.beaches[r[BI]] = cfg.cols ? { counts: {}, latest: 0, trusted: null, trustedTs: 0 }
        : { counts: {}, w: {}, latest: 0, trusted: null, trustedTs: 0 });
      b.counts[r[VI]] = (b.counts[r[VI]] || 0) + 1;
      if (!cfg.cols) {
        const wt = WHERE_WEIGHT.hasOwnProperty(r[WI]) ? WHERE_WEIGHT[r[WI]] : WHERE_WEIGHT.unknown;
        b.w[r[VI]] = Math.round(((b.w[r[VI]] || 0) + wt) * 100) / 100;
      }
      if (t > b.latest) b.latest = t;
      if (!cfg.cols && r[7] === true && t > b.trustedTs) { b.trusted = r[VI]; b.trustedTs = t; }
      if (cfg.cols && r[VI] === 'landed' && r[3] && t >= (b.landedTs || 0)) { b.species = String(r[3]).slice(0, 40); b.landedTs = t; }
    });
  }
  cache.put('recent_' + type, JSON.stringify(out), 120); // 2-minute cache keeps quota use tiny
  return out;
}

function sheet_(type) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(type);
  const cfg = TYPES[type];
  if (!sh) { sh = ss.insertSheet(type); sh.appendRow((cfg && cfg.cols ? ['timestamp', 'beach', cfg.head3 || 'outcome'].concat(cfg.cols, ['device', 'app']) : HEADERS).concat(GA_COLS, [NIGHT_COL], LINK_COLS, [WHERE_COL])); sh.setFrozenRows(1); }
  return sh;
}

// v8: reports past the multi-beach cap. Never read by the page or the scoring job.
// To accept one, copy its details into the matching tab by hand.
function heldSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('held');
  if (!sh) { sh = ss.insertSheet('held'); sh.appendRow(HELD_HEADERS.concat(GA_COLS, [NIGHT_COL], LINK_COLS, [WHERE_COL])); sh.setFrozenRows(1); }
  return sh;
}

// Beaches are keyed "Name, ST" (there are two Long Beaches), matching the website panel.
function validBeaches_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('beaches');
  if (hit) return JSON.parse(hit);
  const data = JSON.parse(UrlFetchApp.fetch(DATA_URL).getContentText());
  const names = (data.beaches || []).map(function (b) { return b.name + ', ' + b.state; });
  cache.put('beaches', JSON.stringify(names), 21600);
  return names;
}

// v11: "Name, ST" -> permanent id. Beaches without an id in shark-data.json fall back to the name-state slug.
function beachIds_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('beachIds');
  if (hit) return JSON.parse(hit);
  const data = JSON.parse(UrlFetchApp.fetch(DATA_URL).getContentText());
  const map = {};
  (data.beaches || []).forEach(function (b) { const k = b.name + ', ' + b.state; map[k] = b.id || slug_(k); });
  cache.put('beachIds', JSON.stringify(map), 21600);
  return map;
}
function slug_(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function isTrusted_(code) {
  if (!code) return false;
  const list = (PropertiesService.getScriptProperties().getProperty('TRUSTED_CODES') || '')
    .split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(String);
  return list.indexOf(String(code).trim().toLowerCase()) >= 0;
}

function hash_(s) {
  if (!s) return '';
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s);
  return Utilities.base64EncodeWebSafe(d).slice(0, 12);
}
function str_(v, max) { return v == null ? '' : String(v).slice(0, max); }
function cell_(v) { if (v == null || v === '') return ''; const n = Number(v); return (typeof v === 'number' || (/^-?\d+(\.\d+)?$/.test(String(v)) && isFinite(n))) ? n : String(v).slice(0, 100); }
function num_(v) { const n = Number(v); return isFinite(n) ? n : ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Run this once from the editor after pasting: it creates the tabs and checks the beach list loads.
function testSetup() {
  sheet_('clarity');
  sheet_('grass');
  sheet_('bait');
  sheet_('session');
  sheet_('rating');
  sheet_('rule');
  sheet_('stamp');
  heldSheet_();
  Logger.log('Beaches loaded: ' + validBeaches_().length);
  Logger.log('Grass reports in the last 8 h: ' + JSON.stringify(recent_('grass').beaches).slice(0, 300));
  Logger.log('Trip reports in the last 36 h: ' + JSON.stringify(recent_('session').beaches).slice(0, 300));
}

// v14: run from the editor to check a stamp code by hand. Change the code, run, read the log.
function testStamp() {
  Logger.log(JSON.stringify(stampLookup_('SL-TEST')));
}

// v10: run ONCE from the editor after pasting v10. Adds the "night" header to every tab and fills it in for
// rows saved before v10, from each row's timestamp. Safe to run again: it only fills blank cells.
function fillNights() {
  const tabs = Object.keys(TYPES).map(function (t) {
    const c = TYPES[t];
    return { sh: sheet_(t), col: (c.cols ? c.cols.length + 5 : HEADERS.length) + GA_COLS.length + 1 };
  }).concat([{ sh: heldSheet_(), col: HELD_HEADERS.length + GA_COLS.length + 1 }]);
  tabs.forEach(function (x) {
    const sh = x.sh, last = sh.getLastRow();
    if (sh.getRange(1, x.col).getValue() === '') sh.getRange(1, x.col).setValue(NIGHT_COL);
    if (last < 2) { Logger.log(sh.getName() + ': no rows'); return; }
    const ts = sh.getRange(2, 1, last - 1, 1).getValues();
    const cur = sh.getRange(2, x.col, last - 1, 1).getValues();
    let filled = 0;
    const out = cur.map(function (r, i) { if (r[0] !== '' && r[0] != null) return [r[0]]; filled++; return [night_(ts[i][0])]; });
    sh.getRange(2, x.col, last - 1, 1).setValues(out);
    Logger.log(sh.getName() + ': night column ' + x.col + ', filled ' + filled + ' of ' + (last - 1) + ' rows');
  });
}

// v11: run ONCE from the editor after pasting v11. Adds the beach_id / near_id / near_mi headers to every tab and fills
// beach_id for rows saved before v11 (from each row's beach name). Older unlisted trip reports stay without near_id:
// their location was never sent, so there is nothing to work it out from. Safe to run again: it only fills blank cells.
function fillIds() {
  const ids = beachIds_();
  const tabs = Object.keys(TYPES).map(function (t) {
    const c = TYPES[t];
    return { sh: sheet_(t), col: (c.cols ? c.cols.length + 5 : HEADERS.length) + GA_COLS.length + 2, beachCol: c.cols ? 2 : 3 };
  }).concat([{ sh: heldSheet_(), col: HELD_HEADERS.length + GA_COLS.length + 2, beachCol: 3 }]);
  tabs.forEach(function (x) {
    const sh = x.sh, last = sh.getLastRow();
    if (sh.getRange(1, x.col - 1).getValue() === '') sh.getRange(1, x.col - 1).setValue(NIGHT_COL);
    LINK_COLS.forEach(function (h, i) { if (sh.getRange(1, x.col + i).getValue() === '') sh.getRange(1, x.col + i).setValue(h); });
    if (last < 2) { Logger.log(sh.getName() + ': no rows'); return; }
    const beaches = sh.getRange(2, x.beachCol, last - 1, 1).getValues();
    const cur = sh.getRange(2, x.col, last - 1, 1).getValues();
    let filled = 0, unknown = 0;
    const out = cur.map(function (r, i) {
      if (r[0] !== '' && r[0] != null) return [r[0]];
      const b = String(beaches[i][0]);
      if (b === 'unlisted' || b === '') return [''];
      if (!ids[b]) { unknown++; return ['']; }
      filled++; return [ids[b]];
    });
    sh.getRange(2, x.col, last - 1, 1).setValues(out);
    Logger.log(sh.getName() + ': beach_id column ' + x.col + ', filled ' + filled + ' of ' + (last - 1) + ' rows' + (unknown ? ', ' + unknown + ' beach names not on the list' : ''));
  });
}

// v10: checks the noon cutoff without touching the Sheet. Run from the editor; read the log.
// Expect: Nov 20 7 PM -> 2026-11-20, Nov 21 1 AM -> 2026-11-20, Nov 21 11:59 AM -> 2026-11-20, Nov 21 noon -> 2026-11-21.
function testNight() {
  ['2026-11-21T00:00:00Z', '2026-11-21T06:00:00Z', '2026-11-21T16:59:00Z', '2026-11-21T17:00:00Z'].forEach(function (s) {
    Logger.log(s + ' -> ' + night_(new Date(s)));
  });
}

// v13: checks night_of without touching the Sheet. Run from the editor; read the log.
// Expect (now = Nov 21 3 PM Eastern, night 2026-11-21): 2026-11-20 -> 2026-11-20, 2026-11-21 -> 2026-11-21,
// 2026-11-19 -> 2026-11-21 (too old, falls back), junk -> 2026-11-21.
function testNightOf() {
  const now = new Date('2026-11-21T20:00:00Z');
  ['2026-11-20', '2026-11-21', '2026-11-19', 'junk'].forEach(function (a) {
    Logger.log(a + ' -> ' + nightOf_(now, a));
  });
}

// v8: checks the multi-beach cap without touching the Sheet. Run from the editor; read the log.
// Expect: beaches 1-3 allowed, 4th held, a repeat of beach 1 still allowed.
function testMultiBeach() {
  const fake = {}, cache = { get: function (k) { return fake[k] || null; }, put: function (k, v) { fake[k] = v; } };
  ['A, FL', 'B, FL', 'C, FL', 'D, FL', 'A, FL'].forEach(function (b) {
    Logger.log(b + ' -> ' + JSON.stringify(multiCheck_(cache, 'clarity', 'testdevice', b)));
  });
}

// ===================== v16: Firestore mirror =====================
// Firestore keeps every row as a document: the Sheet's column names become the fields. Requests use the script
// owner's own Google login (ScriptApp.getOAuthToken), so the Firebase project must belong to the same Google account
// and Firestore's security rules can stay fully locked: no browser ever writes to it directly.
const FS_FROM = new Date('2026-11-22T05:00:00Z'); // backfill starts Nov 22 (midnight Eastern); older rows were testing
function fsProject_() { return PropertiesService.getScriptProperties().getProperty('FIRESTORE_PROJECT') || ''; }
function fsBase_(p) { return 'https://firestore.googleapis.com/v1/projects/' + p + '/databases/(default)/documents'; }
function fsTabs_() { return Object.keys(TYPES).concat(['held']); }

function fsVal_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? { nullValue: null } : { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return isFinite(v) ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { nullValue: null };
  if (v === '' || v == null) return { nullValue: null };
  return { stringValue: String(v).replace(/^'/, '') };
}
function fsDoc_(tab, head, r, rowNum) {
  const fields = { _tab: { stringValue: tab }, _row: { integerValue: String(rowNum) }, _copied: { timestampValue: new Date().toISOString() } };
  head.forEach(function (h, i) { h = String(h || '').trim(); if (h && h.charAt(0) !== '_') fields[h] = fsVal_(r[i]); });
  return fields;
}
function fsHead_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; }
function fsCall_(method, url, payload) {
  const res = UrlFetchApp.fetch(url, { method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: payload ? JSON.stringify(payload) : undefined });
  const code = res.getResponseCode();
  if (code >= 300) throw new Error('Firestore ' + code + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || '{}');
}
function fsFail_(err) {
  try { const P = PropertiesService.getScriptProperties();
    P.setProperty('FS_FAILS', String((+P.getProperty('FS_FAILS') || 0) + 1));
    P.setProperty('FS_LAST_ERROR', new Date().toISOString() + ' ' + String(err && err.message || err).slice(0, 400)); } catch (x) {}
}

// one row -> one document (create or overwrite, so a retry is harmless)
function fsMirror_(sh, rowNum) {
  const p = fsProject_(); if (!p) return;
  const tab = sh.getName(), head = fsHead_(sh), r = sh.getRange(rowNum, 1, 1, head.length).getValues()[0];
  fsCall_('patch', fsBase_(p) + '/' + encodeURIComponent(tab) + '/' + encodeURIComponent(tab + '_' + rowNum), { fields: fsDoc_(tab, head, r, rowNum) });
}

// Run once from the editor: writes one test document (_setup/test) and logs it. Fix any error before fsBackfill.
function fsTest() {
  const p = fsProject_(); if (!p) throw new Error('Set the Script property FIRESTORE_PROJECT first (Project Settings > Script properties).');
  const out = fsCall_('patch', fsBase_(p) + '/_setup/test', { fields: { ok: { booleanValue: true }, at: { timestampValue: new Date().toISOString() } } });
  Logger.log('Firestore OK: ' + out.name);
}

// Run once: copies every row from Nov 22 on into Firestore, 400 per batch. Safe to run again (same ids, no duplicates).
function fsBackfill() {
  const p = fsProject_(); if (!p) throw new Error('Set FIRESTORE_PROJECT first.');
  const ss = SpreadsheetApp.getActiveSpreadsheet(), root = 'projects/' + p + '/databases/(default)/documents';
  fsTabs_().forEach(function (tab) {
    const sh = ss.getSheetByName(tab); if (!sh || sh.getLastRow() < 2) { Logger.log(tab + ': empty'); return; }
    const head = fsHead_(sh), rows = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
    let writes = [], n = 0;
    const flush = function () { if (!writes.length) return; fsCall_('post', fsBase_(p) + ':commit', { writes: writes }); n += writes.length; writes = []; };
    rows.forEach(function (r, i) {
      const t = new Date(r[0]); if (!(t >= FS_FROM)) return;
      const rowNum = i + 2;
      writes.push({ update: { name: root + '/' + tab + '/' + tab + '_' + rowNum, fields: fsDoc_(tab, head, r, rowNum) } });
      if (writes.length >= 400) flush();
    });
    flush();
    Logger.log(tab + ': copied ' + n + ' rows');
  });
}

// Run any time: compares, tab by tab, rows in the Sheet since Nov 22 with documents in Firestore, plus any mirror failures.
function fsCheck() {
  const p = fsProject_(); if (!p) throw new Error('Set FIRESTORE_PROJECT first.');
  const ss = SpreadsheetApp.getActiveSpreadsheet(), P = PropertiesService.getScriptProperties();
  fsTabs_().forEach(function (tab) {
    const sh = ss.getSheetByName(tab); if (!sh) return;
    let inSheet = 0;
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { if (new Date(r[0]) >= FS_FROM) inSheet++; });
    const q = fsCall_('post', fsBase_(p) + ':runAggregationQuery', { structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: tab }] }, aggregations: [{ alias: 'n', count: {} }] } });
    const inFs = +((((q[0] || {}).result || {}).aggregateFields || {}).n || {}).integerValue || 0;
    Logger.log((inSheet === inFs ? 'OK   ' : 'DIFF ') + tab + ': Sheet ' + inSheet + ', Firestore ' + inFs);
  });
  Logger.log('Mirror failures so far: ' + (P.getProperty('FS_FAILS') || 0) + (P.getProperty('FS_LAST_ERROR') ? ' (last: ' + P.getProperty('FS_LAST_ERROR') + ')' : ''));
}
