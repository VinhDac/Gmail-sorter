// Talks to your Apps Script web app. Runs here (not in the Gmail page) so the
// request carries your Google sign-in and is not blocked by CORS.

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

const ACTIONS = {
  blocks: (url, msg) => getBlocks(url, !!msg.fresh),
  settings: (url, msg) => postJson(url, { action: 'settings', autoClean: msg.autoClean }),
  cleanPreview: (url) => postJson(url, { action: 'cleanPreview' }),
  unstar: (url, msg) => postJson(url, { action: 'unstar', dryRun: !!msg.dryRun }),
  move: (url, msg) => postJson(url, { action: 'move', email: msg.email, to: msg.to }),
  unsubscribe: (url, msg) => unsubscribe(url, msg.email)
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (!msg) return false;
  if (msg.type === 'options') { chrome.runtime.openOptionsPage(); return false; }
  if (msg.type !== 'test' && !ACTIONS[msg.type]) return false;
  const work = msg.type === 'test' ? getBlocks(msg.url, true) : run(msg);
  work.then(reply, (e) => reply({ ok: false, error: String((e && e.message) || e) }));
  return true;
});

async function run(msg) {
  const { sample } = await chrome.storage.local.get('sample');
  if (sample) return sampleAnswer(msg);
  const { url } = await chrome.storage.sync.get('url');
  if (!url) return { ok: false, setup: true };
  return ACTIONS[msg.type](url, msg);
}

// Sample mail: made up and shipped with the extension, to look around before connecting.
// Nothing is read from Gmail and nothing is sent anywhere.
async function sampleAnswer(msg) {
  if (msg.type !== 'blocks') return { ok: true, moved: 1, how: 'one-click' };
  const data = await (await fetch(chrome.runtime.getURL('sample.json'))).json();
  data.at = Date.now();
  data.blocks.forEach((b) => b.items.forEach((it) => { it.ts = data.at - it.age * 60000; }));
  return data;
}

function withParam(url, key, value) {
  return url + (url.includes('?') ? '&' : '?') + key + '=' + encodeURIComponent(value);
}

async function getBlocks(url, fresh) {
  const res = await fetch(withParam(withParam(url, 'format', 'json'), 'fresh', fresh ? 1 : 0),
    { credentials: 'include', redirect: 'follow', cache: 'no-store' });
  const data = await readJson(res, url);
  if (data && data.ok) await chrome.storage.local.set({ blocks: data });
  return data;
}

async function unsubscribe(url, email) {
  const res = await postJson(url, { action: 'unsubscribe', email });
  // Some senders only offer a page: open it for you to finish there.
  if (res && res.ok && res.how === 'link' && /^https:\/\//i.test(res.url || '')) await chrome.tabs.create({ url: res.url });
  return res;
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    redirect: 'follow',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return readJson(res, url);
}

async function readJson(res, url) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    // Google sent a sign-in or permission page instead of data.
    return { ok: false, signin: true, url };
  }
}
