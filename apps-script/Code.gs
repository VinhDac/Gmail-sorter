/**
 * Inbox sorter — background sorting (runs every 5 minutes).
 *
 *   1. learns from mail you moved to another Sorted/… label in Gmail
 *   2. labels new mail (and, after an update, re-sorts recent and inbox mail with the new rules)
 *   3. if auto-clean is on, takes mail out of the inbox per group (archive, never delete)
 *
 * The Chrome extension and the phone page read their data from WebApp.gs.
 * Stored in Script properties: your settings, your rules, the people you write to,
 * and a 7-day count of noise per sender.
 */

var CONFIG = {
  SORT_DAYS: 30,             // mail from the last N days is sorted, plus all mail still in the inbox
  RESORT_DAYS: 60,           // after an update, mail from the last N days (and the inbox) is sorted again
  SYNC_MINUTES: 5,           // 1, 5, 10, 15 or 30
  RUN_BUDGET_MS: 270 * 1000, // Apps Script stops a run at 6 minutes
  BATCH: 10,                 // Gmail requests sent in parallel (more makes Gmail say "slow down")
  CHUNK: 100,                // messages classified before their labels are written
  NOISE_DAYS: 7,             // how far back the noise counts per sender go
  SENT_DAYS: 365,            // people you wrote to in this window always land in People
  SENT_MAX: 500              // newest sent messages read to find them
};

var SCHEMA = '2';
var DAY_MS = 24 * 3600 * 1000;
var GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me/';
var BASE_Q = '-in:sent -in:drafts -in:chats -from:me';

// ===========================================================================
// Entry points
// ===========================================================================

/** Run once from the editor (and again after updating the code). */
function setup() {
  var me = profile_().emailAddress;
  var p = props_();
  p.setProperty('ME', me);
  if (!p.getProperty('AUTO_CLEAN')) p.setProperty('AUTO_CLEAN', 'off');

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sync') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sync').timeBased().everyMinutes(CONFIG.SYNC_MINUTES).create();

  var stats = sync(); // also updates labels from the first version, once
  if (stats.busy) {
    Logger.log('The timer is sorting right now. Wait a minute, then run setup again.');
    return;
  }
  if (stats.error) Logger.log(stats.error);
  if (stats.migrated) {
    Logger.log('Updated your labels to People, Codes, Accounts, Updates and Noise. Recent and inbox mail is ' +
      'being sorted again with the new rules: this runs by itself for about half an hour.');
  }
  Logger.log('Setup done for ' + me + '. Sorted ' + String(stats.sorted) + ' messages' +
    (stats.remaining ? ' so far — the rest keeps sorting by itself every ' + CONFIG.SYNC_MINUTES + ' minutes.' : '.'));
  Logger.log('Next: Deploy → Manage deployments → ✏️ → Version: New version → Deploy (or a new Web app deployment the first time).');
}

/** Stops the timer. Labels and mail stay as they are. */
function uninstall() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sync') ScriptApp.deleteTrigger(t);
  });
  Logger.log('Stopped. Your labels and mail are untouched.');
}

/** Timer entry point. */
function sync() {
  var res = runLocked_(function () {
    try {
      var migrated = migrate_();
      refreshRules_();
      var stats = syncCore_(CONFIG.RUN_BUDGET_MS);
      stats.migrated = migrated;
      return stats;
    } catch (e) {
      if (!e.rateLimited) throw e;
      // Gmail or Google asked to wait before anything was sorted: the next run carries on.
      return { sorted: 0, slowedDown: true, remaining: true, error: e.message };
    }
  }, 5000);
  return res.busy ? { sorted: 0, busy: true } : res;
}

// ===========================================================================
// Sync
// ===========================================================================

function syncCore_(budget) {
  var c = ctx_(budget);
  var stats = { sorted: 0, learned: 0, cleaned: 0, remaining: false, slowedDown: false, at: Date.now() };
  var learnedAll = false;

  try {
    stats.learned = learnFromMoves_(c);
    learnedAll = true;
    refreshSentTo_(c);
    sortQuery_(c, 'newer_than:' + CONFIG.SORT_DAYS + 'd');
    if (timeLeft_(c)) sortQuery_(c, 'in:inbox'); // older mail still sitting in the inbox
    // Auto-clean waits until mail is sorted with the current rules.
    if (cleanAllowed_() && timeLeft_(c)) stats.cleaned = autoClean_(c, false).count;
    if (timeLeft_(c)) resortStep_(c);
  } catch (e) {
    if (!e.rateLimited) throw e;
    stats.slowedDown = true; // Gmail asked to slow down: keep what is done, the next run continues
  }
  stats.sorted = c.sorted;
  stats.remaining = !!c.outOfTime || stats.slowedDown || !!props_().getProperty('RESORT_STATE');

  var p = props_();
  // Only move the history mark once your own label moves have been read,
  // otherwise they would be skipped.
  if (learnedAll) p.setProperty('HISTORY_ID', String(profile_().historyId));
  p.setProperty('LAST_SYNC', String(Date.now()));
  p.setProperty('LAST_STATS', JSON.stringify(stats));
  CacheService.getScriptCache().remove('BLOCKS');
  return stats;
}

/** Sorts every message matching `extra` that has no Sorted/… label yet. */
function sortQuery_(c, extra) {
  var q = BASE_Q + ' ' + unsortedQuery_() + ' ' + extra;
  var total = 0;
  var pageToken = null;
  do {
    if (!timeLeft_(c)) break;
    var page = api_('get', 'messages?maxResults=500&q=' + encodeURIComponent(q) +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''));
    var ids = (page.messages || []).map(function (m) { return m.id; })
      .filter(function (id) { return !c.seen[id] && !c.skip[id]; });
    ids.forEach(function (id) { c.seen[id] = 1; });
    total += processIds_(c, ids, false);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return total;
}

/**
 * After an update: sorts recent and inbox mail again with the new rules,
 * newest first, a few thousand messages per run. Progress is kept between runs.
 */
function resortStep_(c) {
  var p = props_();
  var raw = p.getProperty('RESORT_STATE');
  if (!raw) return;
  var state = JSON.parse(raw);
  while (timeLeft_(c)) {
    var q = state.q + (state.before ? ' before:' + state.before : '');
    var page = api_('get', 'messages?maxResults=200&q=' + encodeURIComponent(q));
    var ids = (page.messages || []).map(function (m) { return m.id; });
    c.oldest = 0;
    processIds_(c, ids.filter(function (id) { return !c.skip[id]; }), true);
    if (c.outOfTime) return; // this page is done again next run
    state.done = (state.done || 0) + ids.length;
    var before = c.oldest ? Math.floor(c.oldest / 1000) : 0;
    if (!page.nextPageToken || !before || (state.before && before >= state.before)) {
      if (!state.then) {
        p.deleteProperty('RESORT_STATE');
        return;
      }
      state = state.then; // a bigger re-sort was still running when the rules changed: carry on with it
      p.setProperty('RESORT_STATE', JSON.stringify(state));
      continue;
    }
    state.before = before;
    p.setProperty('RESORT_STATE', JSON.stringify(state));
  }
}

/**
 * Classifies and labels messages. With `again`, also messages that already
 * have a Sorted/… label (their label is only changed when it differs).
 */
function processIds_(c, ids, again) {
  var total = 0;
  for (var i = 0; i < ids.length; i += CONFIG.CHUNK) {
    if (!timeLeft_(c)) break;
    var add = {};
    var noise = [];
    var done = 0;
    var skipped = [];
    c.rules = getRules_();
    try {
      var end = Math.min(ids.length, i + CONFIG.CHUNK);
      for (var j = i; j < end; j += CONFIG.BATCH) {
        var slice = ids.slice(j, Math.min(end, j + CONFIG.BATCH));
        fetchMeta_(slice).forEach(function (meta, k) {
          if (!meta) { skipped.push(slice[k]); return; }
          var ts = Number(meta.internalDate) || 0;
          if (ts && (!c.oldest || ts < c.oldest)) c.oldest = ts;
          var current = sortedKeyOf_(c, meta.labelIds);
          if (current && !again) return;
          var msg = normalizeMessage(meta);
          if (!msg.fromEmail || msg.fromEmail === c.me) return;
          var res = classifyFor_(c, msg);
          if (res.bundle === 'noise') noise.push(msg);
          if (current === res.bundle) return;
          (add[res.bundle] = add[res.bundle] || []).push(msg.id);
          done++;
        });
      }
    } finally {
      // Even when Gmail stops us half way, label what was already read.
      rememberSkipped_(c, skipped);
      applyLabels_(c, add);
      countNoise_(noise);
      c.sorted += done;
      total += done;
    }
  }
  return total;
}

function classifyFor_(c, msg) {
  return classify(msg, { rules: c.rules, sentTo: c.sentTo, inMyThread: c.inMyThread(msg.threadId) });
}

/** Adds the group label, removes the other group labels, and remembers the change as ours. */
function applyLabels_(c, idsByBundle) {
  var all = BUNDLES.map(function (b) { return c.labels[b.key]; });
  Object.keys(idsByBundle).forEach(function (key) {
    var ids = idsByBundle[key];
    if (!ids || !ids.length) return;
    var labelId = c.labels[key];
    modify_(ids, [labelId], all.filter(function (id) { return id !== labelId; }));
  });
}

/**
 * Takes mail out of the inbox according to each group's `clean` setting
 * (archive, never delete; starred mail stays). With dryRun it only counts.
 */
function autoClean_(c, dryRun) {
  var nowSec = Math.floor(Date.now() / 1000);
  var groups = BUNDLES.filter(function (b) { return b.clean && !b.keep; });
  var lists = listMany_(groups.map(function (b) {
    var q = '-is:starred';
    if (b.clean.afterHours > 0) q += ' before:' + (nowSec - Math.round(b.clean.afterHours * 3600));
    return { q: q, labelIds: [c.labels[b.key], 'INBOX'] };
  }), dryRun ? 20000 : 5000);
  var out = { count: 0, groups: {} };
  groups.forEach(function (b, i) {
    var ids = lists[i].map(function (m) { return m.id; });
    out.groups[b.key] = ids.length;
    out.count += ids.length;
    if (!dryRun && ids.length) modify_(ids, [], b.clean.markRead ? ['INBOX', 'UNREAD'] : ['INBOX']);
  });
  return out;
}

/** Auto-clean is on, and no re-sort with new rules is still running. */
function cleanAllowed_() {
  var p = props_();
  return p.getProperty('AUTO_CLEAN') === 'on' && !p.getProperty('RESORT_STATE');
}

/**
 * When you move a mail from one Sorted/… group to another in Gmail (phone or web),
 * future mail from that sender goes to the same group.
 * The first label on a new mail comes from the script, so it is never a correction,
 * even when it differs from the rules (the web app may still run an older version).
 */
function learnFromMoves_(c) {
  var p = props_();
  var start = p.getProperty('HISTORY_ID');
  if (!start) return 0;
  // After a long pause (timer stopped, or an update) start again from now.
  if (Date.now() - Number(p.getProperty('LAST_SYNC') || 0) > 6 * 3600 * 1000) return 0;
  var moves = {};
  var left = {}; // mail taken out of a group
  var pageToken = null;
  var pages = 0;
  try {
    do {
      var r = api_('get', 'history?historyTypes=labelAdded&historyTypes=labelRemoved&maxResults=500&startHistoryId=' + start +
        (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''));
      (r.history || []).forEach(function (h) {
        (h.labelsAdded || []).forEach(function (la) {
          var added = (la.labelIds || []).filter(function (id) { return c.byLabel[id]; });
          if (added.length && la.message) moves[la.message.id] = added[added.length - 1];
        });
        (h.labelsRemoved || []).forEach(function (lr) {
          if (lr.message && (lr.labelIds || []).some(function (id) { return c.byLabel[id]; })) left[lr.message.id] = true;
        });
      });
      pageToken = r.nextPageToken;
    } while (pageToken && ++pages < 5);
  } catch (e) {
    if (/\b404\b|notFound|historyId/i.test(String(e))) return 0; // history expired: start again
    throw e;
  }

  var ids = Object.keys(moves);
  if (!ids.length) return 0;
  var relabel = {};
  var learned = 0;
  fetchMeta_(ids).forEach(function (meta) {
    if (!meta) return;
    var labelId = moves[meta.id];
    var key = c.byLabel[labelId];
    var labelIds = meta.labelIds || [];
    if (!key || labelIds.indexOf(labelId) < 0) return; // moved again since
    var inTwo = labelIds.some(function (id) { return id !== labelId && c.byLabel[id]; }); // added without removing the old one
    if (!left[meta.id] && !inTwo) return; // the first label of a new mail
    var msg = normalizeMessage(meta);
    if (!msg.fromEmail || msg.fromEmail === c.me) return;
    if (classifyFor_(c, msg).bundle === key) return;
    setRule_(c, msg.fromEmail, key, 'learned');
    if (key !== 'noise') forgetNoise_(msg.fromEmail);
    (relabel[key] = relabel[key] || []).push(msg.id);
    learned++;
  });
  applyLabels_(c, relabel);
  return learned;
}

// ===========================================================================
// Actions from the extension (also used by the phone page)
// ===========================================================================

var EMAIL_RE = /^[a-z0-9._%+'=-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

/** "Move to …": remembers the sender and moves its mail from the last 90 days. */
function moveSender_(c, email, key) {
  email = String(email || '').toLowerCase().trim();
  var b = bundleByKey(key);
  if (!EMAIL_RE.test(email) || !b) throw new Error('Unknown sender or group.');
  setRule_(c, email, key, 'you');
  var ids = listIds_({ q: 'from:(' + email + ') newer_than:90d ' + BASE_Q }, 500).map(function (m) { return m.id; });
  var add = {};
  add[key] = ids;
  applyLabels_(c, add);
  if (key !== 'noise') forgetNoise_(email);
  if (b.keep) {
    // Mail you rescue from the last 7 days comes back to the inbox.
    var recent = listIds_({ q: 'from:(' + email + ') newer_than:7d -in:inbox ' + BASE_Q }, 100).map(function (m) { return m.id; });
    if (recent.length) modify_(recent, ['INBOX'], []);
  } else if (cleanAllowed_() && b.clean && b.clean.afterHours === 0 && ids.length) {
    modify_(ids, [], ['INBOX']);
  }
  CacheService.getScriptCache().remove('BLOCKS');
  return { moved: ids.length };
}

/**
 * Unsubscribes from a sender using the link it publishes (List-Unsubscribe):
 * a one-click request when offered, else an unsubscribe email, else the page
 * is returned for you to open. The sender also goes to Noise from now on.
 */
function unsubscribeSender_(c, email) {
  email = String(email || '').toLowerCase().trim();
  if (!EMAIL_RE.test(email)) throw new Error('Unknown sender.');
  // The newest mail from this sender that carries an unsubscribe link.
  var recent = listIds_({ q: 'from:(' + email + ') ' + BASE_Q, max: 5 }, 5).map(function (m) { return m.id; });
  var h = {};
  fetchMeta_(recent, ['List-Unsubscribe', 'List-Unsubscribe-Post']).some(function (meta) {
    var found = {};
    ((meta && meta.payload && meta.payload.headers) || []).forEach(function (x) { found[String(x.name).toLowerCase()] = String(x.value || ''); });
    if (found['list-unsubscribe']) h = found;
    return !!found['list-unsubscribe'];
  });
  var links = (h['list-unsubscribe'] || '').match(/<[^>]+>/g) || [];
  links = links.map(function (l) { return l.slice(1, -1).trim(); });
  var web = links.filter(function (l) { return /^https:\/\//i.test(l); })[0];
  var mail = links.filter(function (l) { return /^mailto:/i.test(l); })[0];
  var how = '';

  if (web && /List-Unsubscribe=One-Click/i.test(h['list-unsubscribe-post'] || '')) {
    try {
      var r = urlFetch_(function () {
        return UrlFetchApp.fetch(web, {
          method: 'post', payload: 'List-Unsubscribe=One-Click', contentType: 'application/x-www-form-urlencoded',
          muteHttpExceptions: true, followRedirects: true
        });
      });
      if (r.getResponseCode() < 400) how = 'one-click';
    } catch (e) {
      if (e.rateLimited) throw e; // their site is down or unreachable: try the other ways below
    }
  }
  if (!how && mail) {
    sendUnsubscribeMail_(c, mail);
    how = 'email';
  }
  if (!how && web) how = 'link';
  if (!how) throw new Error('This sender does not offer an unsubscribe link.');

  moveSender_(c, email, 'noise');
  markUnsubscribed_(email);
  return { how: how, url: how === 'link' ? web : '' };
}

function sendUnsubscribeMail_(c, mailto) {
  var m = /^mailto:([^?]+)(\?(.*))?$/i.exec(mailto);
  if (!m) throw new Error('Unreadable unsubscribe address.');
  var params = {};
  String(m[3] || '').split('&').forEach(function (kv) {
    var i = kv.indexOf('=');
    if (i > 0) params[decodeURIComponent(kv.slice(0, i)).toLowerCase()] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
  });
  var raw = 'To: ' + decodeURIComponent(m[1]) + '\r\n' +
    'Subject: ' + (params.subject || 'unsubscribe') + '\r\n' +
    'Content-Type: text/plain; charset=UTF-8\r\n\r\n' + (params.body || 'unsubscribe');
  api_('post', 'messages/send', { raw: Utilities.base64EncodeWebSafe(Utilities.newBlob(raw).getBytes()) });
}

/**
 * The first version starred everything it filed under Applications. This removes
 * those stars (the ones you added yourself elsewhere stay). dryRun only counts.
 */
function removeScriptStars_(dryRun) {
  var ids = loadJson_('SCRIPT_STARS', []);
  if (!ids.length) return { count: 0 };
  var starred = {};
  listIds_({ labelIds: ['STARRED'] }, 20000).forEach(function (m) { starred[m.id] = 1; });
  ids = ids.filter(function (id) { return starred[id]; });
  if (!dryRun) {
    if (ids.length) modify_(ids, [], ['STARRED']);
    saveJson_('SCRIPT_STARS', []);
  }
  return { count: ids.length };
}

// ===========================================================================
// Update from the first version (9 groups → 5)
// ===========================================================================

/**
 * Renames and merges the old labels, keeps a list of the stars the old version
 * added (you can remove them from the settings), and queues a re-sort.
 * Safe to run more than once.
 */
function migrate_() {
  var p = props_();
  if (p.getProperty('SCHEMA') === SCHEMA) return false;
  var byName = labelsByName_();
  var hadV1 = ['sorted/applications', 'sorted/security', 'sorted/google', 'sorted/job alerts', 'sorted/money',
    'sorted/shopping'].some(function (name) { return byName[name]; });
  if (!hadV1) {
    p.setProperty('SCHEMA', SCHEMA); // new install, nothing to update
    return false;
  }

  // 1. Stars the first version added to Applications (you starred the rest yourself).
  if (byName['sorted/applications'] && !p.getProperty('SCRIPT_STARS_N')) {
    var starred = listIds_({ labelIds: [byName['sorted/applications'], 'STARRED'] }, 5000).map(function (m) { return m.id; });
    saveJson_('SCRIPT_STARS', starred);
  }
  // 2. The old Updates group was mostly noise; Security becomes Accounts.
  if (byName['sorted/updates'] && !byName['sorted/noise']) renameLabel_(byName['sorted/updates'], bundleByKey('noise'));
  if (byName['sorted/security'] && !byName['sorted/accounts']) renameLabel_(byName['sorted/security'], bundleByKey('account'));
  var labels = ensureLabels_();

  // 3. Merge the other old groups, then remove their labels.
  var merge = {
    'sorted/job alerts': 'noise', 'sorted/google': 'noise', 'sorted/money': 'updates',
    'sorted/shopping': 'updates', 'sorted/applications': 'people'
  };
  byName = labelsByName_();
  Object.keys(merge).forEach(function (name) {
    var id = byName[name];
    if (!id) return;
    var ids = listIds_({ labelIds: [id] }, 50000).map(function (m) { return m.id; });
    if (ids.length) modify_(ids, [labels[merge[name]]], [id]);
    api_('delete', 'labels/' + id);
  });

  // 4. What the first version learned is dropped: it could take its own labels for moves of yours.
  saveRules_([]);
  p.deleteProperty('APPLY_DOMAINS');

  // 5. Sort recent and inbox mail again with the new rules (in the background).
  p.setProperty('RESORT_STATE', JSON.stringify({
    q: '(in:inbox OR newer_than:' + CONFIG.RESORT_DAYS + 'd) ' + BASE_Q, before: 0, done: 0
  }));
  // 6. The label changes above are not corrections of yours: don't learn from them.
  p.setProperty('HISTORY_ID', String(profile_().historyId));
  p.setProperty('SCHEMA', SCHEMA);
  return true;
}

/** After the sorting rules change (RULES_REV): mail from the last month is sorted again, once. */
function refreshRules_() {
  var p = props_();
  var rev = p.getProperty('RULES_REV');
  if (rev === RULES_REV) return;
  if (p.getProperty('LAST_SYNC')) { // not a new install
    // 2.0.0 still kept what the first version had learned.
    if (!rev) saveRules_(getRules_().filter(function (r) { return r.source !== 'learned'; }));
    var running = JSON.parse(p.getProperty('RESORT_STATE') || 'null');
    if (!running || running.before) { // one that has not started yet uses the new rules anyway
      p.setProperty('RESORT_STATE', JSON.stringify({
        q: 'newer_than:' + CONFIG.SORT_DAYS + 'd ' + BASE_Q, before: 0, done: 0, then: running || undefined
      }));
    }
    // Labels given by the old rules are not corrections of yours: don't learn from them.
    p.setProperty('HISTORY_ID', String(profile_().historyId));
  }
  p.setProperty('RULES_REV', RULES_REV); // last, so an interrupted run does all of this again
}

function labelsByName_() {
  var out = {};
  (api_('get', 'labels').labels || []).forEach(function (l) { out[String(l.name).toLowerCase()] = l.id; });
  return out;
}

function renameLabel_(id, b) {
  try {
    api_('patch', 'labels/' + id, { name: b.label, color: { backgroundColor: b.color.bg, textColor: b.color.text } });
  } catch (e) {
    api_('patch', 'labels/' + id, { name: b.label }); // colour not in Gmail's palette
  }
}

// ===========================================================================
// Noise counts per sender (shown in the Noise block)
// ===========================================================================

// NOISE = { sender: { n: name, m: { messageId: time }, u: 1 if it has an unsubscribe link,
//                     x: time you unsubscribed } }, last 7 days only.
function countNoise_(msgs) {
  var cutoff = Date.now() - CONFIG.NOISE_DAYS * DAY_MS;
  var fresh = msgs.filter(function (m) { return m.ts >= cutoff && m.fromEmail; });
  if (!fresh.length) return;
  var d = loadJson_('NOISE', {});
  var changed = false;
  fresh.forEach(function (m) {
    var s = d[m.fromEmail] || (d[m.fromEmail] = { n: m.fromName, m: {} });
    s.m = s.m || {};
    if (m.headers && m.headers['list-unsubscribe']) s.u = 1;
    if (s.m[m.id]) return;
    s.m[m.id] = m.ts;
    s.n = m.fromName || s.n;
    changed = true;
  });
  if (changed) saveJson_('NOISE', pruneNoise_(d));
}

function pruneNoise_(d) {
  var cutoff = Date.now() - CONFIG.NOISE_DAYS * DAY_MS;
  var out = {};
  Object.keys(d).forEach(function (email) {
    var s = d[email];
    var m = {};
    Object.keys(s.m || {}).forEach(function (id) { if (s.m[id] >= cutoff) m[id] = s.m[id]; });
    var unsubscribed = s.x && s.x >= cutoff;
    if (Object.keys(m).length || unsubscribed) out[email] = { n: s.n, m: m, u: s.u, x: unsubscribed ? s.x : undefined };
  });
  return out;
}

function forgetNoise_(email) {
  var d = loadJson_('NOISE', {});
  if (!d[email]) return;
  delete d[email];
  saveJson_('NOISE', d);
}

function markUnsubscribed_(email) {
  var d = loadJson_('NOISE', {});
  var s = d[email] || (d[email] = { n: email, m: {} });
  s.x = Date.now();
  saveJson_('NOISE', d);
}

/** Total noise in the last 7 days and the senders that sent the most. */
function noiseSummary_(limit) {
  var d = pruneNoise_(loadJson_('NOISE', {}));
  var senders = Object.keys(d).map(function (email) {
    var s = d[email];
    var times = Object.keys(s.m).map(function (id) { return s.m[id]; });
    return {
      email: email, name: s.n || email, count: times.length, latest: Math.max.apply(null, times.concat([0])),
      canUnsubscribe: !!s.u, unsubscribed: !!s.x
    };
  });
  var total = senders.reduce(function (a, s) { return a + s.count; }, 0);
  senders.sort(function (a, b) { return b.count - a.count || b.latest - a.latest; });
  return { total: total, days: CONFIG.NOISE_DAYS, senders: senders.slice(0, limit || 8) };
}

// ===========================================================================
// Context, settings, rules, labels
// ===========================================================================

function ctx_(budget, cachedLabels) {
  var labels = cachedLabels ? cachedLabels_() : ensureLabels_();
  var byLabel = {};
  Object.keys(labels).forEach(function (k) { byLabel[labels[k]] = k; });
  var myThreads = null;
  var p = props_();
  var me = p.getProperty('ME');
  if (!me) { me = profile_().emailAddress; p.setProperty('ME', me); }
  var sent = loadJson_('SENT_TO', []);
  var sentTo = {};
  sent.forEach(function (a) { sentTo[a] = true; });
  return {
    started: Date.now(),
    budget: budget,
    me: String(me).toLowerCase(),
    labels: labels,
    byLabel: byLabel,
    rules: getRules_(),
    sentTo: sentTo,
    seen: {},
    skip: skippedIds_(),
    sorted: 0,
    inMyThread: function (threadId) {
      if (!myThreads) myThreads = myThreads_();
      return !!myThreads[threadId];
    }
  };
}

function timeLeft_(c) {
  var margin = Math.min(20000, c.budget * 0.3);
  var ok = Date.now() - c.started < c.budget - margin;
  if (!ok) c.outOfTime = true;
  return ok;
}

function runLocked_(fn, waitMs) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs)) return { busy: true };
  try { return fn(); } finally { lock.releaseLock(); }
}

function props_() { return PropertiesService.getScriptProperties(); }

function profile_() {
  if (typeof Gmail === 'undefined') {
    throw new Error('Add the Gmail API service first: in the editor, Services (+) → Gmail API → Add.');
  }
  return Gmail.Users.getProfile('me');
}

/** JSON kept in Script properties, split in chunks (each value is limited to 9 KB). */
function loadJson_(key, fallback) {
  var p = props_();
  var n = Number(p.getProperty(key + '_N') || 0);
  var s = '';
  for (var i = 0; i < n; i++) s += p.getProperty(key + '_' + i) || '';
  try { return s ? JSON.parse(s) : fallback; } catch (e) { return fallback; }
}

function saveJson_(key, value) {
  var p = props_();
  var oldN = Number(p.getProperty(key + '_N') || 0);
  var s = JSON.stringify(value);
  var parts = [];
  for (var i = 0; i < s.length; i += 4000) parts.push(s.slice(i, i + 4000));
  var values = {};
  values[key + '_N'] = String(parts.length);
  parts.forEach(function (part, k) { values[key + '_' + k] = part; });
  p.setProperties(values);
  for (var j = parts.length; j < oldN; j++) p.deleteProperty(key + '_' + j);
}

function getRules_() {
  return loadJson_('RULES', []);
}

function saveRules_(rules) {
  saveJson_('RULES', rules.slice(0, 1500));
}

function setRule_(c, pattern, bundle, source) {
  pattern = String(pattern || '').toLowerCase().trim();
  if (!pattern) return;
  c.rules = getRules_().filter(function (r) { return r.pattern !== pattern; });
  c.rules.unshift({ pattern: pattern, bundle: bundle, source: source, at: Date.now() });
  saveRules_(c.rules);
}

/** Threads you have written in during the last 180 days (cached 6 hours). */
function myThreads_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('MY_THREADS');
  if (hit) return JSON.parse(hit);
  var set = {};
  listIds_({ q: 'in:sent newer_than:180d' }, 3000).forEach(function (m) { set[m.threadId] = 1; });
  try { cache.put('MY_THREADS', JSON.stringify(set), 6 * 3600); } catch (e) { /* too big to cache */ }
  return set;
}

/** The addresses you have written to in the last year, refreshed once a day. */
function refreshSentTo_(c) {
  var p = props_();
  if (Date.now() - Number(p.getProperty('SENT_TO_AT') || 0) < DAY_MS) return;
  var ids = listIds_({ q: 'in:sent newer_than:' + CONFIG.SENT_DAYS + 'd' }, CONFIG.SENT_MAX).map(function (m) { return m.id; });
  var set = {};
  fetchMeta_(ids, ['To', 'Cc']).forEach(function (meta) {
    if (!meta) return;
    ((meta.payload && meta.payload.headers) || []).forEach(function (h) {
      (String(h.value || '').match(/[^\s<>,;"]+@[^\s<>,;"]+/g) || []).forEach(function (a) {
        a = a.toLowerCase();
        if (a === c.me || /unsubscribe|no-?reply|mailer-daemon|bounce/.test(a)) return;
        set[a] = true;
      });
    });
  });
  var list = Object.keys(set).slice(0, 1500);
  saveJson_('SENT_TO', list);
  p.setProperty('SENT_TO_AT', String(Date.now()));
  c.sentTo = set;
}

/** Creates the Sorted/… labels if needed and returns { bundleKey: labelId }. */
function ensureLabels_() {
  var byName = labelsByName_();
  var parent = BUNDLES[0].label.split('/')[0];
  if (!byName[parent.toLowerCase()]) createLabel_(parent, null);
  var out = {};
  BUNDLES.forEach(function (b) {
    out[b.key] = byName[b.label.toLowerCase()] || createLabel_(b.label, b.color).id;
  });
  props_().setProperty('LABELS', JSON.stringify(out));
  return out;
}

function cachedLabels_() {
  var raw = props_().getProperty('LABELS');
  var labels = raw ? JSON.parse(raw) : null;
  if (!labels || BUNDLES.some(function (b) { return !labels[b.key]; })) labels = ensureLabels_();
  return labels;
}

function createLabel_(name, color) {
  var body = { name: name, labelListVisibility: 'labelShow', messageListVisibility: 'show' };
  if (color) {
    try {
      return api_('post', 'labels', Object.assign({}, body, { color: { backgroundColor: color.bg, textColor: color.text } }));
    } catch (e) { /* colour not in Gmail's palette: create it without colour */ }
  }
  return api_('post', 'labels', body);
}

function sortedKeyOf_(c, labelIds) {
  var ids = labelIds || [];
  for (var i = 0; i < ids.length; i++) if (c.byLabel[ids[i]]) return c.byLabel[ids[i]];
  return null;
}

/** "Sorted/People" → "sorted-people", the form Gmail search expects. */
function labelSearch_(key) {
  return bundleByKey(key).label.toLowerCase().replace(/[\s\/]+/g, '-');
}

/** Gmail search that excludes everything already sorted. */
function unsortedQuery_() {
  return BUNDLES.map(function (b) { return '-label:' + labelSearch_(b.key); }).join(' ');
}

function cacheGetAll_(keys) {
  var cache = CacheService.getScriptCache();
  var out = {};
  for (var i = 0; i < keys.length; i += 500) {
    var part = cache.getAll(keys.slice(i, i + 500)) || {};
    Object.keys(part).forEach(function (k) { out[k] = part[k]; });
  }
  return out;
}

// ===========================================================================
// Gmail REST helpers
// ===========================================================================

function metaPath_(id, headers) {
  return 'messages/' + id + '?format=metadata&' + (headers || CLASSIFIER_HEADERS).map(function (h) {
    return 'metadataHeaders=' + encodeURIComponent(h);
  }).join('&') + '&fields=' + encodeURIComponent('id,threadId,labelIds,snippet,internalDate,payload/headers');
}

function fetchMeta_(ids, headers) {
  var out = [];
  for (var i = 0; i < ids.length; i += CONFIG.BATCH) {
    out = out.concat(getAll_(ids.slice(i, i + CONFIG.BATCH).map(function (id) { return metaPath_(id, headers); })));
  }
  return out;
}

/**
 * Metadata for the blocks, kept 6 hours per message so a refresh only asks
 * Gmail about mail it has not seen yet.
 */
function metaCached_(ids) {
  var got = cacheGetAll_(ids.map(function (id) { return 'M:' + id; }));
  var missing = ids.filter(function (id) { return !got['M:' + id]; });
  var fetched = missing.length ? fetchMeta_(missing) : [];
  var put = {};
  fetched.forEach(function (meta, i) {
    if (!meta) return;
    got['M:' + missing[i]] = JSON.stringify(meta);
    put['M:' + missing[i]] = got['M:' + missing[i]];
  });
  if (Object.keys(put).length) {
    try { CacheService.getScriptCache().putAll(put, 6 * 3600); } catch (e) { /* ignore: fetched again next time */ }
  }
  return ids.map(function (id) {
    var raw = got['M:' + id];
    return raw ? JSON.parse(raw) : null;
  });
}

function listPath_(req, pageToken) {
  var qs = ['maxResults=' + (req.max || 500)];
  if (req.q) qs.push('q=' + encodeURIComponent(req.q));
  (req.labelIds || []).forEach(function (l) { qs.push('labelIds=' + encodeURIComponent(l)); });
  if (pageToken) qs.push('pageToken=' + encodeURIComponent(pageToken));
  return 'messages?' + qs.join('&');
}

function listIds_(req, cap) {
  return listMany_([req], cap)[0];
}

/** Lists several queries in parallel, following page tokens. Returns [{id, threadId}] per query. */
function listMany_(reqs, cap) {
  var out = reqs.map(function () { return []; });
  var tokens = reqs.map(function () { return null; });
  var active = reqs.map(function (_, i) { return i; });
  var want = reqs.map(function (r) { return Math.min(cap, r.max || cap); });
  while (active.length) {
    var pages = getAll_(active.map(function (i) {
      return listPath_({ q: reqs[i].q, labelIds: reqs[i].labelIds, max: Math.min(500, want[i]) }, tokens[i]);
    }));
    var next = [];
    pages.forEach(function (page, k) {
      var i = active[k];
      if (!page) return;
      (page.messages || []).forEach(function (m) { out[i].push(m); });
      tokens[i] = page.nextPageToken;
      if (tokens[i] && out[i].length < want[i]) next.push(i);
    });
    active = next;
  }
  return out.map(function (list, i) { return list.slice(0, want[i]); });
}

/** Parallel GETs with retry on rate limits. A missing message (404) comes back as null. */
function getAll_(paths) {
  var token = ScriptApp.getOAuthToken();
  var results = new Array(paths.length);
  var pending = paths.map(function (_, i) { return i; });
  var slowBody = '';
  for (var attempt = 0; pending.length && attempt < 6; attempt++) {
    if (attempt) waitBeforeRetry_(attempt, slowBody);
    var resps = urlFetch_(function () {
      return UrlFetchApp.fetchAll(pending.map(function (i) {
        return { url: GMAIL_API + paths[i], headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
      }));
    });
    var retry = [];
    resps.forEach(function (r, k) {
      var i = pending[k];
      var code = r.getResponseCode();
      var body = r.getContentText();
      if (code < 300) results[i] = JSON.parse(body);
      else if (code === 404) results[i] = null;
      else if (isUnreadableMessage_(paths[i], code, body)) results[i] = null;
      else if (isRetryable_(code, body)) { retry.push(i); slowBody = body; }
      else throw apiError_(code, body);
    });
    pending = retry;
  }
  if (pending.length) throw rateLimitError_();
  return results;
}

/**
 * Waits before trying again: 2, 4, 8, 16 then 30 seconds, or until the time Gmail names
 * ("Retry after …"). If Gmail wants a longer pause, stop now: the next run continues.
 */
function waitBeforeRetry_(attempt, body) {
  var wait = Math.min(30000, 1000 * Math.pow(2, attempt));
  var m = /Retry after (\d{4}-\d\d-\d\dT[\d:.]+Z)/i.exec(String(body || ''));
  if (m) {
    var until = Date.parse(m[1]) - Date.now() + 500;
    if (until > 30000) throw rateLimitError_();
    wait = Math.max(wait, until);
  }
  Utilities.sleep(wait);
}

function rateLimitError_() {
  var e = new Error('Gmail asked this script to slow down. It carries on by itself on the next run (every ' +
    CONFIG.SYNC_MINUTES + ' minutes).');
  e.rateLimited = true;
  return e;
}

/**
 * Google gives each script a fixed number of web requests a day. When they run out,
 * stop for now instead of failing: the timer carries on by itself once they reset.
 */
function urlFetch_(fn) {
  try {
    return fn();
  } catch (e) {
    if (/too many times|quota/i.test(String(e && e.message))) throw dailyLimitError_();
    throw e;
  }
}

function dailyLimitError_() {
  var e = new Error("Google's daily limit for this script is used up. Everything carries on by itself when it resets, within 24 hours.");
  e.rateLimited = true;
  return e;
}

function api_(method, path, payload) {
  var opts = {
    method: method,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  };
  if (payload) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(payload);
  }
  var slowBody = '';
  for (var attempt = 0; attempt < 6; attempt++) {
    if (attempt) waitBeforeRetry_(attempt, slowBody);
    var r = urlFetch_(function () { return UrlFetchApp.fetch(GMAIL_API + path, opts); });
    var code = r.getResponseCode();
    var body = r.getContentText();
    if (code < 300) return body ? JSON.parse(body) : {};
    if (!isRetryable_(code, body)) throw apiError_(code, body);
    slowBody = body;
  }
  throw rateLimitError_();
}

function modify_(ids, add, remove) {
  for (var i = 0; i < ids.length; i += 1000) {
    api_('post', 'messages/batchModify', {
      ids: ids.slice(i, i + 1000), addLabelIds: add || [], removeLabelIds: remove || []
    });
  }
}

/**
 * Gmail refuses to open some single messages (400 "Precondition check failed"),
 * for example some very old or special mail. Skip that one message, not the whole run.
 */
function isUnreadableMessage_(path, code, body) {
  return code === 400 && /^messages\/[^?\/]+\?/.test(path) && /failedPrecondition|Precondition check failed/i.test(body);
}

/** Messages Gmail would not open are not asked for again for 6 hours. */
function skippedIds_() {
  var hit = CacheService.getScriptCache().get('SKIP_IDS');
  var set = {};
  try { (hit ? JSON.parse(hit) : []).forEach(function (id) { set[id] = 1; }); } catch (e) { /* start empty */ }
  return set;
}

function rememberSkipped_(c, ids) {
  if (!ids.length) return;
  ids.forEach(function (id) { c.skip[id] = 1; });
  try {
    CacheService.getScriptCache().put('SKIP_IDS', JSON.stringify(Object.keys(c.skip).slice(-4000)), 6 * 3600);
  } catch (e) { /* too big to cache: they are skipped again next time anyway */ }
}

function isRetryable_(code, body) {
  return code === 429 || code >= 500 || (code === 403 && /rateLimitExceeded/i.test(body));
}

function apiError_(code, body) {
  if (/has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED/i.test(body)) {
    return new Error('The Gmail API is off for this script. In the editor: Services (+) → Gmail API → Add, then run setup again.');
  }
  return new Error('Gmail API error ' + code + ': ' + String(body).slice(0, 300));
}
