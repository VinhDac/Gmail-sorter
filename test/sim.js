// Run: node test/sim.js            (checks only)
//      node test/sim.js --preview  (also writes preview/phone.html)
//
// Runs the Apps Script files (Classifier.gs, Code.gs, WebApp.gs) against a fake
// Gmail and a fake Apps Script runtime. All people, addresses and mail are made up.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ME = 'alex.doe@example.com';
const NOW = Date.now();
const SEC = 1000, MIN = 60 * SEC, H = 60 * MIN, D = 24 * H;
const SYSTEM = ['INBOX', 'UNREAD', 'STARRED', 'SENT', 'DRAFT', 'SPAM', 'TRASH', 'IMPORTANT',
  'CATEGORY_PERSONAL', 'CATEGORY_UPDATES', 'CATEGORY_PROMOTIONS', 'CATEGORY_SOCIAL', 'CATEGORY_FORUMS'];
const UPD = ['INBOX', 'UNREAD', 'CATEGORY_UPDATES'];
const IMP = ['INBOX', 'UNREAD', 'IMPORTANT', 'CATEGORY_UPDATES'];
const PROMO = ['INBOX', 'UNREAD', 'CATEGORY_PROMOTIONS'];
const PRIMARY = ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL'];
const LIST = { 'List-Unsubscribe': '<mailto:u@x.example>' };

// ---------------------------------------------------------------- a fake world
function makeWorld() {
  const W = {
    labels: SYSTEM.map((id) => ({ id, name: id, type: 'system' })), messages: [], history: [],
    outbox: [], web: [], props: {}, cache: {}, lock: { busy: false },
    throttle: { fail: 0, after: null, hits: 0 }, unreadable: new Set(), unreadableHits: {},
    calls: 0, bodyReads: {}, resortLists: 0
  };
  let labelSeq = 1, historyId = 1000, msgSeq = 1;

  W.label = (name, color) => { const l = { id: 'Label_' + labelSeq++, name, type: 'user', color }; W.labels.push(l); return l.id; };
  W.add = (from, subject, { age = 0, labels = ['INBOX', 'UNREAD'], headers = {}, snippet = '', body = '', html = false, thread } = {}) => {
    const id = 'm' + (msgSeq++).toString(16).padStart(6, '0');
    W.messages.push({ id, threadId: thread || 't' + id, internalDate: String(NOW - age), snippet, body, html,
      labelIds: new Set(labels), headers: Object.assign({ From: from, Subject: subject }, headers) });
    return id;
  };
  W.byId = (id) => W.messages.find((m) => m.id === id);
  W.labelName = (id) => (W.labels.find((l) => l.id === id) || {}).name;
  W.L = (name) => (W.labels.find((l) => l.name === name) || {}).id;
  W.group = (id) => [...W.byId(id).labelIds].map(W.labelName).filter((n) => n && n.startsWith('Sorted/')).sort().join('+') || undefined;
  W.has = (id, l) => W.byId(id).labelIds.has(l);
  W.modify = (id, add = [], remove = []) => {
    const m = W.byId(id); if (!m) return;
    const added = add.filter((l) => !m.labelIds.has(l)), removed = remove.filter((l) => m.labelIds.has(l));
    remove.forEach((l) => m.labelIds.delete(l)); add.forEach((l) => m.labelIds.add(l));
    historyId++;
    const entry = (labelIds) => [{ message: { id: m.id, threadId: m.threadId }, labelIds }];
    if (added.length) W.history.push({ id: historyId, type: 'labelAdded', labelsAdded: entry(added) });
    if (removed.length) W.history.push({ id: historyId, type: 'labelRemoved', labelsRemoved: entry(removed) });
  };

  const emailOf = (m) => { const x = m.headers.From.match(/<([^>]+)>/); return (x ? x[1] : m.headers.From).toLowerCase(); };
  const searchName = (n) => n.toLowerCase().replace(/[\s/]+/g, '-');
  function tokens(q) {
    const out = []; let i = 0; q = q || '';
    while (i < q.length) {
      if (q[i] === ' ') { i++; continue; }
      let j = i, depth = 0;
      while (j < q.length && (depth > 0 || q[j] !== ' ')) { if (q[j] === '(') depth++; if (q[j] === ')') depth--; j++; }
      out.push(q.slice(i, j)); i = j;
    }
    return out;
  }
  function matchQuery(m, q) {
    for (let t of tokens(q)) {
      const neg = t.startsWith('-'); if (neg) t = t.slice(1);
      let ok;
      if (t.startsWith('(')) ok = t.slice(1, -1).split(/\s+OR\s+/).some((part) => matchQuery(m, part));
      else {
        const [k, ...rest] = t.split(':'); const v = rest.join(':').replace(/^\(|\)$/g, '');
        if (k === 'in') ok = v === 'chats' ? false : m.labelIds.has({ inbox: 'INBOX', sent: 'SENT', drafts: 'DRAFT' }[v]);
        else if (k === 'is') ok = m.labelIds.has({ unread: 'UNREAD', starred: 'STARRED' }[v]);
        else if (k === 'from') ok = v === 'me' ? emailOf(m) === ME : (emailOf(m) === v || emailOf(m).endsWith('@' + v) || emailOf(m).endsWith('.' + v));
        else if (k === 'label') ok = [...m.labelIds].some((id) => searchName(W.labelName(id) || '') === v);
        else if (k === 'newer_than') ok = Number(m.internalDate) > NOW - parseInt(v) * D;
        else if (k === 'before') ok = Number(m.internalDate) < Number(v) * 1000;
        else throw new Error('fake gmail: unsupported query token ' + t);
      }
      if (neg ? ok : !ok) return false;
    }
    return true;
  }
  const json = (code, obj) => ({ getResponseCode: () => code, getContentText: () => (obj == null ? '' : JSON.stringify(obj)) });
  const b64url = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  function gmail(url, opts = {}) {
    const u = new URL(url);
    const p = u.pathname.replace('/gmail/v1/users/me/', '');
    const method = (opts.method || 'get').toLowerCase();
    const body = opts.payload ? JSON.parse(opts.payload) : null;
    if (p === 'labels' && method === 'get') return json(200, { labels: W.labels });
    if (p === 'labels' && method === 'post') {
      if (W.labels.some((l) => l.name.toLowerCase() === body.name.toLowerCase())) return json(409, { error: 'exists' });
      const l = { id: 'Label_' + labelSeq++, name: body.name, type: 'user', color: body.color };
      W.labels.push(l); return json(200, l);
    }
    if (p.startsWith('labels/')) {
      const l = W.labels.find((x) => x.id === p.split('/')[1]); if (!l) return json(404, {});
      if (method === 'patch') { Object.assign(l, body); return json(200, l); }
      if (method === 'delete') {
        W.messages.forEach((m) => m.labelIds.delete(l.id));
        W.labels.splice(W.labels.indexOf(l), 1); return json(204, null);
      }
      return json(200, l);
    }
    if (p === 'messages' && method === 'get') {
      const q = u.searchParams.get('q') || '';
      if (/ OR newer_than/.test(q)) W.resortLists++;
      const all = W.messages.filter((m) => {
        if (m.labelIds.has('SPAM') || m.labelIds.has('TRASH')) return false;
        if (!u.searchParams.getAll('labelIds').every((l) => m.labelIds.has(l))) return false;
        return matchQuery(m, q);
      }).sort((a, b) => b.internalDate - a.internalDate);
      const max = Number(u.searchParams.get('maxResults') || 100), start = Number(u.searchParams.get('pageToken') || 0);
      return json(200, { messages: all.slice(start, start + max).map((m) => ({ id: m.id, threadId: m.threadId })),
        nextPageToken: start + max < all.length ? String(start + max) : undefined });
    }
    if (p === 'messages/batchModify') { body.ids.forEach((id) => W.modify(id, body.addLabelIds, body.removeLabelIds)); return json(204, null); }
    if (p === 'messages/send') {
      W.outbox.push(Buffer.from(body.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      return json(200, { id: 'sent1' });
    }
    if (p.startsWith('messages/') && method === 'get') {
      const id = p.split('/')[1];
      if (W.unreadable.has(id)) {
        W.unreadableHits[id] = (W.unreadableHits[id] || 0) + 1;
        return json(400, { error: { code: 400, message: 'Precondition check failed.', errors: [{ reason: 'failedPrecondition' }], status: 'FAILED_PRECONDITION' } });
      }
      const t = W.throttle;
      if (t.fail > 0) { t.fail--; t.hits++; return json(429, { error: { message: 'Too many concurrent requests for user' } }); }
      if (t.after !== null) {
        if (t.after <= 0) { t.hits++; return json(429, { error: { message: 'User-rate limit exceeded.  Retry after ' + new Date(Date.now() + 15 * 60000).toISOString() } }); }
        t.after--;
      }
      const m = W.byId(id); if (!m) return json(404, {});
      if (u.searchParams.get('format') === 'full') {
        W.bodyReads[id] = (W.bodyReads[id] || 0) + 1;
        const type = m.html ? 'text/html' : 'text/plain';
        return json(200, { payload: { mimeType: 'multipart/alternative', parts: [{ mimeType: type, body: { data: b64url(m.body) } }] } });
      }
      const want = u.searchParams.getAll('metadataHeaders');
      return json(200, { id: m.id, threadId: m.threadId, labelIds: [...m.labelIds], snippet: m.snippet, internalDate: m.internalDate,
        payload: { headers: Object.entries(m.headers).filter(([k]) => want.includes(k)).map(([name, value]) => ({ name, value })) } });
    }
    if (p === 'history') {
      const types = u.searchParams.getAll('historyTypes'), start = Number(u.searchParams.get('startHistoryId'));
      return json(200, { history: W.history.filter((h) => h.id > start && types.includes(h.type)) });
    }
    throw new Error('fake gmail: no route ' + method + ' ' + p);
  }
  function fetchOne(url, opts = {}) {
    if (W.dailyLimit) throw new Error('Service invoked too many times for one day: urlfetch.');
    W.calls++;
    if (url.startsWith('https://gmail.googleapis.com/')) return gmail(url, opts);
    W.web.push({ url, method: opts.method, payload: opts.payload }); // an unsubscribe link
    if (W.webDown && url.includes(W.webDown)) return json(503, {});
    return json(200, {});
  }

  const output = (text) => ({ text, setMimeType() { return this; }, getContent() { return this.text; } });
  const page = (html) => ({ html, setTitle() { return this; }, addMetaTag() { return this; }, getContent() { return this.html; } });
  const sb = {
    console,
    UrlFetchApp: { fetch: fetchOne, fetchAll: (rs) => rs.map((r) => fetchOne(r.url, r)) },
    ScriptApp: { getOAuthToken: () => 'token', getProjectTriggers: () => [], deleteTrigger: () => {},
      newTrigger: () => ({ timeBased: () => ({ everyMinutes: (n) => ({ create: () => { W.timerMinutes = n; } }) }) }) },
    Gmail: { Users: { getProfile: () => ({ emailAddress: ME, historyId: String(historyId) }) } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in W.props ? W.props[k] : null), setProperty: (k, v) => { W.props[k] = String(v); },
      setProperties: (o) => Object.entries(o).forEach(([k, v]) => { W.props[k] = String(v); }), deleteProperty: (k) => { delete W.props[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !W.lock.busy, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => (k in W.cache ? W.cache[k] : null),
      getAll: (keys) => Object.fromEntries(keys.filter((k) => k in W.cache).map((k) => [k, W.cache[k]])),
      put: (k, v) => { W.cache[k] = String(v); },
      putAll: (o) => Object.entries(o).forEach(([k, v]) => { W.cache[k] = String(v); }),
      remove: (k) => { delete W.cache[k]; } }) },
    Utilities: {
      sleep: () => {},
      base64DecodeWebSafe: (s) => [...Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')],
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      newBlob: (data) => ({ getDataAsString: () => Buffer.from(data).toString('utf8'), getBytes: () => [...Buffer.from(data)] })
    },
    Logger: { log: (...a) => console.log('  [log]', ...a) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: output },
    HtmlService: {
      createTemplateFromFile: (name) => {
        const src = fs.readFileSync(path.join(ROOT, 'apps-script', name + '.html'), 'utf8');
        const t = { evaluate: () => page(src.replace(/<\?!=\s*payload\s*\?>/g, () => t.payload)) };
        return t;
      }
    }
  };
  vm.createContext(sb);
  for (const f of ['Classifier.gs', 'Code.gs', 'WebApp.gs']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'apps-script', f), 'utf8'), sb, { filename: f });
  }
  W.sb = sb;
  W.json = (fresh) => JSON.parse(sb.doGet({ parameter: { format: 'json', fresh: fresh ? '1' : '0' } }).getContent());
  W.post = (body, type = 'application/json') => JSON.parse(sb.doPost({ postData: { type, contents: JSON.stringify(body) } }).getContent());
  W.rules = () => sb.getRules_();
  W.callsFor = (fn) => { const n = W.calls; const r = fn(); return { r, calls: W.calls - n }; };
  return W;
}

let fails = 0;
const check = (name, cond, extra) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${!cond && extra !== undefined ? '  → ' + extra : ''}`); if (!cond) fails++; };
const blk = (r, k) => r.blocks.find((b) => b.key === k);

// ===========================================================================
// 1. Updating a mailbox sorted by the first version (9 groups, stars)
// ===========================================================================
const W = makeWorld();
const v1 = {};
['Sorted', 'Sorted/People', 'Sorted/Applications', 'Sorted/Security', 'Sorted/Codes', 'Sorted/Google',
  'Sorted/Job alerts', 'Sorted/Money', 'Sorted/Shopping', 'Sorted/Updates'].forEach((n) => { v1[n.split('/')[1] || 'parent'] = W.label(n); });
const was = (name, more = []) => [v1[name]].concat(more);
const ONE_CLICK = { 'List-Unsubscribe': '<https://deals.example/unsub?u=9>, <mailto:leave@deals.example>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };

const ids = {
  interview: W.add('Example Video <noreply@careers.examplevideo.com>', 'Example Video: Confirmation of your interview',
    { age: 2 * H, labels: IMP.concat(was('Updates')), headers: LIST, snippet: "Hi Alex, I'm happy to confirm your video interview with Example Video!" }),
  takeHome: W.add('Manon Moss <manon.moss@northwind.example>', 'Take Home Test from Northwind',
    { age: 12 * D, labels: UPD.concat(was('Updates')), headers: LIST, snippet: 'Hi Alex, please complete the following take home test' }),
  survey: W.add('Example Video <noreply@careers.examplevideo.com>', 'Candidate Interview Experience Survey',
    { age: 3 * H, labels: IMP.concat(was('Applications', ['STARRED'])), snippet: 'Thank you for taking the time to interview with us' }),
  careersAlert: W.add('No Reply-Acme Careers <noreply@careersatacme.example>', "NEW Job Alert! Don't miss out.",
    { age: 5 * H, labels: UPD.concat(was('Applications', ['STARRED'])), headers: LIST, snippet: 'We have some new opportunities that might interest you.' }),
  payPromo: W.add('PayCo <no-reply@send.payco.example>', 'Invite your payees. Unlock better rates.',
    { age: 6 * H, labels: PROMO.concat(was('Applications', ['STARRED'])), headers: LIST }),
  ack: W.add('Nova Hiring <no-reply@ashbyhq.com>', 'Thank you for applying to Nova',
    { age: 26 * H, labels: ['INBOX', 'UNREAD'].concat(was('Applications', ['STARRED'])), snippet: 'Thanks a lot for applying for the Applied AI Engineer role' }),
  reject: W.add('Acme_Workday <acme@myworkday.com>', 'Your job application with Acme',
    { age: 30 * H, labels: IMP.concat(was('Applications', ['STARRED'])), snippet: 'Unfortunately, on this occasion we are not able to take your application further' }),
  friend: W.add('Sam Lee <sam.lee@gmail.com>', 'Trip photos', { age: 50 * MIN, labels: PRIMARY.concat(was('People', ['STARRED'])) }),
  agenda: W.add('Google Calendar <calendar-notification@google.com>', 'Daily agenda for Alex Doe', { age: 7 * H, labels: UPD.concat(was('Google')) }),
  docComment: W.add('Ann L (Google Docs) <comments-noreply@docs.google.com>', 'Document comment', { age: 8 * H, labels: UPD.concat(was('Google')) }),
  dataShare: W.add('Google <noreply-accounts@google.com>', 'You shared some Google Account data with accountstore.example', { age: 9 * H, labels: UPD.concat(was('Security')) }),
  alert: W.add('Google <no-reply@accounts.google.com>', 'Security alert', { age: 40 * MIN, labels: UPD.concat(was('Security')), snippet: 'A new sign-in on Windows' }),
  created: W.add('Account Store <no-reply@accountstore.example>', 'Your account has been created', { age: 1 * H, labels: ['INBOX', 'UNREAD'].concat(was('Security')) }),
  jobs: W.add('Totaljobs <jobalerts@totaljobs.com>', 'We found 10 new job matches for you', { age: 4 * H, labels: UPD.concat(was('Job alerts')), headers: LIST }),
  ride: W.add('Ride Receipts <noreply@rides.example>', 'Your Monday evening trip with Rides', { age: 2 * H, labels: UPD.concat(was('Updates')), headers: LIST }),
  parcel: W.add('Evri <do-not-reply@evri.com>', 'Your parcel is on its way', { age: 4 * D, labels: UPD.concat(was('Shopping')) }),
  statement: W.add('Bank <statements@email.mybank.co.uk>', 'Your statement is ready', { age: 1 * H, labels: UPD.concat(was('Money')) }),
  code: W.add('Northwind Labs <no-reply@northwindlabs.com>', 'Your login code',
    { age: 3 * MIN, labels: UPD.concat(was('Codes')), snippet: 'Use the following code to sign in: 48291305' }),
  codeInBody: W.add('Fable Studio <no-reply@fable.example>', 'Sign-in code for Fable Studio', { age: 5 * MIN, labels: UPD.concat(was('Codes')),
    snippet: 'Hi Alex, someone is trying to sign in to your account.', html: true,
    body: '<html><body><p>Hi Alex,</p><p>Your verification code is</p><h1 style="letter-spacing:4px">731902</h1><p>It expires in 10 minutes. Sent 12:45, 13 Nov 2026.</p></body></html>' }),
  codeOld: W.add('Northwind Labs <no-reply@northwindlabs.com>', 'Your login code', { age: 2 * H, labels: UPD.concat(was('Codes')) }),
  newsletter: W.add('Promptly AI <hello@promptly.example>', "Alex, there's a new project waiting for you", { age: 50 * MIN, labels: UPD.concat(was('Updates')), headers: LIST }),
  shopNews: W.add('Shop <news@shop.example>', 'Weekend sale', { age: 3 * H, labels: PROMO.concat(was('Shopping')),
    headers: { 'List-Unsubscribe': '<mailto:leave@shop.example?subject=unsubscribe%20me>' } }),
  clubNews: W.add('Club <hello@club.example>', 'Members news', { age: 4 * H, labels: UPD.concat(was('Updates')),
    headers: { 'List-Unsubscribe': '<https://club.example/unsub?u=3>' } }),
  digest: W.add('Tom via LinkedIn <messaging-digest-noreply@linkedin.com>', 'Tom just messaged you', { age: 6 * H, labels: UPD.concat(was('People')), headers: LIST }),
  inmail: W.add('Aria Moore <hit-reply@linkedin.com>', 'Opportunity for a quant role', { age: 9 * H, labels: UPD.concat(was('Updates')) }),
  coach: W.add('Career Coach <hello@coachly.example>', 'Notes from our call', { age: 5 * H, labels: ['INBOX', 'UNREAD'].concat(was('Updates')), headers: LIST }),
  oldFriend: W.add('Jo Park <jo.park@gmail.com>', 'Holiday photos', { age: 45 * D, labels: PRIMARY.concat(was('People')) }),
  oldJob: W.add('Indeed <alert@indeed.com>', 'Developer @ Example Ltd', { age: 40 * D, labels: ['INBOX', 'UNREAD'].concat(was('Job alerts')) }),
  starredJob: W.add('Totaljobs <jobalerts@totaljobs.com>', 'Saved search: 3 new jobs', { age: 3 * H, labels: UPD.concat(was('Job alerts', ['STARRED'])), headers: LIST }),
  archivedOld: W.add('Indeed <alert@indeed.com>', 'Old alert', { age: 200 * D, labels: was('Job alerts') }),
  mySent: W.add(`Alex Doe <${ME}>`, 'Re: the analyst role', { age: 20 * D, labels: ['SENT'], headers: { To: 'Rita Recruiter <rita@talentco.example>' } })
};
// A year of shop mail the first version filed under Updates.
const deals = Array.from({ length: 250 }, (_, i) => W.add('Daily Deals <deals@deals.example>', 'Deal #' + i,
  { age: (i + 1) * H + 7 * MIN, labels: PROMO.concat(was('Updates')), headers: ONE_CLICK }));

Object.assign(W.props, {
  ME, AUTO_CLEAN: 'off', HISTORY_ID: '1000', LAST_SYNC: String(NOW - 5 * MIN),
  LABELS: JSON.stringify({ people: v1.People, apply: v1.Applications, security: v1.Security, codes: v1.Codes, google: v1.Google,
    jobs: v1['Job alerts'], money: v1.Money, shopping: v1.Shopping, updates: v1.Updates }),
  RULES_N: '1',
  // Its "updates" group was the one for everything else; the new Updates is for records.
  RULES_0: JSON.stringify([{ pattern: 'friend.co', bundle: 'apply', source: 'learned' }, { pattern: 'deals@deals.example', bundle: 'updates', source: 'learned' }]),
  APPLY_DOMAINS: JSON.stringify([{ d: 'northwind.example', at: NOW }])
});

console.log('\n== update from the first version (the timer runs the new code first)');
const realTimeLeft = W.sb.timeLeft_;
W.sb.timeLeft_ = (c) => (W.resortLists >= 2 ? (c.outOfTime = true, false) : realTimeLeft(c)); // the run ends after one re-sort page
const first = W.sb.sync();
W.sb.timeLeft_ = realTimeLeft;
const sortedLabels = W.labels.filter((l) => l.name.startsWith('Sorted')).map((l) => l.name).sort();
check('labels are now People, Codes, Accounts, Updates, Noise', sortedLabels.join() === 'Sorted,Sorted/Accounts,Sorted/Codes,Sorted/Noise,Sorted/People,Sorted/Updates', sortedLabels.join());
check('old Updates label became Noise, Security became Accounts (same labels, renamed)',
  W.L('Sorted/Noise') === v1.Updates && W.L('Sorted/Accounts') === v1.Security);
check('renamed labels get the new colours', (W.labels.find((l) => l.name === 'Sorted/Noise').color || {}).backgroundColor === '#cccccc');
check('the run says it updated and has more to do', first.migrated === true && first.remaining === true, JSON.stringify(first));
const state = JSON.parse(W.props.RESORT_STATE || '{}');
check('re-sort progress is saved between runs', state.done === 200 && state.before > 0, W.props.RESORT_STATE);
check('newest mail is re-sorted first (interview → People)', W.group(ids.interview) === 'Sorted/People', W.group(ids.interview));
check('older mail waits for the next run', W.group(ids.takeHome) === 'Sorted/Noise', W.group(ids.takeHome));
check('stars the old version added are remembered (5)', JSON.parse(W.props.SCRIPT_STARS_0 || '[]').length === 5, W.props.SCRIPT_STARS_0);
check('what the first version learned by itself is dropped', W.rules().length === 0, JSON.stringify(W.rules()));
check('"companies you applied to" list is gone', !('APPLY_DOMAINS' in W.props));
const second = W.sb.sync();
check('next run finishes the re-sort', !W.props.RESORT_STATE && !second.remaining && !second.migrated, JSON.stringify(second));
check('nothing was learned from the update itself', W.rules().length === 0 && first.learned === 0 && second.learned === 0, JSON.stringify(W.rules()));

const expect = {
  'Sorted/People': ['interview', 'takeHome', 'friend', 'docComment', 'inmail', 'oldFriend'],
  'Sorted/Codes': ['code', 'codeInBody', 'codeOld'],
  'Sorted/Accounts': ['alert'],
  'Sorted/Updates': ['ack', 'reject', 'created', 'ride', 'parcel', 'statement'],
  'Sorted/Noise': ['survey', 'careersAlert', 'payPromo', 'agenda', 'dataShare', 'jobs', 'newsletter', 'shopNews', 'clubNews',
    'digest', 'coach', 'oldJob', 'starredJob', 'archivedOld']
};
for (const [g, keys] of Object.entries(expect)) {
  const wrong = keys.filter((k) => W.group(ids[k]) !== g);
  check(`${g.slice(7)}: ${keys.join(', ')}`, !wrong.length, wrong.map((k) => k + '=' + W.group(ids[k])).join(' '));
}
check('250 shop mails → Noise', deals.every((id) => W.group(id) === 'Sorted/Noise'));
check('your own sent mail untouched', W.group(ids.mySent) === undefined);
check('no star added, none removed yet', W.has(ids.friend, 'STARRED') && W.has(ids.ack, 'STARRED') && !W.has(ids.interview, 'STARRED'));

const again = W.sb.setup();
check('setup after the update: no second update, timer every 5 minutes', W.timerMinutes === 5 && W.props.SCHEMA === '2');

console.log('\n== stars the first version added');
const dry = W.post({ action: 'unstar', dryRun: true });
check('counts them first (5)', dry.ok && dry.count === 5, JSON.stringify(dry));
const un = W.post({ action: 'unstar' });
check('removes them', un.ok && un.count === 5 && ['survey', 'careersAlert', 'payPromo', 'ack', 'reject'].every((k) => !W.has(ids[k], 'STARRED')), JSON.stringify(un));
check('your own stars stay', W.has(ids.friend, 'STARRED') && W.has(ids.starredJob, 'STARRED'));
check('nothing left to remove', W.post({ action: 'unstar', dryRun: true }).count === 0);

console.log('\n== blocks for the Chrome extension');
const res = W.json(true);
const inBlock = (r, k, id) => blk(r, k).items.some((it) => it.th === W.byId(id).threadId);
const item = (r, k, id) => blk(r, k).items.find((it) => it.th === W.byId(id).threadId);
check('4 blocks in order: People, Codes, Accounts, Updates', res.ok && res.blocks.map((b) => b.title).join() === 'People,Codes,Accounts,Updates', JSON.stringify(res).slice(0, 300));
check('says whose mail it is, with settings', res.me === ME && res.settings.autoClean === false && res.settings.lastSync > 0, JSON.stringify(res.settings));
check('People: interview, take-home test, friend, doc comment, InMail',
  ['interview', 'takeHome', 'friend', 'docComment', 'inmail'].every((k) => inBlock(res, 'people', ids[k])));
check('Codes: code from the preview text', item(res, 'codes', ids.code).code === '48291305', item(res, 'codes', ids.code).code);
check('Codes: code read from the mail body', item(res, 'codes', ids.codeInBody).code === '731902', item(res, 'codes', ids.codeInBody).code);
check('Accounts: only the real security alert', blk(res, 'account').items.length === 1 && inBlock(res, 'account', ids.alert));
check('Updates: receipts, parcel, statement, application replies',
  ['ack', 'reject', 'created', 'ride', 'parcel', 'statement'].every((k) => inBlock(res, 'updates', ids[k])));
const noiseKeys = ['survey', 'careersAlert', 'payPromo', 'agenda', 'dataShare', 'jobs', 'newsletter', 'digest', 'coach'];
check('no noise in any block', !res.blocks.some((b) => b.items.some((it) => noiseKeys.some((k) => it.th === W.byId(ids[k]).threadId) || /^Deal #/.test(it.subj))));
check('newest first in each block', res.blocks.every((b) => b.items.every((it, i) => !i || b.items[i - 1].ts >= it.ts)));
check('unread counted', blk(res, 'people').unread >= 5, blk(res, 'people').unread);
check('block search opens its label', blk(res, 'people').search === 'in:inbox label:sorted-people', blk(res, 'people').search);
const top = res.noise.senders[0] || {};
check('noise summary: this week by sender, biggest first', res.noise.total >= 160 && top.email === 'deals@deals.example' && top.count >= 160 && top.canUnsubscribe,
  JSON.stringify(res.noise).slice(0, 300));
check('noise summary knows how much noise sits in the inbox', res.noise.inInbox >= 30, res.noise.inInbox);
const cached = W.callsFor(() => W.json(false));
check('a second call within 30 seconds comes from the cache', cached.calls === 0, cached.calls);
const fast = W.callsFor(() => W.json(true));
check('a refresh with no new mail only lists ids (≤ 10 Gmail calls, no body reads)', fast.calls <= 10 && fast.r.ok, fast.calls);
console.log(`  (refresh: ${fast.calls} Gmail calls)`);

console.log('\n== new mail shows up on the next refresh, sorted right away');
const lee = W.add('Lee Wong <lee.wong@gmail.com>', 'See you tomorrow', { age: 30 * SEC, labels: PRIMARY });
const flash = W.add('Daily Deals <deals@deals.example>', 'Flash sale', { age: 20 * SEC, labels: PROMO, headers: ONE_CLICK });
const res2 = W.json(true);
check('a person → People block at once', inBlock(res2, 'people', lee) && blk(res2, 'people').items[0].th === W.byId(lee).threadId);
check('and labelled in Gmail at once', W.group(lee) === 'Sorted/People' && W.group(flash) === 'Sorted/Noise', W.group(lee) + ' ' + W.group(flash));
check('noise is counted, not shown', res2.noise.total === res.noise.total + 1 && !res2.blocks.some((b) => inBlock(res2, b.key, flash)), res2.noise.total);
W.lock.busy = true;
const mai = W.add('Mai Do <mai.do@gmail.com>', 'Hello', { age: 10 * SEC, labels: PRIMARY });
const res3 = W.json(true);
W.lock.busy = false;
check('while the timer runs: shown in the right block, labelled by the timer later', inBlock(res3, 'people', mai) && W.group(mai) === undefined);
const s4 = W.sb.sync();
check('timer labels it; nothing learned from labels the script set', W.group(mai) === 'Sorted/People' && s4.learned === 0, JSON.stringify(s4));

console.log('\n== people you write to');
check('addresses you sent mail to are known', JSON.parse(W.props.SENT_TO_0 || '[]').includes('rita@talentco.example'), W.props.SENT_TO_0);
const rita = W.add('Rita from TalentCo <rita@talentco.example>', 'Following up', { age: 1 * MIN, labels: UPD, headers: LIST });
W.sb.sync();
check('their mail → People even when it looks automated', W.group(rita) === 'Sorted/People', W.group(rita));

console.log('\n== you move a mail in Gmail (Noise → People)');
W.modify(ids.coach, [W.L('Sorted/People')], [W.L('Sorted/Noise')]);
const s5 = W.sb.sync();
check('learned from the move', s5.learned === 1 && W.rules().some((r) => r.pattern === 'hello@coachly.example' && r.bundle === 'people'), JSON.stringify(s5));
const coach2 = W.add('Career Coach <hello@coachly.example>', 'Next session', { age: 1 * MIN, headers: LIST });
W.sb.sync();
check('next mail from that sender → People', W.group(coach2) === 'Sorted/People', W.group(coach2));

console.log('\n== "Move to" from the extension');
const mv = W.post({ action: 'move', email: 'hello@promptly.example', to: 'people' });
check('moves the sender and remembers it', mv.ok && mv.moved === 1 && W.group(ids.newsletter) === 'Sorted/People' &&
  W.rules()[0].pattern === 'hello@promptly.example' && W.rules()[0].source === 'you', JSON.stringify(mv));
check('it leaves the noise summary', !W.json(true).noise.senders.some((s) => s.email === 'hello@promptly.example'));
check('a bad address is refused', W.post({ action: 'move', email: 'not an email', to: 'people' }).ok === false);
check('an unknown group is refused', W.post({ action: 'move', email: 'a@b.example', to: 'jobs' }).ok === false);

console.log('\n== unsubscribe');
const u1 = W.post({ action: 'unsubscribe', email: 'deals@deals.example' });
const hit = W.web[W.web.length - 1] || {};
check('one-click link: posted for you', u1.ok && u1.how === 'one-click' && hit.url === 'https://deals.example/unsub?u=9' &&
  /post/i.test(hit.method) && hit.payload === 'List-Unsubscribe=One-Click', JSON.stringify(u1) + ' ' + JSON.stringify(hit));
check('shown as unsubscribed in the summary', W.json(true).noise.senders.find((s) => s.email === 'deals@deals.example').unsubscribed === true);
const u2 = W.post({ action: 'unsubscribe', email: 'news@shop.example' });
check('email-only: an unsubscribe email is sent for you', u2.ok && u2.how === 'email' && W.outbox.length === 1 &&
  /^To: leave@shop\.example/m.test(W.outbox[0]) && /^Subject: unsubscribe me/m.test(W.outbox[0]), JSON.stringify(u2) + ' ' + W.outbox[0]);
const webBefore = W.web.length;
const u3 = W.post({ action: 'unsubscribe', email: 'hello@club.example' });
check('page-only: the page is returned for you to open', u3.ok && u3.how === 'link' && u3.url === 'https://club.example/unsub?u=3' && W.web.length === webBefore, JSON.stringify(u3));
W.add('Promo <promo@both.example>', 'This week only', { age: 3 * H, labels: PROMO,
  headers: { 'List-Unsubscribe': '<https://both.example/u?x=1>, <mailto:stop@both.example>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
W.webDown = 'both.example';
const u4 = W.post({ action: 'unsubscribe', email: 'promo@both.example' });
W.webDown = null;
check('one-click refused by their site: falls back to the unsubscribe email', u4.ok && u4.how === 'email' && W.outbox.length === 2 &&
  /^To: stop@both\.example/m.test(W.outbox[1]), JSON.stringify(u4));
check('no link: says so', /does not offer/.test(W.post({ action: 'unsubscribe', email: 'calendar-notification@google.com' }).error || ''));
check('the sender stays in Noise from now on', W.rules().some((r) => r.pattern === 'news@shop.example' && r.bundle === 'noise'));

console.log('\n== auto-clean (switched on from the extension settings)');
check('a plain form post is refused', W.post({ action: 'settings', autoClean: true }, 'text/plain').ok === false && W.props.AUTO_CLEAN === 'off');
const pre = W.post({ action: 'cleanPreview' });
check('preview counts what would leave the inbox', pre.ok && pre.clean.count > 200 && pre.clean.groups.codes === 1 && pre.clean.groups.updates === 1 &&
  pre.clean.groups.noise === pre.clean.count - 2, JSON.stringify(pre));
W.props.RESORT_STATE = JSON.stringify({ q: 'in:inbox -in:sent', before: 0, done: 0 }); // as right after an update
const on = W.post({ action: 'settings', autoClean: true });
check('turned on while re-sorting: waits, cleans nothing yet', on.ok && on.settings.autoClean && on.cleaned === 0 && on.settings.resorting === 0 && W.has(ids.jobs, 'INBOX'), JSON.stringify(on));
const c1 = W.sb.sync();
const c2 = W.sb.sync();
check('cleans once the re-sort is done', c1.cleaned === 0 && c2.cleaned === pre.clean.count, c1.cleaned + ' / ' + c2.cleaned + ' / ' + pre.clean.count);
check('noise left the inbox, still unread', !W.has(ids.jobs, 'INBOX') && W.has(ids.jobs, 'UNREAD') && deals.every((id) => !W.has(id, 'INBOX')));
check('People, Accounts and starred mail stay', ['interview', 'friend', 'alert', 'oldFriend', 'starredJob'].every((k) => W.has(ids[k], 'INBOX')));
check('fresh code stays, the 2-hour-old one is cleaned and read', W.has(ids.code, 'INBOX') && !W.has(ids.codeOld, 'INBOX') && !W.has(ids.codeOld, 'UNREAD'));
check('Updates wait 3 days (statement stays, 4-day-old parcel leaves)', W.has(ids.statement, 'INBOX') && !W.has(ids.parcel, 'INBOX'));
check('nothing deleted', W.messages.every((m) => !m.labelIds.has('TRASH')));
const promo2 = W.add('Shop Two <news@shop2.example>', 'Big sale', { age: 5 * SEC, labels: PROMO, headers: LIST });
W.json(true);
check('new noise leaves the inbox as soon as the blocks see it', W.group(promo2) === 'Sorted/Noise' && !W.has(promo2, 'INBOX'));
W.post({ action: 'move', email: 'hit-reply@linkedin.com', to: 'noise' });
check('"Move to Noise" archives that sender right away', !W.has(ids.inmail, 'INBOX'));
W.post({ action: 'move', email: 'hit-reply@linkedin.com', to: 'people' });
check('"Move to People" brings its recent mail back to the inbox', W.has(ids.inmail, 'INBOX') && W.group(ids.inmail) === 'Sorted/People');
const off = W.post({ action: 'settings', autoClean: false });
check('turning off', off.ok && off.settings.autoClean === false && W.props.AUTO_CLEAN === 'off');

console.log('\n== phone page');
const html = W.sb.doGet({ parameter: {} }).getContent();
check('page is HTML with the data inside', /<html/i.test(html) && html.includes('"me":"' + ME + '"') && !/<\?/.test(html));
check('data cannot break out of the script tag', !/<\/script>[^]*"blocks"/.test(html.split('var PAYLOAD = ')[1].split('</script>')[0]));
check('page can refresh itself', W.sb.blocksForPage(true).ok === true);

console.log('\n== code finder');
const code = (s, snip) => W.sb.otpCode_(s, snip);
check('"Your code is G-123456"', code('Sign in', 'Your code is G-123456. Do not share it.') === 'G-123456');
check('"482913 is your code" in the subject', code('482913 is your Instagram code', '') === '482913');
check('skips a year and a time', W.sb.codeNearKeyword_('Your code, sent 2026 at 12:45: 553311') === '553311');
check('no code, no guess', code('Your order has shipped', 'Order 2026 is on its way') === '');
check('each code mail body is read once, however often the blocks refresh', Object.keys(W.bodyReads).length === 2 &&
  Object.values(W.bodyReads).every((n) => n === 1), JSON.stringify(W.bodyReads));

console.log('\n== Gmail says "slow down"');
W.sb.sync();
const SHOP = ['Style', 'Food', 'City', 'Travel', 'Tech', 'Home', 'Garden', 'Book', 'Pet', 'Sport'];
const shopName = (i) => SHOP[i % 10] + ' ' + ['Weekly', 'Box', 'Market'][Math.floor(i / 10)];
const burst = Array.from({ length: 30 }, (_, i) => W.add(shopName(i) + ' <news@shop' + i + '.example>', 'Sale ' + i, { age: (i + 1) * MIN, headers: LIST }));
let slow, threw = null;
W.throttle.after = 12;
try { slow = W.sb.sync(); } catch (e) { threw = e; }
check('a long pause from Gmail does not crash the run', !threw, threw && threw.message);
check('what was done is kept and reported as unfinished', slow && slow.slowedDown && slow.remaining && slow.sorted === 10, JSON.stringify(slow));
W.throttle.after = null;
const resumed = W.sb.sync();
check('next run finishes the rest', burst.every((id) => W.group(id) === 'Sorted/Noise') && !resumed.slowedDown, JSON.stringify(resumed));
const burst2 = Array.from({ length: 5 }, (_, i) => W.add(['Running', 'Film', 'Chess', 'Wine', 'Garden'][i] + ' Club <hi@club' + i + '.example>', 'News ' + i, { age: (i + 1) * MIN, headers: LIST }));
W.throttle.fail = 3; W.throttle.hits = 0;
const brief = W.sb.sync();
check('a short "slow down" is waited out in the same run', W.throttle.hits === 3 && burst2.every((id) => W.group(id)) && !brief.slowedDown, JSON.stringify(brief));
W.add('Mo Ade <mo.ade@gmail.com>', 'Hi', { age: 1 * SEC, labels: PRIMARY });
W.throttle.after = 0;
const slowJson = W.json(true);
W.throttle.after = null;
check('extension gets a readable message instead of a crash', slowJson.ok === false && /slow down/.test(slowJson.error), JSON.stringify(slowJson));

console.log("\n== Google's daily limit for the script is used up");
const late = W.add('Deal Finder <news@dealfinder.example>', 'Deal', { age: 1 * MIN, headers: LIST });
W.dailyLimit = true;
let dayRun = null, dayErr = null;
try { dayRun = W.sb.sync(); } catch (e) { dayErr = e; }
check('the timer run pauses instead of failing (no failure emails from Google)', !dayErr && dayRun.slowedDown && dayRun.remaining,
  dayErr ? dayErr.message : JSON.stringify(dayRun));
const dayJson = W.json(true);
check('extension gets a plain message', dayJson.ok === false && /daily limit/.test(dayJson.error), JSON.stringify(dayJson));
W.dailyLimit = false;
W.sb.sync();
check('sorting carries on once the limit resets', W.group(late) === 'Sorted/Noise', W.group(late));

console.log('\n== Gmail refuses to open one old mail ("Precondition check failed")');
const odd = W.add('Old System <legacy@old.example>', 'Archived thing', { age: 400 * D });
const fine = [W.add('Kim Ha <kim.ha@gmail.com>', 'Hello', { age: 2 * MIN, labels: PRIMARY }),
  W.add('Shop X <news@shopx.example>', 'Deal', { age: 3 * MIN, headers: LIST })];
W.unreadable.add(odd);
let oddErr = null;
try { W.sb.sync(); } catch (e) { oddErr = e; }
check('run does not stop on that mail', !oddErr, oddErr && oddErr.message);
check('the other new mail is sorted', fine.every((id) => W.group(id)), fine.map(W.group).join());
W.sb.sync();
check('that mail is not asked for again on the next run', W.unreadableHits[odd] === 1, W.unreadableHits[odd]);
check('blocks still load', W.json(true).ok === true);
const idle = W.callsFor(() => W.sb.sync());
check('idle run sorts nothing', idle.r.sorted === 0 && idle.r.learned === 0, JSON.stringify(idle.r));
console.log(`  (idle timer run: ${idle.calls} Gmail calls)`);

// ===========================================================================
// 2. A new install
// ===========================================================================
console.log('\n== new install');
const N = makeWorld();
N.add(`Alex Doe <${ME}>`, 'Hello', { age: 3 * D, labels: ['SENT'], headers: { To: 'pat@agency.example' } });
const n1 = N.add('Pat <pat@agency.example>', 'Re: Hello', { age: 2 * D, labels: UPD, headers: LIST });
const n2 = N.add('Ollama <hello@ollama.example>', 'New model available', { age: 1 * D, labels: UPD, headers: LIST });
const n3 = N.add('Evri <do-not-reply@evri.com>', 'Your parcel is on its way', { age: 1 * D, labels: UPD });
N.sb.setup();
const nLabels = N.labels.filter((l) => l.name.startsWith('Sorted')).map((l) => l.name).sort().join();
check('creates the 5 labels', nLabels === 'Sorted,Sorted/Accounts,Sorted/Codes,Sorted/Noise,Sorted/People,Sorted/Updates', nLabels);
check('no update step, no re-sort', N.props.SCHEMA === '2' && N.props.RULES_REV === N.sb.RULES_REV && !N.props.RESORT_STATE && !N.props.SCRIPT_STARS_N);
check('sorts mail: someone you wrote to, a newsletter, a parcel',
  N.group(n1) === 'Sorted/People' && N.group(n2) === 'Sorted/Noise' && N.group(n3) === 'Sorted/Updates', [n1, n2, n3].map(N.group).join());
const nres = N.json(true);
check('blocks load, noise summary included', nres.ok && nres.blocks.length === 4 && nres.noise.total === 1, JSON.stringify(nres).slice(0, 200));

console.log('\n== update from the first version (the web app runs the new code first)');
const V = makeWorld();
['Sorted', 'Sorted/Applications', 'Sorted/Updates'].forEach((n) => V.label(n));
const sale = V.add('Daily Deals <deals@deals.example>', 'Big sale', { age: 1 * MIN, labels: PROMO, headers: LIST });
Object.assign(V.props, { ME, HISTORY_ID: '1000', LAST_SYNC: String(NOW - 5 * MIN), RULES_N: '1',
  RULES_0: JSON.stringify([{ pattern: 'deals@deals.example', bundle: 'updates', source: 'learned' }]) });
const vres = V.json(true);
check('labels are updated first, and new mail does not follow old lessons', vres.ok && V.props.SCHEMA === '2' && V.group(sale) === 'Sorted/Noise',
  V.group(sale) + ' ' + JSON.stringify(vres).slice(0, 200));

// ===========================================================================
// 3. The sorting rules change while a bigger re-sort is still running
// ===========================================================================
console.log('\n== the sorting rules change');
const R = makeWorld();
['Sorted', 'Sorted/People', 'Sorted/Codes', 'Sorted/Accounts', 'Sorted/Updates', 'Sorted/Noise'].forEach((n) => R.label(n));
const inGroup = (name, more = UPD) => more.concat(R.L('Sorted/' + name));
const receipt = (age) => R.add('Print Shop <noreply@printshop.example>', 'Confirmation of Order', { age, labels: inGroup('Noise') }); // where the old rules put it
const r = {
  recent: receipt(2 * D), doneAlready: receipt(40 * D), stillWaiting: receipt(50 * D),
  promo: R.add('Audio Shop <newsletter@audio.example>', 'Up to 40% off', { age: 17 * D, labels: inGroup('Updates', PROMO), headers: LIST }),
  club: R.add('Club <hello@club.example>', 'Members news', { age: 3 * D, labels: inGroup('People'), headers: LIST })
};
Object.assign(R.props, {
  ME, SCHEMA: '2', AUTO_CLEAN: 'off', HISTORY_ID: '1000', LAST_SYNC: String(NOW - 5 * MIN), RULES_N: '1',
  RULES_0: JSON.stringify([{ pattern: 'newsletter@audio.example', bundle: 'updates', source: 'learned' }, { pattern: 'hello@club.example', bundle: 'people', source: 'you' }]),
  RESORT_STATE: JSON.stringify({ q: '(in:inbox OR newer_than:60d) -in:sent -in:drafts -in:chats -from:me', before: Math.floor((NOW - 45 * D) / 1000), done: 900 })
});
const payment = R.add('Mobile <noreply@mobile.example>', 'Thanks for your payment', { age: 3 * MIN, labels: UPD });
R.modify(payment, [R.L('Sorted/Noise')]); // labelled by the old rules just before the update
const movedByOld = R.add('Cloud <noreply@cloud.example>', 'Purchase confirmed', { age: 6 * D, labels: inGroup('Updates') });
R.modify(movedByOld, [R.L('Sorted/Noise')], [R.L('Sorted/Updates')]); // moved by them in a run that stopped half way
const r1 = R.sb.sync();
check('recent mail follows the new rules', [r.recent, payment, movedByOld].every((id) => R.group(id) === 'Sorted/Updates'), [r.recent, payment, movedByOld].map(R.group).join());
check('wrong lessons of the first version are gone, senders you moved stay', R.group(r.promo) === 'Sorted/Noise' && R.group(r.club) === 'Sorted/People' &&
  R.rules().map((x) => x.pattern).join() === 'hello@club.example', JSON.stringify(R.rules()));
check('the bigger re-sort carries on where it was', R.group(r.stillWaiting) === 'Sorted/Updates' && R.group(r.doneAlready) === 'Sorted/Noise' && !R.props.RESORT_STATE,
  [R.group(r.stillWaiting), R.group(r.doneAlready), R.props.RESORT_STATE].join());
check('labels from the old rules are not taken for moves of yours', r1.learned === 0, JSON.stringify(r1));
const r2 = R.callsFor(() => R.sb.sync());
check('this happens once', r2.r.sorted === 0 && !r2.r.remaining && r2.calls <= 6, JSON.stringify(r2));

console.log('\n== only your moves teach it');
const stale = R.add('Print Shop <noreply@printshop.example>', 'Confirmation of Order', { age: 1 * MIN, labels: UPD });
R.modify(stale, [R.L('Sorted/Noise')]); // a web app that still runs the old rules labels new mail
check('the first label on a new mail teaches nothing', R.sb.sync().learned === 0 && R.rules().length === 1, JSON.stringify(R.rules()));
R.modify(r.promo, [R.L('Sorted/Updates')], ['INBOX']); // "Move to" from the inbox leaves the old Sorted label on
check('a move that leaves the old label on counts, and the old label goes', R.sb.sync().learned === 1 && R.group(r.promo) === 'Sorted/Updates', R.group(r.promo));
R.props.RULES_REV = 'an older one';
R.sb.sync();
check('the next change of the rules keeps what you taught it', R.rules().length === 2 && R.group(r.promo) === 'Sorted/Updates' && R.props.RULES_REV === R.sb.RULES_REV, JSON.stringify(R.rules()));

console.log(`\n${fails ? fails + ' FAILED' : 'all passed'}  (${W.calls + N.calls + V.calls + R.calls} fake Gmail calls)`);

if (process.argv.includes('--preview')) {
  const out = path.join(ROOT, 'preview');
  fs.mkdirSync(out, { recursive: true });
  W.json(true); // the phone page shows the newest data
  // Apps Script adds the viewport tag itself (addMetaTag); the local copy needs it in the page.
  const phone = W.sb.doGet({ parameter: {} }).getContent()
    .replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
  fs.writeFileSync(path.join(out, 'phone.html'), phone);
  console.log('phone preview written to preview/phone.html');
}
process.exit(fails ? 1 : 0);
