// Builds every picture in docs/. Pip and the block icons come straight from the extension,
// so the pictures change with the app. The words are in words.js, the look is in pictures.css.
(async () => {
  const LANG = location.search.includes('vi') ? 'vi' : 'en';
  const W = WORDS[LANG], U = W.ui;
  const src = await (await fetch('../../extension/content.js')).text();
  const at = src.indexOf('const ICON = {');
  const BLOCK = (0, eval)('(' + src.slice(at + 13, src.indexOf('\n  };', at) + 4) + ')');
  const NAME = { people: 'People', codes: 'Codes', account: 'Accounts', updates: 'Updates', noise: 'Noise' };

  // ---- icons
  const ICON = Object.assign({
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5.5 M12 7.6v.2',
    code: 'M8.5 7L3.5 12l5 5 M15.5 7l5 5-5 5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5.3l3.4 2',
    runs: 'M4 6h12 M4 11h8 M4 16h6 M14.5 12.5l6 3.7-6 3.7z',
    gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M12 2.8v2.6 M12 18.6v2.6 M2.8 12h2.6 M18.6 12h2.6 M5.5 5.5l1.8 1.8 M16.7 16.7l1.8 1.8 M5.5 18.5l1.8-1.8 M16.7 7.3l1.8-1.8',
    star: 'M12 4l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z',
    trash: 'M5 7h14 M9.5 7V4.5h5V7 M7 7l.8 12.5h8.4L17 7',
    dupe: 'M9 8h10.5v12.5H9z M15.5 8V3.5H4.5V16H9',
    play: 'M7.5 5l11 7-11 7z',
    down: 'M7 10l5 5 5-5',
    warn: 'M12 4L2.8 20h18.4z M12 10v4.6 M12 17.2v.2',
    lock: 'M6 11h12v9.5H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    server: 'M4 4.5h16v6H4z M4 13.5h16v6H4z M7.5 7.5v.1 M7.5 16.5v.1',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
    world: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c5 5 5 13 0 18 M12 3c-5 5-5 13 0 18',
    pin: 'M9 4h6l-1 6 3 3H7l3-3z M12 13v7',
    back: 'M4 9h11a5 5 0 0 1 0 10h-3 M8 5L4 9l4 4',
    plus: 'M12 5v14 M5 12h14',
    pencil: 'M5 19l1-4L16.5 4.5l3 3L9 18z',
    disk: 'M5 5h11l3 3v11H5z M8 5v5h7V5 M8 19v-5h8v5'
  }, BLOCK);
  const PUZZLE = 'M20.500 11H19V7a2 2 0 0 0-2-2h-4V3.500a2.500 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2v3.800h1.500a2.700 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.800v-1.5a2.700 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1.500a2.500 2.5 0 0 0 0-5z';
  const ico = (k, s) => `<svg class="i" width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>`;
  const dots = (s) => `<svg class="i f" width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>`;
  const puzzle = (s) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${PUZZLE}"/></svg>`;
  const hand = (x, y, s) => `<svg class="cursor" style="left:${x}px;top:${y}px" width="${s || 34}" height="${s || 34}" viewBox="0 0 24 24"><path d="M5 2.5l14.500 9.3-6.3 1.3 3.7 6.8-3 1.6-3.6-6.9L5 19z" fill="#1a2238" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

  // ---- Pip, from the extension
  const home = document.createElement('div');
  const buddy = __inboxPip();
  const css = document.createElement('style');
  css.textContent = buddy.css;
  document.head.prepend(css);
  buddy.mount(home);
  const PIP = home.querySelector('.pip');
  const pip = (mood, size, opt) => {
    const s = PIP.cloneNode(true), o = opt || {};
    s.setAttribute('class', 'pip' + (o.open ? ' open' : '') + (o.sparkle ? ' sparkle' : ''));
    s.setAttribute('width', size);
    s.setAttribute('height', (size * 46 / 48).toFixed(1));
    s.dataset.mood = mood;
    s.style.cssText = `--ex:${o.x || 0}px;--ey:${o.y || 0}px;--stamp:${o.badge || 'transparent'};--stamp-ring:${o.badge ? '#fff' : 'transparent'};${o.css || ''}`;
    return s.outerHTML;
  };

  // ---- parts
  // A postage stamp: a rectangle with little bites along every side.
  const stamp = (n, small) => {
    const w = small ? 66 : 88, h = small ? 72 : 96, r = small ? 2.8 : 3.6, nx = small ? 7 : 8, ny = small ? 8 : 9, x = w / nx, y = h / ny;
    let d = 'M0 0';
    for (let i = 0; i < nx; i++) d += `h${x / 2 - r}a${r} ${r} 0 0 0 ${2 * r} 0h${x / 2 - r}`;
    for (let i = 0; i < ny; i++) d += `v${y / 2 - r}a${r} ${r} 0 0 0 0 ${2 * r}v${y / 2 - r}`;
    for (let i = 0; i < nx; i++) d += `h${r - x / 2}a${r} ${r} 0 0 0 ${-2 * r} 0h${r - x / 2}`;
    for (let i = 0; i < ny; i++) d += `v${r - y / 2}a${r} ${r} 0 0 0 0 ${-2 * r}v${r - y / 2}`;
    const m = small ? 7 : 9;
    return `<div class="stamp${small ? ' s' : ''}"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}z" fill="#fff"/><rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" rx="3" fill="var(--k)"/></svg><b>${ICON[n] ? ico(n) : n}</b></div>`;
  };
  // {info} and friends in the words become the same icons the screens show, and arrows are drawn too.
  const txt = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (k === 'puzzle' ? puzzle(23) : k === 'dots' ? dots(20) : ico(k, 23)).replace('class="i', 'class="in i'))
    .replace(/→/g, '<svg class="in i" style="vertical-align:-3px;margin:0 3px" width="19" height="19" viewBox="0 0 24 24" stroke-width="3"><path d="M4 12h15 M13 6l6 6-6 6" stroke-width="3"/></svg>');
  const num = (n) => `<i class="n" style="font-style:normal">${n}</i>`;
  const cap = (n, html) => `<p class="cap">${n === 'ok' ? `<i class="n ok">${ico('check', 17)}</i>` : n === '!' ? '<i class="n hey" style="font-style:normal">!</i>' : num(n)}<span>${txt(html)}</span></p>`;
  const hit = (n, inner, cls) => `<span class="hit ${cls || ''}">${inner}<i class="ring"></i><b class="num">${n}</b></span>`;
  const also = (inner, cls) => `<span class="hit ${cls || ''}">${inner}<i class="ring"></i></span>`; // part of the same step
  const cell = (win, caps, cls) => `<div class="cell ${cls || ''}">${win}<div class="caps">${caps}</div></div>`;
  const sk = (w, c) => `<i class="sk ${c || ''}" style="width:${w}"></i>`;
  const step = (n, key, color, mood, body, opt) => {
    const s = W[key];
    return `<section class="pic ${color}" id="${key}"><header class="step">${stamp(n)}<div class="t"><h2>${s.title}</h2><p>${s.sub}</p></div>
      <div class="talk"><p class="say">${s.pip}</p>${pip(mood, 98, opt)}</div></header>${body(s.caps)}</section>`;
  };

  // ---- stand-ins for Google's pages
  const bar = (name, right) => `<div class="bar">${name === U.mine ? '' : '<span class="app">Apps Script</span>'}<span class="name">${name}</span><span class="grow"></span>${right || ''}<i class="ava"></i></div>`;
  const rail = (n) => `<div class="rail">${n ? hit(n, ico('info', 22), 'round tl') : ico('info', 22)}${ico('code', 22)}${ico('clock', 21)}${ico('runs', 21)}${ico('gear', 21)}</div>`;
  const files = `<div class="files">${['appsscript.json', 'Code.gs', 'Classifier.gs', 'WebApp.gs', 'Phone.html'].map((f, i) => `<span class="${i === 1 ? 'on' : ''}">${f}</span>`).join('')}</div>`;
  const code = `<div class="lines">${sk('62%', 'g')}${sk('78%', 'g')}${sk('40%', 'b')}${sk('70%')}${sk('54%', 'o')}${sk('66%')}${sk('34%', 'b')}</div>`;
  const deployBtn = also(`<span class="gb">${U.deploy}${ico('down', 16)}</span>`, 'round');

  const scenes = [];
  const add = (html) => scenes.push(html);

  // ---- what lands where
  const row = (from, text, time) => `<div class="row"><u></u><b>${from}</b><span>${text}</span>${time ? `<time>${time}</time>` : ''}</div>`;
  const block = (k, count, body, cls) => `<section class="bk ${cls || ''}" style="--c:var(--${k})"><header><i class="chip">${ico(k, 32)}</i><div><h3>${NAME[k]}${count ? `<em>${count}</em>` : ''}</h3><p>${W.blocks[k]}</p></div></header>${body}</section>`;
  const sender = (name, n, done) => `<div class="row"><b style="font-weight:500">${name}</b><span style="color:#747775;font-size:13.5px">${n}</span><span class="grow"></span><span class="pill ${done ? 'ok' : ''}" style="height:32px;font-size:13.5px;padding:0 13px">${done ? ico('check', 15) + 'Unsubscribed' : 'Unsubscribe'}</span></div>`;
  add(`<section class="pic" id="blocks" style="--bg:#eaf1ff"><div class="grid2">
    ${block('people', 2, row('Maya Chen', 'Lunch on Thursday?', '11:06') + row('Tom Okafor', 'Interview on Tuesday, 10:00', '10:30'))}
    ${block('codes', 1, `<div style="display:flex;align-items:center;gap:14px;padding-top:5px"><div style="flex:1"><span class="dig">482 913</span><span class="life" style="max-width:176px;margin-top:9px"></span></div><span class="pill">${ico('copy', 17)}Copy</span></div>`)}
    ${block('account', 2, row('Harbour Bank', 'New device signed in', '10:37') + row('Northwind', 'Your password was changed', '09:48'))}
    ${block('updates', 2, row('Parcel Post', 'Out for delivery today', '10:22') + row('Oakline Trains', 'Your e-ticket', '09:02'))}
    ${block('noise', 0, `<div class="grid2" style="gap:0 44px;padding-right:128px">${sender('Daily Deals', 14)}${sender('Jobs Digest', 9)}${sender('Style Weekly', 7, 1)}${sender('Runners Club', 5)}</div>
      <div style="position:absolute;right:26px;bottom:22px">${pip('sleep', 112)}</div>`, 'span')}
  </div></section>`);

  // ---- how it works
  const letter = (x, y, w, rot, c) => `<svg class="env" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg)" width="${w}" height="${w * .7}" viewBox="0 0 60 42"><rect x="1" y="1" width="58" height="40" rx="7" fill="#fff" stroke="#c6d3ec" stroke-width="1.6"/><path d="M4 6l22 16q4 3 8 0L56 6" fill="none" stroke="#c6d3ec" stroke-width="2.4" stroke-linecap="round"/><circle cx="49" cy="31" r="4.2" fill="${c}"/></svg>`;
  const arrow = (c) => `<svg width="84" height="60" viewBox="0 0 84 60" style="margin-bottom:58px;overflow:visible"><path d="M4 34C24 14 50 14 72 30" fill="none" stroke="#7ea6f3" stroke-width="4" stroke-dasharray="1 10" stroke-linecap="round"/><path d="M62 33.5l12-1.5-2-12" fill="none" stroke="#7ea6f3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${c ? `<g transform="translate(24,-6) rotate(-9)"><rect width="32" height="22" rx="4.5" fill="#fff" stroke="#c6d3ec" stroke-width="1.5"/><path d="M2.500 4l11 8q2.500 1.8 5 0l11-8" fill="none" stroke="#c6d3ec" stroke-width="1.8"/><circle cx="26" cy="16" r="2.8" fill="${c}"/></g>` : ''}</svg>`;
  const mini = ['people', 'codes', 'account', 'updates', 'noise'].map((k) => `<b style="--c:var(--${k})"></b>`).join('');
  const H = W.how;
  add(`<section class="pic mid" id="how" style="--bg:#e4edff;padding-bottom:34px"><h2>${H.title}</h2>
    <div class="zone"><span class="tag">${ico('lock', 21)}${H.zone}</span>
      <div class="stop"><div class="art" style="width:180px">${letter(20, 46, 96, -14, '#b3261e')}${letter(70, 18, 98, 9, '#146c2e')}${letter(48, 66, 100, -2, '#0b57d0')}</div><h3>${H.gmail[0]}</h3><p>${H.gmail[1]}</p></div>
      ${arrow('#0b57d0')}
      <div class="stop"><div class="art">${pip('happy', 146, { open: 1, sparkle: 1 })}</div><h3>${H.script[0]}</h3><p>${H.script[1]}</p></div>
      ${arrow('#a15c00')}
      <div class="stop"><div class="art" style="width:236px"><div style="margin-right:24px"><div class="lap">${mini}</div><div class="base" style="margin-left:-18px"></div></div><div class="cell-phone" style="position:absolute;right:0;bottom:4px">${mini}</div></div><h3>${H.home[0]}</h3><p>${H.home[1]}</p></div>
    </div>
    <p class="none"><svg width="42" height="42" viewBox="0 0 24 24" style="overflow:visible"><g fill="none" stroke="#8a94ab" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON.server}"/></g><path d="M2 22L22 2" stroke="#ef3b2f" stroke-width="2.8" stroke-linecap="round"/></svg><span><b>${H.none}.</b> ${H.noneSub}</span></p></section>`);

  // ---- the route: four stamps on one flight
  const at4 = [[86, 92], [260, 52], [434, 96], [606, 54]];
  add(`<section class="pic mid" id="route" style="--bg:#e4edff;padding-bottom:26px"><h2>${W.route.title}</h2><div class="route">
    <svg class="path" width="820" height="236" viewBox="0 0 820 236"><path d="M86 84C144 138 195 18 260 46S376 142 434 90 540 16 606 46 690 104 752 92" fill="none" stroke="#7ea6f3" stroke-width="4.5" stroke-dasharray="1 12" stroke-linecap="round"/>
      <g transform="translate(318,32) rotate(14)"><rect width="46" height="32" rx="6" fill="#fff" stroke="#c6d3ec" stroke-width="2"/><path d="M3 5l16 11.5q4 2.5 8 0L43 5" fill="none" stroke="#c6d3ec" stroke-width="2.4"/></g></svg>
    ${W.route.stops.map(([name, time], i) => `<div class="st" style="left:${at4[i][0]}px;top:${at4[i][1] - 36}px;--k:var(--s${i + 1})">${stamp(i + 1, 1)}<h3>${name}</h3><span class="time">${time}</span></div>`).join('')}
    <div class="st" style="left:758px;top:30px">${pip('happy', 104, { sparkle: 1 })}<h3 style="font-size:23px;margin-top:10px">${W.route.end}</h3></div>
  </div></section>`);

  // ---- step 1: copy
  add(step(1, 'step1', 'c1', 'idle', (c) => `<div class="two">
    ${cell(`<div class="win">${bar(U.template, `<span class="gb" style="opacity:.45">${U.deploy}</span>`)}<div class="gmain">${rail(1)}${files}${code}</div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win">${bar(U.template)}<div class="gmain">${rail()}<div style="flex:1;padding:20px 20px 0"><div style="display:flex;align-items:center;gap:20px;color:#5f6368"><span style="font-size:19px;color:#1f1f1f">${U.overview}</span><span class="grow"></span>${ico('star', 23)}${hit(2, ico('dupe', 24), 'round')}${ico('trash', 23)}</div>
      <div style="margin-top:20px;border:1px solid #e4e7ee;border-radius:12px;padding:15px 16px"><b style="font-weight:500;font-size:14px">${U.details}</b><div style="display:grid;gap:11px;margin-top:14px">${sk('82%')}${sk('58%')}${sk('70%')}</div></div></div></div></div>`, cap(2, c[1]))}
  </div><div class="after">${cap('ok', c[2])}</div>`, { x: -1.6, y: .6 }));

  // ---- step 1 without a template
  const tab = (name, on) => `<span style="padding:7px 12px;border-radius:9px;font-size:13px;${on ? 'background:#e8f0fe;color:#1f1f1f;font-weight:500' : 'color:#5f6368'}">${name}</span>`;
  add(step(1, 'byhand', 'c1', 'happy', (c) => `<div class="two">
    ${cell(`<div class="win" style="min-height:176px"><div class="bar"><span class="app">script.google.com</span></div><div style="display:flex;gap:22px;padding:24px 22px"><div>${hit(1, `<span class="gb line" style="height:46px;border-radius:23px;gap:9px;color:#1f1f1f;box-shadow:0 1px 3px rgba(26,34,56,.3);border:0"><span style="color:var(--blue)">${ico('plus', 21)}</span>${U.newProject}</span>`, 'round')}</div><div style="flex:1;display:grid;gap:14px;align-content:center">${sk('90%')}${sk('70%')}${sk('80%')}</div></div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win" style="min-height:176px"><div class="gmain" style="min-height:176px"><div class="rail" style="border-radius:18px 0 0 18px">${ico('info', 22)}${ico('code', 22)}${also(ico('gear', 22), 'round')}</div><div style="flex:1;padding:18px 20px"><span style="font-size:18px;color:#1f1f1f">${U.settings}</span><div style="margin-top:26px">${hit(2, `<span style="display:flex;align-items:center;gap:12px;font-size:14px;padding-right:6px"><i class="box on">${ico('check', 15)}</i>${sk('34px')}<b style="font-weight:500">"appsscript.json"</b>${sk('46px')}</span>`)}</div></div></div></div>`, cap(2, c[1]))}
    ${cell(`<div class="win" style="min-height:206px;display:flex"><div style="width:178px;border-right:1px solid #eceef3;padding:14px 0"><div style="display:flex;align-items:center;padding:0 12px 9px 16px;font-size:14px;font-weight:500">${U.files}<span class="grow"></span>${hit(3, `<span style="color:#444746">${ico('plus', 21)}</span>`, 'round')}</div><div style="display:grid;font-size:13px;line-height:25px;padding:0 16px">appsscript.json<span>Code.gs</span><b style="font-weight:500">Classifier.gs</b><b style="font-weight:500">WebApp.gs</b><b style="font-weight:500">Phone.html</b></div></div><div style="padding:32px 0 0 26px"><div class="menu" style="min-width:140px"><span>${ico('code', 18)}${U.script}</span><span>${ico('world', 18)}HTML</span></div></div></div>`, cap(3, c[2]))}
    ${cell(`<div class="win" style="min-height:206px"><div style="display:flex;gap:5px;padding:12px 14px;border-bottom:1px solid #e4e7ee;align-items:center">${tab('Classifier.gs', 1)}${tab('Code.gs')}<span class="grow"></span>${hit(4, `<span class="gb line" style="padding:0 11px;color:#1f1f1f">${ico('copy', 18)}</span>`)}</div><div class="lines" style="padding:20px 18px">${sk('48%', 'g')}${sk('66%', 'g')}${sk('32%', 'b')}${sk('74%')}${sk('56%', 'o')}${sk('62%')}</div></div>`, cap(4, c[3]))}
  </div>`));

  // ---- step 2: run and allow
  add(step(2, 'step2', 'c2', 'wink', (c) => `<div class="two">
    ${cell(`<div class="win">${bar(U.mine, `<span class="gb" style="opacity:.45">${U.deploy}</span>`)}<div class="tools">${ico('back', 19)}${ico('disk', 19)}<i></i>${hit(2, `<span class="t">${ico('play', 17)}${U.run}</span>`)}<span class="t" style="opacity:.6">${U.debug}</span>${hit(1, `<span class="t" style="font-weight:500">setup${ico('down', 15)}</span>`)}<i></i></div><div class="gmain" style="min-height:120px;border-top:1px solid #e4e7ee"><div class="lines">${sk('62%', 'g')}${sk('78%', 'g')}${sk('40%', 'b')}${sk('70%')}</div></div></div>`, cap(1, c[0]) + cap(2, c[1]))}
    ${cell(`<div class="win" style="display:grid;place-items:center;background:#dfe3ea"><div class="win dlg" style="width:334px;border-radius:14px"><h4>${U.need}</h4><p>${U.needSub}</p><div class="end"><span class="gb text">${U.cancel}</span>${hit(3, `<span class="gb">${U.review}</span>`)}</div></div></div>`, cap(3, c[2]))}
    ${cell(`<div class="win dlg" style="padding:24px 26px"><div style="display:flex;gap:14px;align-items:flex-start"><span style="color:#d93025">${ico('warn', 30)}</span><h4>${U.unverified}</h4></div><div style="display:grid;gap:10px;margin:14px 0 0 44px">${sk('96%')}${sk('74%')}</div>
      <div style="display:flex;align-items:center;margin-top:24px">${hit(4, `<span class="gb text" style="padding:0 4px">${U.advanced}</span>`, 'tl')}<span class="grow"></span><span class="gb">${U.safety}</span></div>
      <div style="border-top:1px solid #e4e7ee;margin-top:22px;padding-top:22px">${hit(5, `<span style="color:#5f6368;text-decoration:underline;font-size:13.5px;line-height:18px">${U.goto}</span>`)}</div></div>`, cap(4, c[3]) + cap(5, c[4]))}
    ${cell(`<div class="win dlg" style="padding:22px 24px"><div style="font:400 17px/23px Roboto">${U.wants}</div>
      <div style="background:#eef2f9;border-radius:16px;margin:15px -4px 8px;padding:13px 18px">${hit(6, `<span style="display:flex;align-items:center;gap:13px;font-size:14px;padding-right:8px"><i class="box on">${ico('check', 15)}</i>${U.all}</span>`)}</div>
      ${[U.p1, U.p2, U.p3].map((p) => `<div style="display:flex;align-items:center;gap:14px;padding:8px 8px 8px 12px;border-bottom:1px solid #eceef3;font-size:12.5px;line-height:16px;color:#3c4043"><span style="flex:1">${p}</span><i class="box on" style="width:17px;height:17px">${ico('check', 13)}</i></div>`).join('')}
      <div class="end" style="margin-top:20px"><span class="gb line">${U.cancel}</span>${hit(7, `<span class="gb line">${U.next}</span>`, 'round')}</div></div>`, cap(6, c[5]) + cap(7, c[6]))}
  </div><div class="win log"><b>${U.log}</b><span><i>11:12:04</i>${U.done}<span class="yes">${ico('check', 17)}</span></span></div><div class="after">${cap('ok', c[7])}</div>`));

  // ---- step 3: publish
  add(step(3, 'step3', 'c3', 'happy', (c) => `<div class="two">
    ${cell(`<div class="win" style="min-height:246px">${bar(U.mine, deployBtn)}<div class="gmain" style="min-height:150px"><div class="lines">${sk('44%', 'g')}${sk('52%', 'g')}${sk('30%', 'b')}${sk('46%')}</div></div>
      <div class="menu" style="position:absolute;right:46px;top:44px"><span style="padding-right:50px">${hit(1, U.newDep, 'r')}</span><span>${U.manageDep}</span><span>${U.testDep}</span></div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win dlg" style="min-height:246px"><h4>${U.newDep}</h4><div style="display:flex;align-items:center;gap:15px;font-size:14px;margin-top:8px">${U.type}${hit(2, ico('gear', 23), 'round r')}</div>
      <div class="menu" style="position:absolute;left:${LANG === 'vi' ? 132 : 142}px;top:98px;min-width:196px"><span style="background:#e8f0fe;font-weight:500">${also(`<span style="display:flex;gap:10px;align-items:center">${ico('world', 18)}${U.webapp}</span>`)}</span><span>${ico('code', 18)}${U.api}</span><span>${puzzle(18)}${U.addon}</span></div></div>`, cap(2, c[1]))}
    ${cell(`<div class="win dlg"><h4>${U.webapp}</h4><div style="display:grid;gap:18px;margin-top:12px"><div><div class="lab">${U.execAs}</div><div class="field">${U.me}<span class="grow"></span>${ico('down', 17)}</div></div>
      <div><div class="lab">${U.who}</div>${hit(3, `<div class="field" style="font-weight:500">${ico('lock', 17)}${U.only}<span class="grow"></span>${ico('down', 17)}</div>`, 'wide')}</div></div><div class="end" style="margin-top:24px"><span class="gb text">${U.cancel}</span>${hit(4, `<span class="gb">${U.deploy}</span>`, 'round')}</div></div>`, cap(3, c[2]) + cap(4, c[3]))}
    ${cell(`<div class="win dlg"><div class="lab" style="margin-top:2px">${U.depId}</div><div style="color:#9aa0a6;font-size:13.5px">AKfycbw…9dQ</div><div style="color:#9aa0a6;font-size:13px;display:flex;gap:6px;align-items:center;margin-top:7px">${ico('dupe', 15)}${U.copyBtn}</div>
      <div style="border-top:1px solid #e4e7ee;margin:15px 0 14px"></div><b style="font-weight:500;font-size:15px">${U.webapp}</b><div class="lab" style="margin-top:9px">${U.url}</div><div style="font-size:13.5px;line-height:19px;color:var(--blue)">https://script.google.com/macros/s/<br>AKfycbw…9dQ<b style="background:#ffe69a;border-radius:4px;padding:1px 3px;font-weight:700">/exec</b></div>
      <div style="margin-top:17px">${hit(5, `<span class="gb text" style="padding:0 6px">${ico('dupe', 17)}${U.copyBtn}</span>`, 'r')}</div></div>`, cap(5, c[4]))}
  </div>`));

  // ---- step 4: the extension
  const blocksMini = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;padding:12px">${['people', 'codes', 'account', 'updates'].map((k) => `<div style="--c:var(--${k});border-radius:12px;padding:10px;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 12%,#fff),#fff);box-shadow:inset 0 0 0 1px #e6eaf2"><div style="display:flex;align-items:center;gap:7px;font:500 13px/1 Roboto;color:#1f1f1f"><i class="chip" style="width:25px;height:25px;border-radius:9px">${ico(k, 15)}</i>${NAME[k]}</div><div style="display:grid;gap:7px;margin-top:10px">${sk('86%')}${sk('60%')}</div></div>`).join('')}</div>`;
  add(step(4, 'step4', 'c4', 'happy', (c) => `<div class="two">
    ${cell(`<div class="win" style="min-height:236px"><div class="bar"><span class="app">${U.store}</span></div><div style="display:flex;gap:15px;align-items:center;padding:20px 20px 0"><span style="background:#fff7dd;border-radius:16px;width:62px;height:62px;display:grid;place-items:center">${pip('idle', 48)}</span><div style="min-width:0;flex:1"><div style="font:500 18px/23px Roboto">Inbox blocks</div><div style="margin-top:8px">${sk('70%')}</div></div>${hit(1, `<span class="gb" style="height:38px">${U.add}</span>`, 'round')}</div>
      <div class="menu" style="position:absolute;left:92px;top:146px;padding:15px 18px;width:270px"><b style="font-weight:500;font-size:15px">${U.addQ}</b><div class="end" style="margin-top:13px;gap:9px">${also(`<span class="gb" style="height:30px;font-size:13px">${U.addExt}</span>`, 'round')}<span class="gb line" style="height:30px;font-size:13px">${U.cancel}</span></div></div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win" style="min-height:236px"><div class="bar" style="background:#e9eef8;border-radius:18px 18px 0 0;border:0"><span style="flex:1;height:28px;border-radius:14px;background:#fff;color:#5f6368;padding:5px 14px">mail.google.com</span><span style="color:#444746">${ico('star', 19)}</span>${also(`<span style="color:#444746">${puzzle(22)}</span>`, 'round')}<i class="ava"></i></div>
      <div class="menu" style="position:absolute;right:44px;top:50px;width:262px;padding:14px 0 8px"><b style="font-weight:500;padding:0 18px;display:block;margin-bottom:9px">${U.ext}</b><span>${hit(2, `<span style="display:flex;align-items:center;gap:12px;padding-right:6px">${pip('idle', 25)}Inbox blocks</span>`, 'r')}<span class="grow"></span><span style="color:var(--blue)">${ico('pin', 17)}</span><span style="color:#5f6368">${dots(16)}</span></span><span style="border-top:1px solid #e4e7ee;margin-top:9px;padding-top:12px;color:#444746">${ico('gear', 18)}${U.manage}</span></div></div>`, cap(2, c[1]))}
    ${cell(`<div class="win dlg"><div style="display:flex;align-items:center;gap:11px;margin-bottom:17px">${pip('idle', 32)}<span style="font:500 17px/22px Roboto">Inbox blocks</span></div><div class="lab">Web app URL</div>${hit(3, `<div class="field">https://script.google.com/macros/s/AKfy…/exec</div>`, 'wide')}
      <div style="display:flex;align-items:center;gap:14px;margin-top:25px">${hit(4, '<span class="gb">Agree and connect</span>', 'round')}<span style="color:#146c2e;background:#ddf0e2;border-radius:12px;padding:4px 11px;font-size:12.5px;font-weight:500;margin-left:26px">Connected</span></div></div>`, cap(3, c[2]) + cap(4, c[3]))}
    ${cell(`<div class="win" style="overflow:hidden"><div class="bar"><span class="app">Gmail</span><span class="grow"></span><span style="color:#5f6368">${ico('refresh', 19)}</span></div>${blocksMini}</div>`, cap('ok', c[4]))}
  </div>`, { sparkle: 1 }));

  // ---- on the phone
  const phoneBox = (inner, bg) => `<div class="hand" style="background:${bg || '#f6f8fc'}">${inner}</div>`;
  add(step('+', 'phone', 'c5', 'idle', (c) => `<div class="three">
    ${cell(`<div class="win dlg"><div style="display:flex;align-items:center;gap:10px;margin:-2px 0 20px;padding-bottom:15px;border-bottom:1px solid #e4e7ee">${pip('idle', 30)}<span style="font:500 16px/22px Roboto">Inbox blocks</span></div><h4 style="font-size:18px">On your phone</h4><div style="display:grid;gap:10px;margin:6px 0 24px">${sk('95%')}${sk('80%')}${sk('88%')}</div><div>${hit(1, '<span class="gb line" style="height:36px">Copy phone link</span>', 'round')}</div></div>`, cap(1, c[0]))}
    ${cell(`<div style="flex:1;display:grid;align-items:end">${phoneBox('<iframe class="pocket" src="/phone"></iframe>')}</div>`, cap(2, c[1]))}
    ${cell(`<div style="flex:1;display:grid;align-items:end">${phoneBox(`<div class="apps">${['#b9cbf5', '#cbe3bd', '#f4c2bb'].map((c) => `<i style="background:${c}"></i>`).join('')}${hit(3, `<i style="background:#fff">${pip('idle', 36)}</i>`, '')}${['#d3c1f3', '#bfe6e9', '#f6dfa8', '#c3d3f1', '#eac6da'].map((c) => `<i style="background:${c}"></i>`).join('')}</div>`, 'linear-gradient(160deg,#cfe0ff,#efe7ff)')}</div>`, cap(3, c[2]))}
  </div>`, { x: -1.6 }));

  // ---- a new version
  add(step('refresh', 'update', 'c2', 'happy', (c) => `<div class="three">
    ${cell(`<div class="win"><div class="tools" style="border-bottom:1px solid #e4e7ee"><span style="opacity:.5">${ico('back', 19)}</span>${hit(1, `<span style="color:#444746">${ico('disk', 21)}</span>`, 'round')}<i></i><span class="t" style="opacity:.5">${ico('play', 17)}${U.run}</span></div><div class="lines" style="padding:20px 18px 24px"><span style="background:#dbe7ff;border-radius:7px;padding:10px;display:grid;gap:11px;margin:-6px">${sk('70%', 'g')}${sk('86%', 'g')}${sk('44%', 'b')}${sk('78%')}${sk('60%', 'o')}</span></div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win"><div class="bar"><span class="grow"></span>${deployBtn}<i class="ava"></i></div><div class="menu" style="margin:11px 14px 20px;font-size:13px"><span>${U.newDep}</span><span>${also(`<b style="font-weight:500">${U.manageDep}</b>`)}</span><span>${U.testDep}</span></div></div>`.replace('<i class="ring"></i></span></span><span>', '<i class="ring"></i><b class="num">2</b></span></span><span>'), cap(2, c[1]))}
    ${cell(`<div class="win dlg" style="padding:16px 18px"><div style="display:flex;align-items:center;font:500 15px/20px Roboto">${U.webapp}<span class="grow"></span>${also(`<span style="color:#444746">${ico('pencil', 21)}</span>`, 'round')}</div><div class="lab" style="margin-top:17px">${U.version}</div>${hit(3, `<div class="field" style="font-weight:500">${U.newVersion}<span class="grow"></span>${ico('down', 17)}</div>`, 'wide')}<div class="end" style="margin-top:24px">${also(`<span class="gb">${U.deploy}</span>`, 'round')}</div></div>`, cap(3, c[2]))}
  </div>`));

  // ---- for the friend who shares
  add(step('♥', 'share', 'c6', 'happy', (c) => `<div class="three">
    ${cell(`<div class="win"><div class="bar"><span class="name">${U.overview}</span><span class="grow"></span><span style="color:#5f6368">${ico('star', 20)}</span>${hit(1, `<span style="color:#444746">${ico('dupe', 21)}</span>`, 'round')}<span style="color:#5f6368;margin-left:6px">${ico('trash', 20)}</span></div><div style="padding:24px 18px 26px"><div class="lab">${U.rename}</div><div class="field" style="font-weight:500;font-size:15px;height:44px;border:2px solid var(--blue)">${U.template}<i style="width:2px;height:20px;background:var(--blue);margin-left:-5px"></i></div><div style="display:grid;gap:10px;margin-top:20px">${sk('80%')}${sk('56%')}</div></div></div>`, cap(1, c[0]))}
    ${cell(`<div class="win dlg" style="padding:20px 18px"><h4 style="font-size:18px">${U.share}</h4><div class="lab" style="margin-top:12px">${U.general}</div>${hit(2, `<div style="display:flex;align-items:center;gap:11px;padding:7px 4px;width:100%"><i style="width:34px;height:34px;border-radius:50%;background:#d9f0df;color:#146c2e;display:grid;place-items:center;flex-shrink:0">${ico('world', 20)}</i><span style="font:500 13.5px/17px Roboto">${U.anyone}<br><span style="color:#5f6368;font-weight:400">${U.viewer}</span></span></div>`, 'wide')}<div style="margin-top:24px"><span class="gb line">${ico('link', 17)}${U.copyLink}</span></div></div>`, cap(2, c[1]))}
    ${cell(`<div class="win" style="background:#eef3fb;padding:20px 18px;display:flex;flex-direction:column;gap:11px"><span style="align-self:flex-end;background:#1f6fe5;color:#fff;border-radius:18px 18px 5px 18px;padding:10px 14px;font-size:14px">${LANG === 'vi' ? 'Dùng thử cái này đi 👇' : 'Try this 👇'}</span><span style="align-self:flex-end;background:#fff;border-radius:18px 18px 5px 18px;padding:11px 13px;display:flex;gap:11px;align-items:center;box-shadow:0 2px 6px rgba(26,34,56,.1)"><i style="background:#fff3cf;border-radius:11px;width:42px;height:42px;display:grid;place-items:center">${pip('happy', 32)}</i><span style="font:500 13.5px/18px Roboto">Inbox blocks<br><span style="color:#0b57d0;font-weight:400">script.google.com</span></span></span><span style="align-self:flex-start;background:#fff;border-radius:18px 18px 18px 5px;padding:9px 14px;font-size:19px">😍</span></div>`, cap(3, c[2]))}
  </div><div class="after">${cap('!', c[3])}</div>`, { sparkle: 1 }));

  // ---- everyday
  const D = W.day;
  const tile = (span, bg, words, art, h) => `<section class="tile" style="grid-column:span ${span};--bg:${bg}${h ? `;min-height:${h}px` : ''}"><h3>${words[0]}</h3><p>${txt(words[1])}</p>${art}</section>`;
  add(`<section class="pic" id="day" style="--bg:transparent;padding:0;border-radius:30px"><div class="day">
    ${tile(7, '#fdebcf', D.codes, `<div class="float" style="--c:var(--codes);left:28px;right:28px;bottom:-20px;height:158px;padding:20px 24px"><div style="font:500 16px/20px Roboto;color:#1f1f1f">Northwind</div><div style="display:flex;align-items:center"><span class="dig" style="font-size:44px;line-height:56px;letter-spacing:5px">482 913</span><span class="grow"></span><span class="pill ok" style="height:44px;border-radius:22px;padding:0 20px;font-size:16px">${ico('check', 19)}Copied</span></div><span class="life" style="width:240px;margin-top:4px"></span></div>${hand(424, 210, 38)}`)}
    ${tile(5, '#ffdf8a', D.pip, `<div style="position:absolute;left:26px;bottom:16px">${pip('happy', 126, { sparkle: 1, badge: '#0b57d0' })}</div><span class="float" style="left:150px;bottom:96px;padding:11px 15px;border-radius:18px 18px 18px 5px;font-size:13.5px;line-height:18px;color:#1f1f1f;width:172px">${D.say}</span>`)}
    ${tile(6, '#dbe7ff', D.move, `<div class="float" style="--c:var(--noise);left:28px;right:-20px;bottom:166px;height:54px;padding:0 20px;display:flex;align-items:center"><div class="row" style="flex:1;padding:0"><b style="font-weight:600">Coach Dana</b><span>Saturday's run is at 9</span></div><span style="color:#444746;margin-right:34px">${dots(21)}</span></div>
      <div class="menu" style="position:absolute;right:30px;bottom:22px;width:232px;padding:11px 8px 9px;border-radius:18px"><div style="font-size:12.5px;color:#5f6368;padding:0 10px 7px">Move mail from <b style="font-weight:500">Coach Dana</b> to</div><span style="border-radius:11px;background:#eef2f9;padding:7px 10px;font-weight:500"><i class="chip" style="--c:var(--people);width:28px;height:28px;border-radius:10px">${ico('people', 17)}</i>People</span><span style="padding:7px 10px"><i class="chip" style="--c:var(--updates);width:28px;height:28px;border-radius:10px">${ico('updates', 17)}</i>Updates</span></div>${hand(300, 250, 36)}`, 346)}
    ${tile(6, '#e6e6ea', D.noise, `<div class="float" style="left:28px;right:28px;bottom:-22px;padding:12px 20px 26px">${sender('Daily Deals', 14)}${sender('Jobs Digest', 9, 1)}${sender('Style Weekly', 7)}${sender('Runners Club', 5)}</div>`, 346)}
    ${tile(7, '#d7f0de', D.clean, `<div class="float" style="left:28px;right:28px;bottom:26px;height:76px;padding:0 22px;display:flex;align-items:center;font:500 17px/1 Roboto;color:#1f1f1f">Keep my inbox clean<span class="grow"></span><i class="sw"></i></div>`, 214)}
    ${tile(5, '#e9e1ff', D.list, `<div class="float" style="left:28px;bottom:28px;height:56px;border-radius:28px;padding:0 26px;display:flex;align-items:center;gap:11px;font:500 17px/1 Roboto;color:#444746">${ico('list', 21)}List view</div>${hand(178, 158, 36)}`, 214)}
  </div></section>`);

  // ---- the real thing: the extension's own preview page, drawn by the extension itself
  for (const dark of [false, true]) add(`<section class="pic shots ${dark ? 'dark' : ''}" id="screens${dark ? '-dark' : ''}">
    <div class="browser"><div class="top"><i></i><i></i><i></i><span>${ico('lock', 13)}mail.google.com</span>${puzzle(18)}</div><iframe class="desk" src="/preview/blocks.html${dark ? '?dark' : ''}#inbox"></iframe></div></section>`);
  // Gmail with its side menu folded, so the blocks get the room.
  const fold = (f) => {
    const d = f.contentDocument;
    d.head.insertAdjacentHTML('beforeend', '<style>nav{width:76px!important;padding:0!important}.compose{width:52px!important;height:52px!important;margin:0 0 16px 12px!important}.nav{width:52px;height:34px!important;margin:0 0 10px 12px;padding:0!important;border-radius:17px!important;justify-content:center;opacity:.8}.logo{width:auto!important;margin-right:22px}.main{height:auto!important;overflow:hidden!important}svg.m{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}</style>');
    const m = (path) => `<svg class="m" width="21" height="21" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
    d.querySelector('.compose').innerHTML = m(ICON.pencil);
    d.querySelectorAll('.nav').forEach((n, i) => { n.innerHTML = m(['M4 13l2.5-8h11L20 13v6H4z M4 13h5l1.5 2.5h3L15 13h5', ICON.star, 'M4 5l16 7-16 7 3-7z M7 12h6', 'M7 3.5h7l4 4v13H7z M14 3.5v4h4'][i]); });
  };

  const only = new URLSearchParams(location.search).get('only');
  document.body.insertAdjacentHTML('beforeend', scenes.filter((s) => !only || only.split(',').includes((/id="([^"]+)"/.exec(s) || [])[1])).join('\n'));
  document.querySelectorAll('iframe.desk').forEach((f) => f.addEventListener('load', () => fold(f)));
  await document.fonts.ready;
  await Promise.all(['900 30px Nunito', '600 17px Nunito', '400 13px Roboto', '500 13px Roboto', '600 30px "Roboto Mono"'].map((f) => document.fonts.load(f, 'Ầế 482')));
  document.title = 'ready';
})();
