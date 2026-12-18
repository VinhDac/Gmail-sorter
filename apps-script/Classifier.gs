/**
 * Inbox sorter — classification rules.
 *
 * Mail is sorted by what you need to do with it, not by who sent it:
 *   People    someone wrote to you, or the next step in something you started
 *   Codes     one-time codes and sign-in links
 *   Accounts  real security alerts
 *   Updates   receipts, tickets, deliveries, statements, application receipts
 *   Noise     promotions, newsletters, job alerts, social notifications
 *
 * The strongest signals come first: your own corrections, the people you write
 * to, then Gmail's own filing (Promotions, Social, Important), and only then
 * patterns in the subject and preview.
 *
 * Pure logic, no Apps Script services, so it can be unit-tested with Node
 * (see test/classifier.test.js).
 */

// Raise this after changing the rules: mail from the last month is then sorted again by itself, once.
var RULES_REV = '2026-12-18';

// Order = order of the blocks.
// keep  = always stays in the inbox.
// clean = with auto-clean on, leaves the inbox after N hours (0 = right away); markRead also marks it read.
var BUNDLES = [
  { key: 'people',  name: 'People',   label: 'Sorted/People',   keep: true,
    hint: 'People, and the next step in things you started', color: { bg: '#16a766', text: '#ffffff' } },
  { key: 'codes',   name: 'Codes',    label: 'Sorted/Codes',    clean: { afterHours: 0.5, markRead: true },
    hint: 'One-time codes and sign-in links', color: { bg: '#999999', text: '#ffffff' } },
  { key: 'account', name: 'Accounts', label: 'Sorted/Accounts', keep: true,
    hint: 'New sign-ins, password changes, apps given access', color: { bg: '#fb4c2f', text: '#ffffff' } },
  { key: 'updates', name: 'Updates',  label: 'Sorted/Updates',  clean: { afterHours: 72 },
    hint: 'Receipts, tickets, deliveries, statements, application receipts', color: { bg: '#43d692', text: '#000000' } },
  { key: 'noise',   name: 'Noise',    label: 'Sorted/Noise',    clean: { afterHours: 0 },
    hint: 'Promotions, newsletters, job alerts, social notifications', color: { bg: '#cccccc', text: '#000000' } }
];

// Webmail domains: never learn or apply a rule for a whole domain like these.
var PERSONAL_DOMAINS = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com',
  'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'aol.com', 'gmx.com', 'yandex.com'];

// ---------------------------------------------------------------------------
// Known senders
// ---------------------------------------------------------------------------

// Applicant tracking systems: companies answer your application through these.
var ATS_DOMAINS = [
  'greenhouse.io', 'greenhouse-mail.io', 'lever.co', 'ashbyhq.com', 'workable.com', 'workablemail.com',
  'smartrecruiters.com', 'teamtailor.com', 'teamtailor-mail.com', 'myworkday.com', 'myworkdayjobs.com',
  'icims.com', 'recruitee.com', 'bamboohr.com', 'jobvite.com', 'personio.com', 'personio.de', 'breezy.hr',
  'breezy-mail.com', 'pinpointhq.com', 'applytojob.com', 'jazzhr.com', 'successfactors.com', 'successfactors.eu',
  'taleo.net', 'hirehive.com', 'comeet.co', 'gem.com', 'dover.com', 'zohorecruit.com', 'zohorecruit.eu',
  'manatal.com', 'homerun.co', 'join.com', 'eightfold.ai', 'avature.net', 'beamery.com', 'tribepad.com',
  'eploy.co.uk', 'jobadder.com', 'hirevue.com', 'oleeo.com', 'cezanneondemand.com'
];

var JOB_DOMAINS = [
  'itviec.com', 'totaljobs.com', 'totaljobsmail.com', 'indeed.com', 'indeedemail.com', 'glassdoor.com',
  'glassdoor.co.uk', 'jobtoday.com', 'reed.co.uk', 'cv-library.co.uk', 'cwjobs.co.uk', 'jobsite.co.uk',
  'monster.com', 'monster.co.uk', 'ziprecruiter.com', 'adzuna.com', 'adzuna.co.uk', 'topcv.vn',
  'vietnamworks.com', 'careerviet.vn', 'careerbuilder.vn', 'topdev.vn', 'jobsgo.vn', 'wellfound.com',
  'angel.co', 'otta.com', 'welcometothejungle.com', 'hired.com', 'dice.com', 'jooble.org', 'talent.com',
  'simplyhired.com', 'builtin.com', 'weworkremotely.com', 'remoteok.com', 'milkround.com', 'gradcracker.com',
  'targetjobs.co.uk', 'brightnetwork.co.uk', 'prospects.ac.uk', 'guardianjobs.co.uk', 'technojobs.co.uk',
  'jobserve.com', 'efinancialcareers.com', 'vaia.com'
];

// LinkedIn sends job alerts, digests and real messages; only these addresses are job mail.
var JOB_ADDRESSES = [
  'jobalerts-noreply@linkedin.com', 'jobs-listings@linkedin.com', 'jobs-noreply@linkedin.com', 'jobs@linkedin.com'
];
// Reminders that something happened on a site you can open yourself: not the message itself.
var DIGEST_ADDRESSES = [
  'messaging-digest-noreply@linkedin.com', 'notifications-noreply@linkedin.com', 'invitations@linkedin.com',
  'updates-noreply@linkedin.com', 'linkedin@em.linkedin.com'
];
// A person writing to you through a platform, with the message inside.
var DIRECT_MESSAGE_ADDRESSES = ['hit-reply@linkedin.com', 'inmail-hit-reply@linkedin.com'];

var MONEY_DOMAINS = [
  'paypal.com', 'paypal.co.uk', 'stripe.com', 'payoneer.com', 'wise.com', 'transferwise.com', 'revolut.com',
  'monzo.com', 'starlingbank.com', 'hsbc.co.uk', 'hsbc.com', 'barclays.co.uk', 'barclays.com',
  'lloydsbank.co.uk', 'natwest.com', 'santander.co.uk', 'halifax.co.uk', 'nationwide.co.uk', 'chase.co.uk',
  'klarna.com', 'clearpay.co.uk', 'americanexpress.com', 'vietcombank.com.vn', 'techcombank.com.vn',
  'tpb.vn', 'mbbank.com.vn', 'vpbank.com.vn', 'acb.com.vn', 'bidv.com.vn', 'vietinbank.vn', 'sacombank.com',
  'vib.com.vn', 'momo.vn', 'zalopay.vn', 'vnpay.vn', 'paddle.com'
];

var SHOP_DOMAINS = [
  'amazon.co.uk', 'amazon.com', 'amazon.de', 'amazon.fr', 'amazon.it', 'amazon.es', 'ebay.co.uk', 'ebay.com',
  'shopee.vn', 'lazada.vn', 'tiki.vn', 'sendo.vn', 'aliexpress.com', 'temu.com', 'shein.com', 'etsy.com',
  'asos.com', 'argos.co.uk', 'tesco.com', 'sainsburys.co.uk', 'ocado.com', 'deliveroo.co.uk', 'just-eat.co.uk',
  'royalmail.com', 'dpd.co.uk', 'evri.com', 'ups.com', 'fedex.com', 'dhl.com', 'dhl.co.uk', 'yodel.co.uk',
  'parcelforce.com', 'inpost.co.uk', 'ghn.vn', 'ghtk.vn', 'viettelpost.com.vn', 'vnpost.vn'
];

var GOV_DOMAINS = ['gov.uk', 'gov', 'gov.vn', 'nhs.uk', 'nhs.net', 'hmrc.gov.uk'];

// ---------------------------------------------------------------------------
// Patterns
// ---------------------------------------------------------------------------

var PLATFORM_MSG_RE = /(sent you (a )?(new )?message|new message from|messaged you|you have (\d+ )?(new|unread) messages?|replied to your (message|comment)|\binmail\b|đã gửi (cho bạn |bạn )?(một )?tin nhắn|nhắn tin cho bạn)/i;
var SHARE_RE = /(shared (a |an )?(document|file|folder|spreadsheet|presentation|form|item|items)?\s*with you|has shared|invited you to (edit|view|comment|collaborate|join)|đã chia sẻ|mời bạn (chỉnh sửa|xem|tham gia))/i;
// "Ann (via Google Drive)", "Bo (Google Docs)": a person shared or commented.
var VIA_GOOGLE_RE = /\((via )?Google (Drive|Docs|Sheets|Slides|Forms|Chat)\)/i;
var INVITE_RE = /^\s*((updated )?(invitation|invite)|lời mời( đã cập nhật)?|accepted|declined|tentatively accepted|đã chấp nhận|đã từ chối)\s*[:：]/i;

var OTP_RE = /(\botp\b|one[- ]time (pass(word|code)?|code|pin|link)|verification (code|link|email|required)|verify (your |this )?(email|e-mail|account|identity|address|sign[- ]?in|log[- ]?in|device)|(security|confirmation|recovery) code|log[- ]?in (code|link)|sign[- ]?in (code|link)|magic link|your (one[- ]time |login |access |temporary )?(code|pin|passcode)\b|\b2fa\b|two[- ]factor (code|authentication code)|reset (your )?password|password reset|forgot (your )?password|confirm (your )?(email|e-mail|account|address|sign[- ]?up|registration|subscription)|activate your account|account activation|mã (xác (minh|nhận|thực)|otp|kích hoạt|đăng nhập|bảo mật|truy cập)|xác (minh|nhận|thực) (email|địa chỉ email|tài khoản|đăng nhập)|đặt lại mật khẩu|quên mật khẩu)/i;
var OTP_CODE_SUBJECT_RE = /(\b\d{4,10}\b.{0,40}\b(code|otp|mã)\b|^\s*\d{4,10}\s*$)/i;
var OTP_SNIPPET_RE = /((verification|one[- ]time|\botp\b|passcode|log[- ]?in code|sign[- ]?in code|security code|mã xác (minh|nhận|thực)|mã otp|mã đăng nhập)[^.]{0,60}?\b\d{4,8}\b|\b\d{4,8}\b[^.]{0,40}?(is your|là mã))/i;
// "Log in to Acme": a short subject that is only a sign-in link.
var LOGIN_LINK_RE = /^\s*(log|sign)[ -]?in (to|link)\b.{0,40}$/i;

// Real account events. Routine notices are handled below.
var SECURITY_RE = /(security (alert|notification|notice)|cảnh báo bảo mật|thông báo bảo mật|new (sign[- ]?in|login|log[- ]?in|device)|sign[- ]?in (attempt|from|on|detected)|log[- ]?in (attempt|from|detected|alert)|đăng nhập (mới|lạ|từ|trên)|thiết bị mới|password (was |has been )?(changed|updated|reset)\b|(đã )?(thay )?đổi mật khẩu|mật khẩu (của bạn )?đã (được )?(thay đổi|cập nhật)|suspicious|unusual (activity|sign|login)|hoạt động (đáng ngờ|bất thường)|account (locked|suspended|compromised|disabled|was accessed)|recovery (email|phone)|app password|2-step verification|xác minh 2 bước|someone (has|knows|tried)|has access to your|access was granted|third-party (oauth )?(app|application|access)|(app|application) (has been|was) (added|authorized)|requesting (updated |additional )?permissions|(ssh key|access token|public key|passkey|security key) (was |has been )?(added|created))/i;
// Sent every time you use "Sign in with Google": you did it yourself.
var GOOGLE_DATA_SHARE_RE = /(shared (some )?(of )?(your )?google account data|google account data with|dữ liệu (trong |của |từ )?tài khoản google)/i;
// Product news that mentions security, not an event on your account.
var PRODUCT_UPDATE_RE = /(security update|update (your |the )?(app|software|application)|please update|new version|release notes|vulnerability)/i;

// Steps in something you started (a job application, a process with a person).
var PROCESS_RE = /(\binterview(s|ed|ing)?\b|assessment|aptitude|take[- ]home|(online|coding|technical|skills?|psychometric|numerical|verbal|logical) (test|challenge|exercise|task)|case study|hirevue|codility|hackerrank|classmarker|testgorilla|pymetrics|offer (letter|of employment)|pleased to (offer|invite)|like to (offer|invite) you|next (steps?|stage|round)\b|shortlist|invite you to|invitation to (take|complete|interview|attend|join)|take on (a few|some) tasks|(made|making) it (through|to the next)|schedule (a|an|your) (call|chat|interview|meeting)|book (a|your) (slot|time|interview)|right to work|background check|reference check|(screening|application|candidate|pre-?employment) questionnaire|phỏng vấn|bài (test|kiểm tra)|vòng (tiếp theo|hai|2))/i;
var REJECT_RE = /(unfortunately|regret to|not (be )?(moving|taking|progressing|proceeding) (forward|further|your application)|(decided|chosen) to (proceed|move forward|continue|progress) with (other|another)|other (candidates|applicants)|not been successful|were unsuccessful|position has (now )?been filled|no longer (being )?considered|rất tiếc)/i;
var ACK_RE = /(thank(s| you)( (very|so) much)? for (applying|your (application|interest|submission)|taking the time to apply|connecting)|application (received|submitted|confirmation|update|status)|(update|news) on your application|(we('ve| have)|has been) received your application|received your application|your application (to|for|has|is|with|was)|talent (community|pool|network)|applicant tracking|cảm ơn bạn đã ứng tuyển|đã nhận (được )?hồ sơ)/i;
// Asks you to rate something. "Interview feedback" is not one: that is an answer for you.
var SURVEY_RE = /(\bsurvey\b|\b(your|share|leave|give( us)?|send us|any|quick) feedback\b(?! (report|from))|\bfeedback (form|request|survey)\b|\bhow did (we|your [\w'’-]+) do\b|\bhow (was|were) your\b|\brate (your|us|our)\b|\b(leave|write) (us )?a review\b|\btell us (what you think|about your|how we did)\b|khảo sát|đánh giá (đơn hàng|chuyến|trải nghiệm|dịch vụ|sản phẩm))/i;

var JOB_ALERT_RE = /(\bnew jobs?\b|\bjobs? for you|\bmore jobs?\b|\bjob (alerts?|match|matches|recommendations?|openings?|opportunit)|\bjob at\b|\brole at\b|\bjobs? (near|in) |is hiring|are hiring|now hiring|actively recruiting|đang tuyển|tuyển dụng|việc làm|công việc (mới|phù hợp|gợi ý)|great fit|good fit|apply (now|early|today)|has an opportunity|opportunity for you|roles? (for|matching|that match) you|matching (jobs|roles)|recommended (jobs|roles)|jobs? you (may|might)|high[- ]paying jobs)/i;

// Things you keep for your records.
var RECORD_RE = /(receipt|invoice|statement|\byour ([\w'’-]+ ){0,3}(order|trip|ride|booking|reservation|tickets?|e-?tickets?|delivery|parcel|package|payment|subscription|bill|refund|return) (with|from|to|for|is|has|was|will|#|no\b|number|confirm)|order (confirmed|confirmation|#|no\.?|number|shipped|dispatched|delivered|update|placed|received|is on|has been)|booking (confirmed|confirmation|reference)|e-?tickets?|boarding pass|itinerary|out for delivery|delivery (update|scheduled|attempt|confirmed|today|tomorrow)|has been (shipped|dispatched|delivered)|tracking (number|info|update)|payment (received|confirmation|sent|failed|due|reminder)|direct debit|billing|\bbill\b|refund|account (has been |was )?created|tài khoản.{0,40}đã được tạo|hóa đơn|biên (lai|nhận)|sao kê|đơn hàng|giao hàng|vận chuyển|biến động số dư|giao dịch)/i;

// The same things worded as a confirmation: "Reservation confirmed", "Confirmation of order",
// "Thanks for your payment". Only for mail sent by a machine or a shared mailbox.
var CONFIRM_RE = /(\bconfirmation\b(?! bias)|\b(order|booking|reservation|purchase|payment|appointment|registration|rental|delivery|transfer|donation|subscription)s? (is |has been |was )?(now )?(confirmed|complete|successful)\b|\bthank(s| you)( (very|so) much)? for (purchasing|ordering|your ([\w'’-]+ ){0,3}(order|booking|reservation|purchase|payment|donation))\b|\b(received|got) your ([\w'’-]+ ){0,3}(order|booking|reservation|purchase|payment|return|parcel)\b|\bappointment (reminder|details|booked|cancelled|with|on|at|for)\b|\breminder\b.{0,20}\bappointment\b|\bpayslip\b|xác nhận (đặt|đơn|thanh toán|chuyển khoản|lịch hẹn)|(thanh toán|đặt (chỗ|phòng|vé|lịch|hàng|bàn)) thành công|lịch hẹn|phiếu lương|bảng lương)/i;

// Sender address parts that only machines use.
var STRONG_LOCAL_RE = /(^|[-_.+])(no[-_.]?reply|do[-_.]?not[-_.]?reply|donotreply|notifications?|notify|notifier|alerts?|mailer[-_.]?daemon|bounces?|newsletters?|digest|robot|automated|postmaster)([-_.+0-9]|$)/i;
// Shared mailboxes: a person might write from these, so they only count with another sign.
var WEAK_LOCAL_RE = /^(info|hello|hi|hey|team|support|help|contact|billing|invoices?|receipts?|orders?|order[-_.]update|shipping|shipment|tracking|delivery|payments?|statements?|transactions?|sales|marketing|news|updates?|accounts?|security|verify|service|services|customerservice|customer[-_.]?care|care|admin|system|feedback|survey|community|members?|membership|store|shop|offers|deals|promo|rewards|welcome|careers|jobs|talent|recruiting|recruitment|hr|auto[-_.]?confirm)([-_.+0-9].*)?$/i;
var ESP_HEADERS = ['x-sg-eid', 'x-mailgun-sid', 'x-ses-outgoing', 'x-mc-user', 'x-campaign', 'x-campaignid',
  'x-marketoid', 'x-pm-message-id', 'x-csa-complaints', 'x-sfmc-stack'];
var ESP_MAILER_RE = /(mailchimp|sendgrid|hubspot|marketo|salesforce|exacttarget|braze|customer\.io|iterable|klaviyo|sendinblue|brevo|mailjet|mailerlite|convertkit|substack|postmark|amazon ses|campaign monitor|constant contact|zoho campaigns)/i;
var BULK_SNIPPET_RE = /(unsubscribe|hủy đăng ký|view (it |this email )?in (your |a )?browser|manage (your )?(email )?(preferences|notifications|subscriptions)|this is an automated|do not reply|vui lòng không trả lời)/i;

// Headers asked from Gmail (metadata only, never the body).
var CLASSIFIER_HEADERS = ['From', 'Subject', 'Reply-To', 'List-Unsubscribe', 'List-Unsubscribe-Post', 'List-Id',
  'Precedence', 'Auto-Submitted', 'Feedback-ID', 'X-Mailer', 'X-SG-EID', 'X-Mailgun-Sid', 'X-SES-Outgoing',
  'X-MC-User', 'X-Campaign', 'X-CampaignID', 'X-Marketoid', 'X-PM-Message-Id', 'X-CSA-Complaints', 'X-SFMC-Stack'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function bundleByKey(key) {
  for (var i = 0; i < BUNDLES.length; i++) if (BUNDLES[i].key === key) return BUNDLES[i];
  return null;
}

function nfc_(s) {
  s = String(s || '');
  return s.normalize ? s.normalize('NFC') : s;
}

function decodeEntities_(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

function parseFrom_(raw) {
  raw = nfc_(raw).trim();
  var m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  var name = m ? m[1].trim() : '';
  var email = (m ? m[2] : raw).trim().toLowerCase();
  var at = email.lastIndexOf('@');
  return {
    name: name || (at > 0 ? email.slice(0, at) : email),
    email: email,
    local: at > 0 ? email.slice(0, at) : email,
    domain: at > 0 ? email.slice(at + 1) : ''
  };
}

function domainIn_(domain, list) {
  if (!domain) return false;
  for (var i = 0; i < list.length; i++) {
    var d = list[i];
    if (domain === d || domain.slice(-(d.length + 1)) === '.' + d) return true;
  }
  return false;
}

/** Turns a Gmail API message (format=metadata) into the shape classify() needs. */
function normalizeMessage(meta) {
  var h = {};
  var headers = (meta.payload && meta.payload.headers) || [];
  for (var i = 0; i < headers.length; i++) h[String(headers[i].name).toLowerCase()] = String(headers[i].value || '');
  var from = parseFrom_(h['from'] || '');
  return {
    id: meta.id,
    threadId: meta.threadId,
    ts: Number(meta.internalDate) || 0,
    labelIds: meta.labelIds || [],
    headers: h,
    fromName: from.name,
    fromEmail: from.email,
    local: from.local,
    domain: from.domain,
    subject: nfc_(h['subject'] || ''),
    snippet: nfc_(decodeEntities_(meta.snippet || ''))
  };
}

/** Signs that a message was sent by a machine rather than typed by a person. */
function automationSignals(msg) {
  var h = msg.headers || {};
  var labels = msg.labelIds || [];
  var strong = [];
  var weak = [];
  if (h['list-unsubscribe'] || h['list-id']) strong.push('mailing list headers');
  if (/^(bulk|list|junk)$/i.test((h['precedence'] || '').trim())) strong.push('bulk precedence');
  if (h['auto-submitted'] && !/^no$/i.test(h['auto-submitted'].trim())) strong.push('auto-submitted');
  if (h['feedback-id']) strong.push('bulk sender id');
  for (var i = 0; i < ESP_HEADERS.length; i++) {
    if (h[ESP_HEADERS[i]]) { strong.push('email marketing service'); break; }
  }
  if (ESP_MAILER_RE.test(h['x-mailer'] || '')) strong.push('email marketing service');
  if (STRONG_LOCAL_RE.test(msg.local || '')) strong.push('no-reply address');
  if (labels.indexOf('CATEGORY_PROMOTIONS') >= 0) strong.push('Gmail: promotions');
  if (labels.indexOf('CATEGORY_SOCIAL') >= 0) strong.push('Gmail: social');
  if (labels.indexOf('CATEGORY_FORUMS') >= 0) strong.push('Gmail: forums');

  if (WEAK_LOCAL_RE.test(msg.local || '')) weak.push('shared mailbox address');
  if (labels.indexOf('CATEGORY_UPDATES') >= 0) weak.push('Gmail: updates');
  if (BULK_SNIPPET_RE.test(msg.snippet || '')) weak.push('unsubscribe text');

  return {
    automated: strong.length > 0 || weak.length >= 2,
    hasListHeaders: !!(h['list-unsubscribe'] || h['list-id']),
    strong: strong,
    weak: weak
  };
}

/** An address that looks like a person ("ann.lee", "a-lee") with a name, not a brand. */
function personLike_(msg) {
  var local = msg.local || '';
  if (STRONG_LOCAL_RE.test(local) || WEAK_LOCAL_RE.test(local)) return false;
  if (!/^[a-z]+([._-][a-z]+)+$/i.test(local)) return false;
  return /^[A-Z][a-zÀ-ỹ'’-]+(\s+[A-Z][a-zÀ-ỹ'’.-]+)+$/.test(String(msg.fromName || '').trim());
}

/** Sender that handles hiring: an applicant tracking system or a careers/talent mailbox. */
function hiringSender_(msg) {
  var domain = msg.domain || '';
  return domainIn_(domain, ATS_DOMAINS) ||
    /(^|\.)(careers?|jobs|talent|recruit(ing|ment)?|hiring)\./i.test(domain) ||
    /^(careers?|jobs|talent|recruit(ing|ment)?|hiring|hr)([-_.+]|$)/i.test(msg.local || '') ||
    /\b(hiring team|recruit(ing|ment)|talent( acquisition| team)?)\b/i.test(msg.fromName || '');
}

function matchRule_(msg, rules) {
  if (!rules || !rules.length) return null;
  var email = msg.fromEmail || '';
  var domain = msg.domain || '';
  var domainHit = null;
  for (var i = 0; i < rules.length; i++) {
    var p = String(rules[i].pattern || '').toLowerCase().trim();
    if (!p || !bundleByKey(rules[i].bundle)) continue;
    if (p.indexOf('@') > 0) {
      if (p === email) return rules[i]; // an exact address beats a domain rule
    } else {
      p = p.replace(/^@/, '');
      if (!domainHit && domainIn_(domain, [p])) domainHit = rules[i];
    }
  }
  return domainHit;
}

function result_(bundle, why) {
  return { bundle: bundle, why: why };
}

// ---------------------------------------------------------------------------
// The classifier
// ---------------------------------------------------------------------------

/**
 * Decides which group a message belongs to.
 * @param msg  result of normalizeMessage()
 * @param ctx  { rules: [{pattern, bundle}], sentTo: {address: true}, inMyThread: bool }
 * @return { bundle: key, why: short reason }
 *
 * When unsure about mail with no machine signs, it leans towards People:
 * an extra mail there is better than a missed message from a person.
 */
function classify(msg, ctx) {
  ctx = ctx || {};
  var subject = msg.subject || '';
  var snippet = msg.snippet || '';
  var text = subject + ' \n ' + snippet;
  var email = msg.fromEmail || '';
  var domain = msg.domain || '';
  var labels = msg.labelIds || [];
  var sig = automationSignals(msg);
  var promo = labels.indexOf('CATEGORY_PROMOTIONS') >= 0;
  var social = labels.indexOf('CATEGORY_SOCIAL') >= 0;
  var important = labels.indexOf('IMPORTANT') >= 0;
  var jobBoard = domainIn_(domain, JOB_DOMAINS) || JOB_ADDRESSES.indexOf(email) >= 0 || /\bjob alerts?\b/i.test(msg.fromName || '');

  // 1. Your corrections.
  var rule = matchRule_(msg, ctx.rules);
  if (rule) return result_(rule.bundle, 'Your rule: ' + rule.pattern);

  // 2. People you write to, and conversations you are in.
  if (ctx.sentTo && ctx.sentTo[email] && !promo) return result_('people', 'Someone you have written to');
  if (ctx.inMyThread && !sig.hasListHeaders) return result_('people', 'Conversation you replied to');

  // 3. One-time codes and sign-in links.
  if (OTP_RE.test(subject) || OTP_CODE_SUBJECT_RE.test(subject)) return result_('codes', 'One-time code or verify link');
  if (OTP_SNIPPET_RE.test(snippet) && sig.automated) return result_('codes', 'One-time code in the message');
  if (LOGIN_LINK_RE.test(subject) && sig.automated) return result_('codes', 'Sign-in link');

  // 4. Accounts: real security events only.
  if (GOOGLE_DATA_SHARE_RE.test(subject)) return result_('noise', 'Sign in with Google notice');
  if (SECURITY_RE.test(subject) && !PRODUCT_UPDATE_RE.test(subject)) return result_('account', 'Security alert');

  // 5. A person reached you through a service.
  if (DIGEST_ADDRESSES.indexOf(email) >= 0) return result_('noise', 'Notification digest');
  if (DIRECT_MESSAGE_ADDRESSES.indexOf(email) >= 0) return result_('people', 'Direct message through a platform');
  if (VIA_GOOGLE_RE.test(msg.fromName || '') || SHARE_RE.test(subject)) return result_('people', 'Someone shared something with you');
  if (INVITE_RE.test(subject)) return result_('people', 'Meeting invite or reply');
  if (PLATFORM_MSG_RE.test(subject) && !jobBoard) return result_('people', 'Message sent through a platform');

  // 6. Gmail already filed it under Promotions or Social.
  if (promo) return result_('noise', 'Gmail: promotions');
  if (social) return result_('noise', 'Gmail: social');

  // 7. Government services write about you (visas, tax, health).
  if (domainIn_(domain, GOV_DOMAINS)) return result_('people', 'Government service');

  // 8. Surveys and review requests.
  if (sig.automated && SURVEY_RE.test(subject)) return result_('noise', 'Survey');

  // 9. Steps in something you started, such as a job application.
  var hiring = !jobBoard && (hiringSender_(msg) || important || !sig.hasListHeaders || personLike_(msg));
  if (hiring && (PROCESS_RE.test(text) || REJECT_RE.test(text) || ACK_RE.test(text) || hiringSender_(msg))) {
    if (REJECT_RE.test(text)) return result_('updates', 'Application result');
    if (PROCESS_RE.test(text) && !JOB_ALERT_RE.test(subject)) return result_('people', 'Next step in a process you started');
    if (ACK_RE.test(text)) return result_('updates', 'Application received');
    if (hiringSender_(msg) && domainIn_(domain, ATS_DOMAINS)) return result_('updates', 'Hiring system update');
  }

  // 10. Records: receipts, tickets, deliveries, statements. Shops and banks often
  //     send these from plain addresses, so this comes before the "person" check.
  var serviceBox = STRONG_LOCAL_RE.test(msg.local || '') || WEAK_LOCAL_RE.test(msg.local || '');
  if (!jobBoard && (RECORD_RE.test(subject) || ((sig.automated || serviceBox) && CONFIRM_RE.test(subject)))) {
    return result_('updates', 'Receipt, booking or delivery');
  }
  if ((domainIn_(domain, MONEY_DOMAINS) || domainIn_(domain, SHOP_DOMAINS)) && serviceBox && !sig.hasListHeaders) {
    return result_('updates', 'Bank, shop or courier');
  }

  // 11. No machine signs at all: written by a person.
  if (!sig.automated) return result_('people', 'No bulk-mail signs');

  // 12. Job boards and alerts.
  if (jobBoard || JOB_ALERT_RE.test(subject + ' ' + (msg.fromName || ''))) return result_('noise', 'Job alert');

  // Gmail's own "Important" marker keeps receipts it recognises out of Noise.
  if (important && !sig.hasListHeaders) return result_('updates', 'Gmail marks it important');

  // 13. Everything else that a machine sent.
  var auto = 'Automated: ' + sig.strong.concat(sig.weak).slice(0, 2).join(', ');
  return result_('noise', auto);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BUNDLES: BUNDLES, CLASSIFIER_HEADERS: CLASSIFIER_HEADERS, bundleByKey: bundleByKey, PERSONAL_DOMAINS: PERSONAL_DOMAINS,
    JOB_DOMAINS: JOB_DOMAINS, normalizeMessage: normalizeMessage, automationSignals: automationSignals,
    classify: classify, parseFrom_: parseFrom_, decodeEntities_: decodeEntities_, domainIn_: domainIn_
  };
}
