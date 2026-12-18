const $ = (id) => document.getElementById(id);
let saved = '';

function say(el, text, kind) {
  $(el).textContent = text;
  $(el).className = 'msg' + (kind ? ' ' + kind : '');
}

function showConnected(me) {
  $('badge').hidden = !me;
  $('badge').textContent = me ? 'Connected · ' + me : '';
  $('first').hidden = !!me;
  $('sample').hidden = !!me;
  $('clear').hidden = !me;
  $('toggle').disabled = !me;
  $('copy-link').disabled = !me;
}

function showSample(on) {
  $('badge').hidden = !on;
  $('badge').textContent = on ? 'Sample mail' : '';
  $('sample').textContent = on ? 'Turn off sample mail' : 'Try it with sample mail';
}

function showAutoClean(on) {
  $('toggle').setAttribute('aria-checked', String(!!on));
}

(async () => {
  const { url } = await chrome.storage.sync.get('url');
  const { blocks, sample } = await chrome.storage.local.get(['blocks', 'sample']);
  if (url) {
    saved = url;
    $('url').value = url;
  }
  if (sample) {
    showSample(true);
  } else if (url && blocks && blocks.ok) {
    showConnected(blocks.me);
    showAutoClean(blocks.settings && blocks.settings.autoClean);
    if (blocks.settings && blocks.settings.scriptStars) checkStars();
  }
})();

$('save').addEventListener('click', async () => {
  const url = $('url').value.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec(\?.*)?$/.test(url)) {
    say('msg', 'That is not a web app URL. It looks like https://script.google.com/macros/s/…/exec', 'bad');
    return;
  }
  $('save').disabled = true;
  say('msg', 'Testing…');
  const res = await chrome.runtime.sendMessage({ type: 'test', url });
  $('save').disabled = false;
  if (res && (res.ok || res.signin)) {
    await chrome.storage.local.remove('sample');
    showSample(false);
  }
  if (res && res.ok) {
    await chrome.storage.sync.set({ url });
    saved = url;
    const n = res.blocks.reduce((a, b) => a + b.count, 0);
    showConnected(res.me);
    showAutoClean(res.settings && res.settings.autoClean);
    if (res.settings && res.settings.scriptStars) checkStars();
    say('msg', 'Connected. ' + n + ' conversations are in your blocks. Reload Gmail to see them.', 'ok');
  } else if (res && res.signin) {
    await chrome.storage.sync.set({ url });
    saved = url;
    say('msg', 'Google needs your OK once. In the tab that just opened, allow access, then press Agree and connect again.', 'bad');
    window.open(url, '_blank');
  } else {
    say('msg', "Couldn't connect: " + ((res && res.error) || 'unknown error'), 'bad');
  }
});

$('clear').addEventListener('click', async () => {
  await chrome.storage.sync.remove('url');
  await chrome.storage.local.remove('blocks');
  $('url').value = '';
  saved = '';
  showConnected('');
  showAutoClean(false);
  say('msg', 'Disconnected. Gmail looks as usual again.');
});

// Sample mail: look around before connecting. Nothing is read from Gmail.
$('sample').addEventListener('click', async () => {
  const { sample } = await chrome.storage.local.get('sample');
  if (sample) await chrome.storage.local.remove('sample');
  else await chrome.storage.local.set({ sample: true });
  showSample(!sample);
  say('msg', sample ? 'Sample mail is off.' : 'Sample mail is on. Open Gmail, or reload it, to look around.', 'ok');
});

$('toggle').addEventListener('click', () => {
  const on = $('toggle').getAttribute('aria-checked') === 'true';
  if (on) setAutoClean(false);
  else preview();
});

// Before turning it on: how much leaves the inbox now.
async function preview() {
  $('confirm').hidden = false;
  $('confirm-yes').disabled = true;
  $('confirm-text').textContent = 'Counting what would leave your inbox…';
  say('auto-msg', '');
  const res = await chrome.runtime.sendMessage({ type: 'cleanPreview' });
  if (!res || !res.ok) {
    $('confirm-text').textContent = "Couldn't count: " + ((res && res.error) || 'unknown error');
    return;
  }
  const g = res.clean.groups || {};
  const parts = [];
  if (g.noise) parts.push(fmt(g.noise) + ' noise');
  if (g.updates) parts.push(fmt(g.updates) + ' updates older than 3 days');
  if (g.codes) parts.push(fmt(g.codes) + ' old codes');
  let text = res.clean.count
    ? fmt(res.clean.count) + ' messages leave your inbox now (' + parts.join(', ') + '). They stay in their labels and in All Mail. People, Accounts and starred mail stay.'
    : 'Nothing to move right now. From now on, noise leaves the inbox as it arrives.';
  if (res.resorting) text += ' Your mail is still being sorted into the new groups: cleaning starts when that is done, in a few minutes.';
  $('confirm-text').textContent = text;
  $('confirm-yes').disabled = false;
}

function fmt(n) {
  return Number(n).toLocaleString('en-GB');
}
$('confirm-no').addEventListener('click', () => { $('confirm').hidden = true; });
$('confirm-yes').addEventListener('click', () => { $('confirm').hidden = true; setAutoClean(true); });

async function setAutoClean(on) {
  $('toggle').disabled = true;
  showAutoClean(on);
  say('auto-msg', on ? 'Cleaning…' : 'Saving…');
  const res = await chrome.runtime.sendMessage({ type: 'settings', autoClean: on });
  $('toggle').disabled = false;
  if (res && res.ok) {
    showAutoClean(res.settings.autoClean);
    const waiting = res.settings.resorting != null;
    say('auto-msg', !on ? 'Off. Mail stays in your inbox; it is still labelled.'
      : waiting ? 'On. Cleaning starts as soon as your mail is sorted into the new groups.'
      : 'On. ' + fmt(res.cleaned) + ' messages left your inbox. New noise leaves as it arrives.', 'ok');
  } else {
    showAutoClean(!on);
    say('auto-msg', "Couldn't save: " + ((res && (res.error || (res.signin && 'Google needs your OK, press Agree and connect above.'))) || 'unknown error'), 'bad');
  }
}

// Animations: follow the system setting, or always on.
$('motion-note').hidden = !matchMedia('(prefers-reduced-motion: reduce)').matches;
chrome.storage.sync.get('motion').then(({ motion }) => {
  $('motion').setAttribute('aria-checked', String(motion === 'on'));
});
$('motion').addEventListener('click', async () => {
  const on = $('motion').getAttribute('aria-checked') !== 'true';
  $('motion').setAttribute('aria-checked', String(on));
  await chrome.storage.sync.set({ motion: on ? 'on' : 'system' });
});

$('copy-link').addEventListener('click', async () => {
  if (!saved) return;
  await navigator.clipboard.writeText(saved);
  $('copy-link').textContent = 'Copied: open it on your phone';
  setTimeout(() => { $('copy-link').textContent = 'Copy phone link'; }, 2200);
});

// Stars the first version added.
let starCount = 0;
async function checkStars() {
  const res = await chrome.runtime.sendMessage({ type: 'unstar', dryRun: true });
  starCount = res && res.ok ? res.count : 0;
  $('stars').hidden = !starCount;
  $('unstar').textContent = 'Remove ' + fmt(starCount) + (starCount === 1 ? ' star' : ' stars');
}
$('unstar').addEventListener('click', () => {
  $('unstar').hidden = true;
  $('unstar-yes').hidden = false;
  $('unstar-no').hidden = false;
  say('stars-msg', fmt(starCount) + ' messages lose their star. This cannot be undone in one click.');
});
$('unstar-no').addEventListener('click', () => {
  $('unstar').hidden = false;
  $('unstar-yes').hidden = true;
  $('unstar-no').hidden = true;
  say('stars-msg', '');
});
$('unstar-yes').addEventListener('click', async () => {
  $('unstar-yes').disabled = true;
  say('stars-msg', 'Removing…');
  const res = await chrome.runtime.sendMessage({ type: 'unstar' });
  $('unstar-yes').disabled = false;
  $('unstar-yes').hidden = true;
  $('unstar-no').hidden = true;
  if (res && res.ok) {
    say('stars-msg', 'Done. ' + fmt(res.count) + ' stars removed; yours are still there.', 'ok');
  } else {
    $('unstar').hidden = false;
    say('stars-msg', "Couldn't remove them: " + ((res && res.error) || 'unknown error'), 'bad');
  }
});
