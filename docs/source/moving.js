// The two moving pictures, hero.svg (letters fly through Pip into the blocks) and moods.svg, and the buttons under the hero.
// Plain SVG with CSS animation, because GitHub runs no scripts in pictures. They look complete when
// they stand still, too: that is what people who ask for less motion see.
// Pictures on GitHub cannot load fonts, so the words are outlines, kept in letters.json.
// After changing a word used here, run: node docs/source/draw.js --letters   (needs pdftocairo)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const WORDS = vm.runInNewContext(read('docs/source/words.js') + ';WORDS');
const NAMES = ['People', 'Codes', 'Accounts', 'Updates', 'Noise'];
const COUNT = ['3', '2', '1', '3', '35'];
const COLOR = ['#0b57d0', '#a15c00', '#b3261e', '#146c2e', '#5e5e5e'];

// Every word that has to become an outline: [text, weight].
function phrases() {
  const list = [['Inbox blocks', 900], ...NAMES.map((n) => [n, 900]), ...[...new Set(COUNT)].map((n) => [n, 900])];
  for (const W of Object.values(WORDS)) list.push(...W.hero.tag.map((t) => [t, 700]), ...W.hero.buttons.map((t) => [t, 800]), ...W.moods.map((t) => [t, 800]));
  return list;
}

const r = (n, d = 1) => +n.toFixed(d);
let LETTERS = {};
const text = (s, weight, x, y, size, fill, middle) => {
  const g = LETTERS[s + '|' + weight];
  if (!g) throw new Error(`No outline for "${s}". Run: node docs/source/draw.js --letters`);
  const k = size / 100;
  return `<path fill="${fill}" transform="translate(${r(middle ? x - g.w * k / 2 : x)} ${r(y)}) scale(${r(k, 4)})" d="${g.d}"/>`;
};
const mix = (hex, part) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * part + 255 * (1 - part)).toString(16).padStart(2, '0')).join('');

// ---- Pip and the icons, taken from the extension
const pipFile = read('extension/pip.js');
const PIP_CSS = pipFile.match(/const CSS = `([\s\S]*?)`;/)[1].replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n').filter((l) => l.trim() && !/^(\.pip-|\.dark|@media|\s+background:var\(--card|\s+opacity:0;|\s+transition:opacity)/.test(l)).join('\n');
const PIP_G = pipFile.match(/<svg class="pip"[^>]*>\s*([\s\S]*?)<\/svg>/)[1].replace(/\n\s*/g, '');
const content = read('extension/content.js');
const at = content.indexOf('const ICON = {');
const ICON = vm.runInNewContext('(' + content.slice(at + 13, content.indexOf('\n  };', at) + 4) + ')');
const CALM = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

// ---- hero
const T = 11.6;                                   // seconds in one round
const pct = (s) => r(s / T * 100, 2) + '%';
const at3 = (p, t) => [0, 1].map((i) => (1 - t) ** 3 * p[0][i] + 3 * (1 - t) ** 2 * t * p[1][i] + 3 * (1 - t) * t * t * p[2][i] + t ** 3 * p[3][i]);
const ease = (t) => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const CARD = { w: 150, h: 116, x: (k) => 47 + k * 164, y: 292 };
const MOUTH = [703, 74], INSIDE = 206;            // where letters enter Pip, and where nobody sees them
const IN = [[936, 60], [872, 4], [736, -26], MOUTH];
const OUT = [[[566, -34], [516, 252]], [[590, -34], [520, 226]], [[606, -34], [512, 176]], [[622, -40], [490, 150]], [[798, -40], [918, 150]]]
  .map((c, k) => [MOUTH, ...c, [CARD.x(k) + CARD.w / 2, CARD.y + 34]]);

const letter = (color) => `<rect x="-21" y="-14.5" width="42" height="29" rx="5.5" fill="${color ? mix(color, .16) : '#fff'}" stroke="${color || '#b9cdf5'}" stroke-width="2.2"/><path d="M-18.5 -11.5L-4 .5Q0 3.5 4 .5L18.5 -11.5" fill="none" stroke="${color || '#b9cdf5'}" stroke-width="2.2" stroke-linecap="round"/>`;
const place = ([x, y], turn, size) => `translate(${r(x)}px,${r(y)}px) rotate(${r(turn)}deg) scale(${r(size, 2)})`;
const still = ([x, y], turn, size) => `transform="translate(${r(x)} ${r(y)}) rotate(${r(turn)}) scale(${r(size, 2)})"`;

function hero(lang, flat) {
  const W = WORDS[lang].hero;
  let css = '', moving = '', cards = '', lines = '';
  const squash = [];
  for (let k = 0; k < 5; k++) {
    const s = .2 + k * 1.55, c = COLOR[k];
    // in: along the path to the mouth, then down into the envelope
    const a = [`0%,${pct(s)}{opacity:0;transform:${place(IN[0], 20, 1)}}`, `${pct(s + .06)}{opacity:1}`];
    for (let i = 1; i <= 9; i++) a.push(`${pct(s + .8 * i / 9)}{transform:${place(at3(IN, i / 9), 20 - 20 * i / 9, 1 - .1 * i / 9)}}`);
    a.push(`${pct(s + 1.02)}{opacity:1;transform:${place([MOUTH[0], INSIDE], 0, .85)}}`, `${pct(s + 1.03)},100%{opacity:0;transform:${place([MOUTH[0], INSIDE], 0, .85)}}`);
    // out: up again in its colour, then over to its block
    const o = [`0%,${pct(s + 1.08)}{opacity:0;transform:${place([MOUTH[0], INSIDE], 0, .85)}}`, `${pct(s + 1.09)}{opacity:1;transform:${place([MOUTH[0], INSIDE], 0, .85)}}`, `${pct(s + 1.34)}{transform:${place(MOUTH, 0, 1)}}`];
    const lean = k === 4 ? 14 : -14;
    for (let i = 1; i <= 11; i++) { const t = ease(i / 11); o.push(`${pct(s + 1.34 + .85 * i / 11)}{opacity:1;transform:${place(at3(OUT[k], t), lean * Math.sin(Math.PI * t), 1 + .08 * Math.sin(Math.PI * t))}}`); }
    const land = s + 2.19;
    o.push(`${pct(land + .16)},100%{opacity:0;transform:${place([OUT[k][3][0], OUT[k][3][1] + 14], 0, .4)}}`);
    css += `@keyframes a${k}{${a.join('')}}@keyframes o${k}{${o.join('')}}`
      + `@keyframes c${k}{0%,${pct(land)}{transform:none}${pct(land + .12)}{transform:translateY(5px) scale(1.03,.95)}${pct(land + .32)}{transform:translateY(-4px) scale(.99,1.02)}${pct(land + .5)},100%{transform:none}}`
      + `@keyframes n${k}{0%,${pct(land)}{opacity:0;transform:scale(.2)}${pct(land + .22)}{opacity:1;transform:scale(1.3)}${pct(land + .42)},${pct(T - .5)}{opacity:1;transform:none}${pct(T - .15)},100%{opacity:0;transform:scale(.2)}}`
      + `.a${k}{animation:a${k} ${T}s linear infinite}.o${k}{animation:o${k} ${T}s linear infinite}.c${k}{animation:c${k} ${T}s ease-out infinite}.n${k}{animation:n${k} ${T}s ease-out infinite}`;
    squash.push(s + 1.0);
    const rest = [.74, .58, .82, .72, .7][k];       // where each letter waits when nothing moves
    moving += `<g class="a${k}" ${still(at3(IN, .3), 13, .95)}${k ? ' opacity="0"' : ''}>${letter()}</g><g class="o${k}" ${still(at3(OUT[k], rest), lean * .8, 1.05)}>${letter(c)}</g>`;
    lines += `<path d="M${OUT[k][0]}C${OUT[k][1]} ${OUT[k][2]} ${OUT[k][3]}"/>`;
    const x = CARD.x(k), wide = COUNT[k].length > 1 ? 18 : 14;
    cards += `<g class="c${k}" style="transform-origin:${x + CARD.w / 2}px ${CARD.y + CARD.h}px"><rect x="${x}" y="${CARD.y + 7}" width="${CARD.w}" height="${CARD.h}" rx="24" fill="#0c3f9e" opacity=".34"/>`
      + `<rect x="${x}" y="${CARD.y}" width="${CARD.w}" height="${CARD.h}" rx="24" fill="#fff"/><rect x="${x}" y="${CARD.y}" width="${CARD.w}" height="${CARD.h}" rx="24" fill="url(#g${k})"/>`
      + `<rect x="${x + 15}" y="${CARD.y + 15}" width="42" height="42" rx="14" fill="${mix(c, .18)}"/><path transform="translate(${x + 23} ${CARD.y + 23}) scale(1.08)" d="${ICON[NAMES[k] === 'Accounts' ? 'account' : NAMES[k].toLowerCase()]}" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
      + text(NAMES[k], 900, x + 16, CARD.y + 84, 23, '#1a2238') + `<rect x="${x + 16}" y="${CARD.y + 95}" width="${[92, 70, 84, 76, 58][k]}" height="6" rx="3" fill="${mix(c, .24)}"/>`
      + `<g class="n${k}" style="transform-origin:${x + CARD.w - 16 - wide}px ${CARD.y + 36}px"><rect x="${x + CARD.w - 16 - 2 * wide}" y="${CARD.y + 22}" width="${2 * wide}" height="28" rx="14" fill="${c}"/>${text(COUNT[k], 900, x + CARD.w - 16 - wide, CARD.y + 42, 17, '#fff', 1)}</g></g>`;
  }
  const bumps = squash.map((s) => `${pct(s - .02)}{transform:none}${pct(s + .1)}{transform:scale(1.07,.92)}${pct(s + .3)}{transform:scale(.96,1.06)}${pct(s + .5)}{transform:none}`).join('');
  css += `@keyframes gulp{0%{transform:none}${bumps}100%{transform:none}}.pip .p-all{animation:gulp ${T}s ease-out infinite}`
    + '.pip.sparkle .p-spark path{animation:twinkle 2.4s ease-in-out infinite}.pip.sparkle .p-spark path:nth-child(2){animation-delay:-.8s}.pip.sparkle .p-spark path:nth-child(3){animation-delay:-1.6s}@keyframes twinkle{0%,100%{transform:scale(.55);opacity:.5}50%{transform:scale(1.25);opacity:1}}'
    + '.pip .p-letter{transform:translateY(-3.5px)}.pip .p-lid{transform:none}.pip{--pip-spark:#ffd75e;--pip-line:#0a2f7a}.p-shadow{opacity:.3}'
    + '.wave path{animation:drift 9s ease-in-out infinite alternate}@keyframes drift{to{transform:translateX(16px)}}';
  // Pip in two layers, so letters can drop in between the back and the front of the envelope.
  const back = PIP_G.replace(/<path class="p-pocket"[\s\S]*$/, '</g></g>');
  const front = '<g class="p-all"><g class="p-body">' + PIP_G.slice(PIP_G.indexOf('<path class="p-pocket"')).replace(/<path class="p-flap"[^>]*>/, '').replace(/<circle class="p-stamp"[^>]*>/, '');
  const pip = (inner) => `<svg class="pip sparkle" data-mood="happy" x="600" y="54" width="206" height="197.4" viewBox="0 0 48 46" overflow="visible">${inner}</svg>`;
  const wave = [0, 1, 2, 3, 4].map((i) => `<path d="M716 ${88 + i * 17}q14 -11 28 0t28 0 28 0 28 0 28 0 28 0"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 450" width="900" height="450" role="img" aria-label="Inbox blocks. ${W.tag.join(' ')}">
<title>Inbox blocks. ${W.tag.join(' ')}</title>
<style>${PIP_CSS}
${css}
${CALM}</style>
<defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f9bff"/><stop offset=".55" stop-color="#2f74ec"/><stop offset="1" stop-color="#1a55c9"/></linearGradient>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.4" fill="#fff"/></pattern><linearGradient id="fade" x1="1" y1="0" x2=".45" y2=".8"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="900" height="450" fill="url(#fade)"/></mask>
${COLOR.map((c, k) => `<linearGradient id="g${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(c, .14)}"/><stop offset=".7" stop-color="#fff"/></linearGradient>`).join('')}<clipPath id="edge"><rect width="900" height="450" rx="${flat ? 0 : 36}"/></clipPath></defs>
<g clip-path="url(#edge)"><rect width="900" height="450" fill="url(#sky)"/><rect width="900" height="450" fill="url(#dots)" mask="url(#m)"/>
<g class="wave" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".16">${wave}</g><circle cx="703" cy="152" r="124" fill="#fff" opacity=".1"/><circle cx="703" cy="152" r="96" fill="#fff" opacity=".1"/>
<g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray=".1 9" opacity=".5"><path d="M${IN[0]}C${IN[1]} ${IN[2]} ${IN[3]}"/>${lines}</g>
${text('Inbox blocks', 900, 46, 122, 76, '#fff')}${text(W.tag[0], 700, 49, 170, 28, '#e4eeff')}${text(W.tag[1], 700, 49, 206, 28, '#e4eeff')}
${cards}${pip(back)}${moving}${pip(front)}</g></svg>`;
}

// ---- moods: what each face means
const MOOD = [
  ['idle', '', '', 'glance'], ['happy', 'open sparkle', '#1a73e8', 'jump'], ['thinking', '', '', ''], ['alert', '', '#d93025', 'jitter'],
  ['wink', 'sparkle', '', 'nod'], ['happy', '', '', 'jump late'], ['sad', '', '', 'sigh'], ['sleep', '', '', '']
];
function moods(lang) {
  const css = '.pip{--pip-spark:#f5a301;--pip-line:#6b5a2a}.pip.sparkle .p-spark path{animation:twinkle 2.4s ease-in-out infinite}.pip.sparkle .p-spark path:nth-child(2){animation-delay:-.8s}.pip.sparkle .p-spark path:nth-child(3){animation-delay:-1.6s}@keyframes twinkle{0%,100%{transform:scale(.55);opacity:.5}50%{transform:scale(1.25);opacity:1}}'
    + '.glance .p-eyes{animation:look 6s ease-in-out infinite}@keyframes look{0%,18%,82%,100%{transform:none}26%,44%{transform:translate(-2.4px,.4px)}54%,72%{transform:translate(2.4px,-.6px)}}.glance .p-eye{animation:lid 6s infinite}@keyframes lid{0%,46%,51%,90%,95%,100%{transform:none}48.5%,92.5%{transform:scaleY(.1)}}'
    + '.jump .p-all{animation:jump 2.6s ease-out infinite}.late .p-all{animation-delay:-1.3s}@keyframes jump{0%,60%,100%{transform:none}69%{transform:translateY(-7px) scale(.97,1.05)}78%{transform:scale(1.06,.93)}86%{transform:translateY(-2px)}}'
    + '.jitter .p-all{animation:jitter 2.8s ease-in-out infinite}@keyframes jitter{0%,70%,100%{transform:none}74%,82%{transform:translateX(-2px)}78%,86%{transform:translateX(2px)}}'
    + '.nod .p-all{animation:nod 3.2s ease-in-out infinite}@keyframes nod{0%,55%,100%{transform:none}65%{transform:rotate(-8deg)}78%{transform:rotate(6deg)}90%{transform:rotate(-2deg)}}'
    + '.sigh .p-all{animation:sigh 4s ease-in-out infinite}@keyframes sigh{0%,100%{transform:none}50%{transform:scale(1.03,.96)}}'
    + '.p-zz text{font-family:Nunito,Arial,sans-serif}';
  const cell = MOOD.map(([mood, cls, badge, move], i) => {
    const x = 47 + (i % 4) * 206, y = 34 + Math.floor(i / 4) * 178;
    return `<rect x="${x}" y="${y}" width="188" height="160" rx="26" fill="#fff"/><svg class="pip ${cls} ${move}" data-mood="${mood}" style="--stamp:${badge || 'transparent'};--stamp-ring:${badge ? '#fff' : 'transparent'}" x="${x + 37}" y="${y + 12}" width="114" height="109.3" viewBox="0 0 48 46" overflow="visible">${PIP_G}</svg>`
      + text(WORDS[lang].moods[i], 800, x + 94, y + 142, 19, '#1a2238', 1);
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 406" width="900" height="406" role="img" aria-label="${WORDS[lang].moods.join(', ')}">
<title>${WORDS[lang].moods.join(' · ')}</title><style>${PIP_CSS}
${css}
${CALM}</style><rect width="900" height="406" rx="36" fill="#ffe9ae"/>
${cell}</svg>`;
}

// ---- buttons, as pictures because GitHub cannot style a link
const BUTTON = [
  ['setup', '#2467e0', '#fff', 'M12 4.5v13 M6.5 12.5l5.5 5.5 5.5-5.5'],
  ['store', '#ffcf5c', '#1a2238', 'M20.5 11H19V7a2 2 0 0 0-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z'],
  ['language', '#dfe9ff', '#17429c', 'M4 5h16v11h-8.5L7 20v-4H4z M8 9h8 M8 12.5h5']
];
const button = (words, i) => {
  const [, back, ink, icon] = BUTTON[i], w = Math.round(LETTERS[words + '|800'].w * .2 + 78);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 52" width="${w}" height="52" role="img" aria-label="${words}"><title>${words}</title><rect width="${w}" height="52" rx="26" fill="${back}"/><path transform="translate(22 14.5) scale(.96)" d="${icon}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${text(words, 800, 54, 33, 20, ink)}</svg>`;
};

function write() {
  LETTERS = JSON.parse(read('docs/source/letters.json'));
  for (const lang of Object.keys(WORDS)) {
    fs.mkdirSync(path.join(ROOT, 'docs', lang), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'docs', lang, 'hero.svg'), hero(lang));
    fs.writeFileSync(path.join(ROOT, 'docs', lang, 'moods.svg'), moods(lang));
    BUTTON.forEach(([name], i) => fs.writeFileSync(path.join(ROOT, 'docs', lang, `button-${name}.svg`), button(WORDS[lang].hero.buttons[i], i)));
  }
}
module.exports = { phrases, write, hero: (lang, flat) => { LETTERS = JSON.parse(read('docs/source/letters.json')); return hero(lang, flat); } };
