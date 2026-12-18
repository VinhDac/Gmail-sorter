/**
 * Inbox blocks — the web app.
 *
 * Deploy it once (Deploy → New deployment → Web app, "Execute as: Me",
 * "Who has access: Only myself"). Its URL serves:
 *   - the phone page            …/exec
 *   - data for the extension    …/exec?format=json   (&fresh=1 skips the 30-second cache)
 *   - actions (POST, JSON)      { "action": "move", "email": "a@b.com", "to": "people" }
 *                               { "action": "unsubscribe", "email": "news@shop.com" }
 *                               { "action": "settings", "autoClean": true }
 *                               { "action": "cleanPreview" }
 *                               { "action": "unstar", "dryRun": true }
 *
 * After changing this file, publish a new version: Deploy → Manage deployments →
 * ✏️ → Version: New version → Deploy. The URL stays the same.
 */

// The blocks on the Gmail page. Noise has no block: it is shown as a short summary.
var BLOCKS = [
  { key: 'people',  title: 'People' },
  { key: 'codes',   title: 'Codes' },
  { key: 'account', title: 'Accounts' },
  { key: 'updates', title: 'Updates' }
];

var BLOCK_LIST = 25;         // newest inbox messages looked at per block
var BLOCK_ITEMS = 15;        // conversations sent per block
var NEW_MAIL_SCAN = 30;      // newest inbox messages checked for mail not sorted yet
var NOISE_SENDERS = 8;       // senders listed in the noise summary
var BLOCK_CACHE_SEC = 30;
var CODE_BODY_READS = 3;     // newest codes whose mail body is read when the preview has no code
var CODE_BODY_MAX_AGE = DAY_MS;

// ===========================================================================
// HTTP entry points
// ===========================================================================

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.format === 'json') {
    return json_(safely_(function () { return blocksData_(p.fresh === '1'); }));
  }
  var t = HtmlService.createTemplateFromFile('Phone');
  t.payload = JSON.stringify(safely_(function () { return blocksData_(false); })).replace(/</g, '\\u003c');
  return t.evaluate()
    .setTitle('Inbox blocks')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes');
}

function doPost(e) {
  return json_(safely_(function () {
    // Only JSON bodies: a web page cannot send these to your web app on its own.
    if (!e || !e.postData || !/^application\/json/i.test(e.postData.type || '')) throw new Error('Send JSON.');
    return action_(JSON.parse(e.postData.contents || '{}'));
  }));
}

/** Called by the phone page (google.script.run). */
function blocksForPage(fresh) {
  return safely_(function () { return blocksData_(!!fresh); });
}

function action_(body) {
  ready_();
  var c = ctx_(60 * 1000, true);
  var out;
  switch (body.action) {
    case 'settings': return saveSettings_(c, body);
    case 'cleanPreview': out = { clean: autoClean_(c, true), resorting: !!props_().getProperty('RESORT_STATE') }; break;
    case 'move': out = moveSender_(c, body.email, body.to); break;
    case 'unsubscribe': out = unsubscribeSender_(c, body.email); break;
    case 'unstar': out = removeScriptStars_(!!body.dryRun); break;
    default: throw new Error('Unknown action.');
  }
  out.ok = true;
  return out;
}

/** Labels from the first version are updated before anything else uses them. */
function ready_() {
  if (props_().getProperty('SCHEMA') === SCHEMA) return;
  var r = runLocked_(migrate_, 20000);
  if (r && r.busy) throw new Error('Updating your labels to the new groups. Try again in a minute.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safely_(fn) {
  try {
    return fn();
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

// ===========================================================================
// Settings
// ===========================================================================

function settings_() {
  var p = props_();
  var stats = {};
  try { stats = JSON.parse(p.getProperty('LAST_STATS') || '{}'); } catch (e) { stats = {}; }
  var resort = p.getProperty('RESORT_STATE');
  return {
    autoClean: p.getProperty('AUTO_CLEAN') === 'on',
    lastSync: Number(p.getProperty('LAST_SYNC') || 0),
    stillSorting: !!stats.remaining,
    resorting: resort ? (JSON.parse(resort).done || 0) : null, // messages sorted again so far, while it runs
    scriptStars: loadJson_('SCRIPT_STARS', []).length
  };
}

function saveSettings_(c, body) {
  var cleaned = 0;
  if (typeof body.autoClean === 'boolean') {
    props_().setProperty('AUTO_CLEAN', body.autoClean ? 'on' : 'off');
    if (body.autoClean && cleanAllowed_()) cleaned = autoClean_(c, false).count;
    CacheService.getScriptCache().remove('BLOCKS');
  }
  return { ok: true, settings: settings_(), cleaned: cleaned };
}

// ===========================================================================
// Blocks
// ===========================================================================

/**
 * What the Gmail page and the phone page show. Fast because it only asks Gmail
 * for lists of ids (one round, in parallel) and reads mail details from a cache;
 * only mail it has not seen yet is fetched.
 */
function blocksData_(fresh) {
  var cache = CacheService.getScriptCache();
  if (!fresh) {
    var hit = cache.get('BLOCKS');
    if (hit) return JSON.parse(hit);
  }
  ready_();
  var c = ctx_(60 * 1000, true);

  // 1. Ids: each block's inbox mail and its unread part, the newest noise in the inbox,
  //    and the newest inbox mail (to catch mail the timer has not sorted yet).
  var reqs = [];
  BLOCKS.forEach(function (b) {
    reqs.push({ labelIds: [c.labels[b.key], 'INBOX'], max: BLOCK_LIST });
    reqs.push({ labelIds: [c.labels[b.key], 'INBOX', 'UNREAD'], max: BLOCK_LIST });
  });
  reqs.push({ labelIds: [c.labels.noise, 'INBOX'], max: NEW_MAIL_SCAN });
  reqs.push({ labelIds: ['INBOX'], max: NEW_MAIL_SCAN });
  var lists = listMany_(reqs, Math.max(BLOCK_LIST, NEW_MAIL_SCAN));

  var blockOf = {};
  var unread = {};
  BLOCKS.forEach(function (b, i) {
    lists[2 * i].forEach(function (m) { blockOf[m.id] = b.key; });
    lists[2 * i + 1].forEach(function (m) { unread[m.id] = true; });
  });
  var inboxNoise = lists[2 * BLOCKS.length];
  var isNoise = {};
  inboxNoise.forEach(function (m) { isNoise[m.id] = true; });
  var newIds = lists[2 * BLOCKS.length + 1]
    .filter(function (m) { return !blockOf[m.id] && !isNoise[m.id]; })
    .map(function (m) { return m.id; });

  // 2. Details: cached for sorted mail; fetched for new mail, which is sorted right here.
  var rows = [];
  var sortedIds = Object.keys(blockOf);
  metaCached_(sortedIds).forEach(function (meta, i) {
    if (meta) rows.push({ msg: normalizeMessage(meta), block: blockOf[sortedIds[i]], unread: !!unread[sortedIds[i]] });
  });
  var live = [];
  (newIds.length ? fetchMeta_(newIds) : []).forEach(function (meta) {
    if (!meta || sortedKeyOf_(c, meta.labelIds)) return; // sorted already, just older than the lists
    var msg = normalizeMessage(meta);
    if (!msg.fromEmail || msg.fromEmail === c.me) return;
    var bundle = classifyFor_(c, msg).bundle;
    live.push({ msg: msg, bundle: bundle });
    if (bundle !== 'noise') rows.push({ msg: msg, block: bundle, unread: msg.labelIds.indexOf('UNREAD') >= 0 });
  });
  if (live.length) labelNow_(c, live);

  // 3. One row per conversation, in the block of its newest message.
  rows.sort(function (a, b) { return b.msg.ts - a.msg.ts; });
  var byBlock = {};
  BLOCKS.forEach(function (b) { byBlock[b.key] = []; });
  var shown = {};
  rows.forEach(function (r) {
    var seen = shown[r.msg.threadId];
    if (seen) { if (r.unread) seen.unread = true; return; }
    var msg = r.msg;
    var item = {
      id: msg.id,
      th: msg.threadId,
      from: msg.fromName || msg.fromEmail,
      email: msg.fromEmail,
      subj: msg.subject || '(no subject)',
      snip: msg.snippet || '',
      ts: msg.ts,
      unread: r.unread,
      code: r.block === 'codes' ? otpCode_(msg.subject, msg.snippet) : ''
    };
    shown[msg.threadId] = item;
    if (byBlock[r.block]) byBlock[r.block].push(item);
  });

  var blocks = BLOCKS.map(function (b, i) {
    var items = byBlock[b.key];
    return {
      key: b.key,
      title: b.title,
      count: items.length,
      more: lists[2 * i].length >= BLOCK_LIST,
      unread: items.filter(function (it) { return it.unread; }).length,
      search: 'in:inbox label:' + labelSearch_(b.key),
      items: items.slice(0, BLOCK_ITEMS)
    };
  });
  fillCodesFromBody_(blocks.filter(function (b) { return b.key === 'codes'; })[0]);

  var noise = noiseSummary_(NOISE_SENDERS);
  noise.inInbox = inboxNoise.length + live.filter(function (x) { return x.bundle === 'noise'; }).length;
  noise.search = 'label:' + labelSearch_('noise');

  var out = { ok: true, me: c.me, at: Date.now(), settings: settings_(), blocks: blocks, noise: noise };
  try { cache.put('BLOCKS', JSON.stringify(out), BLOCK_CACHE_SEC); } catch (e) { /* too big to cache */ }
  return out;
}

/**
 * Labels mail the timer has not sorted yet. If the timer is running right now,
 * it is left to the timer (a few minutes later).
 */
function labelNow_(c, live) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(0)) return;
  try {
    var add = {};
    live.forEach(function (x) { (add[x.bundle] = add[x.bundle] || []).push(x.msg.id); });
    applyLabels_(c, add);
    var noise = live.filter(function (x) { return x.bundle === 'noise'; }).map(function (x) { return x.msg; });
    countNoise_(noise);
    if (noise.length && cleanAllowed_()) modify_(noise.map(function (m) { return m.id; }), [], ['INBOX']);
  } finally {
    lock.releaseLock();
  }
}

// ===========================================================================
// One-time codes
// ===========================================================================

/** "Your code is 482913" → "482913". Looks in the subject, then the preview text. */
function otpCode_(subject, snippet) {
  return codeNearKeyword_(subject) || codeNearKeyword_(snippet) || plainCode_(subject) || '';
}

/** When the preview has no code, read the body of the newest few code mails (once each). */
function fillCodesFromBody_(block) {
  if (!block) return;
  var need = block.items.filter(function (it) {
    return !it.code && Date.now() - it.ts < CODE_BODY_MAX_AGE;
  }).slice(0, CODE_BODY_READS);
  if (!need.length) return;
  var known = cacheGetAll_(need.map(function (it) { return 'CODE:' + it.id; }));
  var read = need.filter(function (it) {
    var v = known['CODE:' + it.id];
    if (v != null) it.code = v === '-' ? '' : v;
    return v == null;
  });
  if (!read.length) return;
  var res = getAll_(read.map(function (it) {
    return 'messages/' + it.id + '?format=full&fields=' + encodeURIComponent('payload');
  }));
  var put = {};
  read.forEach(function (it, i) {
    var text = res[i] ? bodyText_(res[i].payload) : '';
    it.code = codeNearKeyword_(text) || '';
    put['CODE:' + it.id] = it.code || '-';
  });
  try { CacheService.getScriptCache().putAll(put, 6 * 3600); } catch (e) { /* read again next time */ }
}

var CODE_KEYWORD_RE = /\b(code|codes|otp|passcode|pin|verification|verify|one[- ]time|mã)\b/gi;
var CODE_TOKEN_RE = /(?:^|[^\w-])((?:[A-Z]{1,3}-)?(?=[A-Z0-9]*\d)[A-Z0-9]{4,10})(?![\w-])/g;

/** First code-looking token within 80 characters after a word like "code" or "OTP". */
function codeNearKeyword_(text) {
  text = String(text || '');
  CODE_KEYWORD_RE.lastIndex = 0;
  var m;
  while ((m = CODE_KEYWORD_RE.exec(text))) {
    var after = text.slice(m.index + m[0].length, m.index + m[0].length + 80);
    var found = firstToken_(after);
    if (found) return found;
  }
  return '';
}

/** A subject that is only a code, or starts with one ("482913 is your code"). */
function plainCode_(subject) {
  var m = /^\s*(\d{4,8})\b/.exec(String(subject || ''));
  return m && !isYear_(m[1]) ? m[1] : '';
}

function firstToken_(text) {
  CODE_TOKEN_RE.lastIndex = 0;
  var m;
  while ((m = CODE_TOKEN_RE.exec(text))) {
    var tok = m[1];
    var digits = tok.replace(/\D/g, '').length;
    if (isYear_(tok) || digits < 3 && tok.length < 6) continue;
    if (/^\d+$/.test(tok) && /^[:.\/]\d/.test(text.slice(m.index + m[0].length))) continue; // a time or date
    return tok;
  }
  return '';
}

function isYear_(s) { return /^(19|20)\d\d$/.test(s); }

/** Plain text of a message: the text/plain part, or the HTML part without tags. */
function bodyText_(payload) {
  var parts = [];
  (function walk(p) {
    if (!p) return;
    if (p.body && p.body.data && /^text\/(plain|html)/i.test(p.mimeType || '')) parts.push(p);
    (p.parts || []).forEach(walk);
  })(payload);
  var part = parts.filter(function (p) { return /^text\/plain/i.test(p.mimeType); })[0] || parts[0];
  if (!part) return '';
  var text = Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString('UTF-8');
  if (/html/i.test(part.mimeType)) {
    text = text.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&');
  }
  return text.replace(/\s+/g, ' ').slice(0, 6000);
}
