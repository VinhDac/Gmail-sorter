// Run: node test/classifier.test.js
// Loads apps-script/Classifier.gs as plain JS and checks it against sample mail.
// Every sender, name and subject here is made up or generic.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Classifier.gs'), 'utf8');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(src, sandbox);
const C = sandbox.module.exports;

const LIST = { 'List-Unsubscribe': '<mailto:unsub@example.com>' };
const UPD = ['INBOX', 'UNREAD', 'CATEGORY_UPDATES'];
const IMP = ['INBOX', 'UNREAD', 'IMPORTANT', 'CATEGORY_UPDATES'];
const PROMO = ['INBOX', 'UNREAD', 'CATEGORY_PROMOTIONS'];
const SOCIAL = ['INBOX', 'UNREAD', 'CATEGORY_SOCIAL'];
const PRIMARY = ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL'];

function mk(from, subject, opts = {}) {
  const headers = Object.assign({ From: from, Subject: subject }, opts.headers || {});
  return C.normalizeMessage({
    id: 'x', threadId: 't', internalDate: '1731400000000',
    labelIds: opts.labels || ['INBOX', 'UNREAD'],
    snippet: opts.snippet || '',
    payload: { headers: Object.entries(headers).map(([name, value]) => ({ name, value })) }
  });
}

const cases = [
  // People: someone wrote to you, or the next step in something you started
  ['people', mk('Recruiter <jane@shopco.example>', 'Opportunity at ShopCo')],
  ['people', mk('Sam Lee <sam.lee@gmail.com>', 'Cuối tuần đi cafe không?', { labels: PRIMARY })],
  ['people', mk('Sarah Lee <sarah@acme.ai>', 'Quick chat about the ML Engineer role?')],
  ['people', mk('Sarah Lee <sarah@acme.ai>', 'Interview availability next week')],
  ['people', mk('Jane Doe via LinkedIn <messages-noreply@linkedin.com>', 'Jane just sent you a new message', { headers: LIST })],
  ['people', mk('Aria Moore <hit-reply@linkedin.com>', 'Opportunity for a quant role', { labels: UPD })],
  ['people', mk('Sam (via Google Drive) <drive-shares-dm-noreply@google.com>', "Document shared with you: 'CV final'")],
  ['people', mk('Ann L (Google Docs) <comments-noreply@docs.google.com>', 'Document comment', { labels: UPD })],
  ['people', mk('Recruiter <recruiter@acme.ai>', 'Invitation: Interview @ Mon 10 Nov 2026 10am')],
  ['people', mk('Upwork <donotreply@upwork.com>', 'You have unread messages about the job Python scraper')],
  ['people', mk('Small Biz <info@smallbiz.co.uk>', 'Question about your website', { labels: PRIMARY })],
  ['people', mk('Support <support@acme.io>', 'Re: my account', { labels: UPD }), { inMyThread: true }],
  ['people', mk('Mail Delivery Subsystem <mailer-daemon@googlemail.com>', 'Delivery Status Notification (Failure)', { labels: IMP }), { inMyThread: true }],
  ['people', mk('Careers <careers@university.example>', 'Graduate appointment', { labels: UPD, headers: LIST }), { sentTo: { 'careers@university.example': true } }],
  ['people', mk('Kim Vu <kim.vu@payco.example>', '[Lưu ý] PayCo - Bạn vẫn chưa nhận khoản thanh toán nào', { labels: ['INBOX', 'IMPORTANT', 'CATEGORY_PERSONAL'] })],
  ['people', mk('Aria Moore <aria@recruitco.example>', 'Risk Modeller - Assessment Centre', { labels: ['INBOX', 'IMPORTANT', 'CATEGORY_PERSONAL'] })],
  // Hiring steps that rules used to miss
  ['people', mk('Example Video <noreply@careers.examplevideo.com>', 'Example Video: Confirmation of your interview',
    { labels: IMP, headers: LIST, snippet: "Hi Alex, I'm happy to confirm your video interview with Example Video!" })],
  ['people', mk('Manon Moss <manon.moss@northwind.example>', 'Take Home Test from Northwind',
    { labels: UPD, headers: LIST, snippet: 'Hi Alex, Welcome to the Northwind Aptitude Test. Please complete the following take home test' })],
  ['people', mk('<no-reply@us.greenhouse-mail.io>', 'Take Home Test from Northwind',
    { labels: IMP, snippet: 'Hi Alex, you will soon be sent an aptitude test which is part of the recruitment process' })],
  ['people', mk('Northwind Labs <no-reply@northwindlabs.com>', 'Alex Doe & Northwind Labs: invitation to take on a few tasks',
    { snippet: "Hi Alex, Congratulations on making it through the screening phase! We're excited" })],
  ['people', mk('Vehicle Licences <vehicle.licences@notifications.service.gov.uk>', 'Application Update',
    { labels: IMP, snippet: 'Dear Alex Doe, your licence application has been updated' })],
  ['people', mk('<no-reply@us.greenhouse-mail.io>', 'Screening questionnaire for the Data Analyst role', { labels: IMP })],
  // Feedback for you is an answer, not a survey
  ['people', mk('Jane Smith <jane@talentco.example>', 'Interview feedback', { labels: PRIMARY, snippet: 'Hi Alex, I have heard back from the team' })],
  ['people', mk('Jane Smith <jane.smith@talentco.example>', 'Feedback on your application', { labels: PRIMARY, snippet: 'Hi Alex' })],
  ['people', mk('Bo Tran <bo.tran@university.example>', 'Short survey for my dissertation', { labels: PRIMARY })],
  ['people', mk('Sam Lee <sam.lee@northwind.example>', 'Confirmation of our call on Friday', { labels: PRIMARY })],

  // Codes
  ['codes', mk('Binance <do-not-reply@ses.binance.com>', '[Binance] Verification Code')],
  ['codes', mk('Instagram <security@mail.instagram.com>', '123456 is your Instagram code')],
  ['codes', mk('VCB Digibank <vcbdigibank@info.vietcombank.com.vn>', 'Mã OTP giao dịch')],
  ['codes', mk('Notion <notify@mail.notion.so>', 'Your login code', { snippet: 'Your login code is 482913' })],
  ['codes', mk('Acme <no-reply@acme.com>', 'Password reset request')],
  ['codes', mk('Slack <no-reply@slack.com>', 'Slack confirmation code: ABC-123', { snippet: 'Your confirmation code' })],
  ['codes', mk('Northwind Labs <no-reply@northwindlabs.com>', 'Alex Doe & Northwind Labs—Login code', { snippet: 'Please use the following code to access your application page: 19534526' })],
  ['codes', mk('Council Tax <council.tax@notifications.service.gov.uk>', 'One time code', { labels: IMP, snippet: 'Your security code is: 481028' })],
  ['codes', mk('Contoso <no-reply@contoso.teamtailor-mail.com>', 'Log in to Contoso', { labels: UPD })],
  ['codes', mk('Photo App <security@mail.photoapp.example>', '4029318857 is your Photo App code', { labels: UPD, headers: LIST })],
  ['codes', mk('Photo App <security@mail.photoapp.example>', 'Your account recovery code', { labels: UPD, headers: LIST })],

  // Accounts: real security events only
  ['account', mk('Google <no-reply@accounts.google.com>', 'Security alert')],
  ['account', mk('Google <no-reply@accounts.google.com>', 'Cảnh báo bảo mật')],
  ['account', mk('GitHub <noreply@github.com>', '[GitHub] A third-party OAuth application has been added to your account')],
  ['account', mk('GitHub <noreply@github.com>', '[GitHub] An app is requesting updated permissions')],
  ['account', mk('Acme <no-reply@acme.com>', 'Your password was changed')],
  ['noise', mk('Google <noreply-accounts@google.com>', 'You shared some Google Account data with accountstore.example', { labels: UPD })],
  ['noise', mk('Remote Tool <info@services.remotetool.example>', 'Critical security update: Please update RemoteTool now', { labels: UPD, headers: LIST })],

  // Updates: receipts, tickets, deliveries, statements, application receipts and results
  ['updates', mk('Nova Hiring <no-reply@ashbyhq.com>', 'Thank you for applying to Nova', { snippet: 'Hi Alex, Thanks a lot for applying for the Applied AI Engineer role' })],
  ['updates', mk('Acme Careers <careers@acme.com>', 'Your application for Machine Learning Engineer')],
  ['updates', mk('Acme_Workday <acme@myworkday.com>', 'Your job application with Acme', { labels: IMP, snippet: 'Dear Alex, Unfortunately, on this occasion we are not able to take your application further' })],
  ['updates', mk('Example Video <noreply@careers.examplevideo.com>', "Welcome to Example Video's Talent Community!", { labels: IMP, snippet: "We've added your profile to our Applicant Tracking System" })],
  ['updates', mk('Cloudflare <noreply@notify.cloudflare.com>', 'Your invoice is available')],
  ['updates', mk('Amazon Shipping UK <shipment-tracking@amazon.co.uk>', 'Your Protein Works package was delivered')],
  ['updates', mk('Evri <do-not-reply@evri.com>', 'Your parcel is on its way', { labels: UPD })],
  ['updates', mk('Ride Receipts <noreply@rides.example>', 'Your Monday evening trip with Rides', { labels: UPD, headers: LIST })],
  ['updates', mk('Trains <auto-confirm@info.trains.example>', 'Your etickets to Bath Monday 7 March', { labels: UPD, headers: LIST })],
  ['updates', mk('Trains <auto-confirm@info.trains.example>', 'Your booking confirmation for London to Bath', { labels: UPD, headers: LIST })],
  ['updates', mk('Bank <statements@email.mybank.co.uk>', 'Your statement is ready', { labels: UPD })],
  ['updates', mk('PayPal <service@paypal.co.uk>', 'You sent a payment')],
  ['updates', mk('Notion <notify@mail.notion.so>', 'Your account has been created')],
  ['updates', mk('Account Store <no-reply@accountstore.example>', 'Tài khoản của bạn tại Account Store đã được tạo')],
  ['updates', mk('Google Cloud <CloudPlatform-noreply@google.com>', 'Your Google Cloud billing account', { labels: IMP })],
  // Records worded as a confirmation
  ['updates', mk('<noreply@printshop.example>', 'Confirmation of Order', { labels: UPD, snippet: 'THANK YOU FOR YOUR ORDER' })],
  ['updates', mk('Rides <no-reply@rides.example>', 'Reservation confirmed for Friday, March 5', { labels: UPD, headers: LIST })],
  ['updates', mk('Mobile <noreply@mails.mobile.example>', 'Thanks for your payment', { labels: UPD, headers: LIST })],
  ['updates', mk('Cloud <noreply@notify.cloud.example>', '[Confirmation] Purchase confirmed', { labels: UPD, headers: LIST })],
  ['updates', mk('Network <billing-noreply@network.example>', 'Thank you for purchasing Premium', { labels: UPD, headers: LIST })],
  ['updates', mk('Courier <do-not-reply@courier.example>', "We've got your Style Box parcel", { labels: UPD, headers: LIST })],
  ['updates', mk('Payroll <noreply@payroll.example>', 'Payslip for Alex Doe for March 2027', { labels: UPD, headers: LIST })],
  ['updates', mk('Dentist <reminders@dentist.example>', 'Appointment reminder: Tuesday 10:30', { labels: UPD, headers: LIST })],
  ['updates', mk('Khách sạn <noreply@hotel.example>', 'Xác nhận đặt phòng của bạn', { labels: UPD, headers: LIST })],
  ['updates', mk('Vé xe <noreply@vexe.example>', 'Đặt vé thành công', { labels: UPD, headers: LIST })],

  // Noise: promotions, newsletters, job alerts, social, digests
  ['noise', mk('ITviec Job Robot <jobrobot@itviec.com>', 'Senior Data Scientist and 1 more job for you', { headers: LIST })],
  ['noise', mk('Job alerts from Google <notify-noreply@google.com>', "6 new jobs for 'junior machine learning job' - 8 Nov")],
  ['noise', mk('Totaljobs <jobalerts@totaljobs.com>', 'We found 10 new job matches for you', { headers: LIST })],
  ['noise', mk('Indeed <alert@indeed.com>', 'AI Developer @ Emerging Technology Ltd', { snippet: 'Hi Alex, Your background as an AI engineer' })],
  ['noise', mk('LinkedIn Job Alerts <jobalerts-noreply@linkedin.com>', 'Graduate data scientist job at Northwind Labs - Actively recruiting')],
  ['noise', mk('LinkedIn <jobs-noreply@linkedin.com>', "Alex, apply now to 'Junior Pricing Data Scientist at Contoso'")],
  ['noise', mk('LinkedIn <jobs-noreply@linkedin.com>', 'Alex, your application was sent to Northwind Labs')],
  ['noise', mk('Glassdoor Jobs <noreply@glassdoor.com>', 'AI Engineer role at Aviva: you would be a great fit!')],
  ['noise', mk('Glassdoor <noreply@glassdoor.com>', 'Top interview questions for data scientists', { labels: UPD, headers: LIST })],
  ['noise', mk('No Reply-Acme Careers <noreply@careersatacme.example>', "NEW Job Alert! Don't miss out.",
    { labels: UPD, headers: LIST, snippet: 'Hi Alex, We have some new opportunities that might interest you.' })],
  ['noise', mk('Example Video <noreply@careers.examplevideo.com>', 'Candidate Interview Experience Survey', { labels: IMP, snippet: 'Thank you for taking the time to interview with us' })],
  ['noise', mk('LinkedIn <notifications-noreply@linkedin.com>', 'You have 2 new messages', { labels: SOCIAL })],
  ['noise', mk('Tom via LinkedIn <messaging-digest-noreply@linkedin.com>', 'Tom just messaged you', { labels: UPD })],
  ['noise', mk('PayCo <no-reply@send.payco.example>', 'Invite your payees. Unlock better rates.', { labels: PROMO })],
  ['noise', mk('IBM <no-reply@m.learn.coursera.org>', 'Businesses need defenders at every level', { labels: PROMO, snippet: 'Dear Alex Doe, serious cyberattacks are hitting the headlines' })],
  ['noise', mk('Uniqlo <news@uniqlo.com>', 'Black Friday deals start now', { labels: PROMO })],
  ['noise', mk('Medium <noreply@medium.com>', 'Top 10 coding interview questions for ML engineers', { headers: LIST })],
  ['noise', mk('Medium Daily Digest <noreply@medium.com>', 'Interview with a staff ML engineer', { headers: LIST })],
  ['noise', mk('Promptly AI <hello@promptly.example>', "Alex, there's a new project waiting for you", { headers: LIST })],
  ['noise', mk('Bizfly Cloud <newsletter@bizflycloud.vn>', '[Tin tức Security] OpenAI công bố ba sự cố mới', { headers: LIST })],
  ['noise', mk('Airline Club <privilegeclub@loyalty.airline.example>', 'Earn double points this weekend', { labels: UPD, headers: LIST })],
  ['noise', mk('Google Calendar <calendar-notification@google.com>', 'Daily agenda for Alex Doe', { labels: UPD })],
  ['noise', mk('Google Search Console <sc-noreply@google.com>', 'Theo dõi lưu lượng truy cập từ Google Tìm kiếm đến example.com')],
  ['noise', mk('Ollama <hello@ollama.com>', 'A new model is now available on Ollama', { labels: IMP, headers: LIST })],
  ['noise', mk('Northwind Labs <no-reply@northwindlabs.com>', 'Update from Northwind Labs', { headers: LIST })],
  ['noise', mk('Google <noreply-accounts@google.com>', 'Bạn đã chia sẻ một số dữ liệu trong Tài khoản Google với Example Studio', { labels: PROMO })],
  // Surveys and review requests, also when they mention an order
  ['noise', mk('Evri <do-not-reply@evri.com>', 'How did your courier do?', { labels: PRIMARY, snippet: 'Let us know how your delivery went' })],
  ['noise', mk('Rides <no-reply@rides.example>', 'How was your trip with Sam?', { labels: UPD, headers: LIST })],
  ['noise', mk('Shop <hello@shop.example>', 'Rate your recent order', { labels: UPD, headers: LIST })],
  ['noise', mk('Trains <no-reply@comms.trains.example>', 'Thanks for booking with Trains', { labels: UPD, headers: LIST, snippet: 'Could you leave us a review?' })],
  // Sounds like a record, is not one
  ['noise', mk('Food <food@rides.example>', 'Your weekend must-haves in one order', { labels: UPD, headers: LIST })],
  ['noise', mk('Trains <no-reply@comms.trains.example>', '£5 off your first train ticket', { labels: UPD, headers: LIST })],
  ['noise', mk('Medium <noreply@medium.com>', 'Confirmation bias in product teams', { headers: LIST })],
  ['noise', mk('Exam Board <program@mail.exams.example>', 'Closing soon: spring registration ends 3 March', { labels: UPD, headers: LIST })],

  // Your corrections always win
  ['updates', mk('Sam Lee <sam.lee@gmail.com>', 'hello'), { rules: [{ pattern: 'sam.lee@gmail.com', bundle: 'updates' }] }],
  ['noise', mk('Bot <bot@sub.example.com>', 'hello', { headers: LIST }), { rules: [{ pattern: 'example.com', bundle: 'noise' }] }],
  ['people', mk('Newsletter <news@shop.example>', 'Weekly picks', { headers: LIST, labels: PROMO }), { rules: [{ pattern: 'news@shop.example', bundle: 'people' }] }],
  ['people', mk('Sam Lee <sam.lee@gmail.com>', 'hello'), { rules: [{ pattern: 'sam.lee@gmail.com', bundle: 'a group that is gone' }] }]
];

let fail = 0;
for (const [want, msg, ctx] of cases) {
  const got = C.classify(msg, ctx || {});
  const ok = got.bundle === want;
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${want.padEnd(8)} got ${got.bundle.padEnd(8)} | ${msg.fromEmail.padEnd(46)} | ${msg.subject.slice(0, 50)}  (${got.why})`);
}
console.log(`\n${cases.length - fail}/${cases.length} passed`);
process.exit(fail ? 1 : 0);
