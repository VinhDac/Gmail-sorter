<p align="center">
  <img src="docs/en/hero.svg" width="900" alt="Inbox blocks. Your Gmail, sorted by what needs you. Letters fly through Pip, a small yellow envelope with a face, into five blocks: People, Codes, Accounts, Updates and Noise.">
</p>

<p align="center">
  <a href="#install"><img src="docs/en/button-setup.svg" height="48" alt="Set it up"></a>&nbsp;
  <a href="https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn"><img src="docs/en/button-store.svg" height="48" alt="Chrome Web Store"></a>&nbsp;
  <a href="HUONG-DAN.md"><img src="docs/en/button-language.svg" height="48" alt="Tiếng Việt"></a>
</p>

Open Gmail and see at once what needs you. New mail sorts itself into five blocks, right on your inbox page.

<p align="center">
  <img src="docs/en/blocks.webp" width="900" alt="The five blocks. People: mail a person wrote to you. Codes: one-time codes, ready to copy. Accounts: real security alerts only. Updates: receipts, parcels, tickets. Noise: promotions and newsletters, counted but not listed.">
</p>

This is how it looks in Gmail, here with made-up mail:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens-dark.webp">
    <img src="docs/screens.webp" width="900" alt="A Gmail page showing the five blocks instead of the usual list. Pip sits in the top corner and says: 3 from people, 2 fresh codes, 1 account alert.">
  </picture>
</p>

## How it works

<p align="center">
  <img src="docs/en/how.webp" width="900" alt="Your mail never leaves home. Gmail receives new mail, your script sorts it every 5 minutes, your blocks show it on your computer and phone. All of it stays inside your Google account and your own devices. There is no other server.">
</p>

- **Your script** lives in your own Google account. It gives new mail a `Sorted/…` label. It never deletes mail and never stars it: stars are yours.
- **Your blocks** are drawn on the Gmail page by a Chrome extension. It reads from your script through a link only you can open. When Gmail shows new mail, the blocks follow within seconds.
- **Nobody else** gets your mail. The [privacy policy](PRIVACY.md) has the details.

<details>
<summary><b>How does it decide where a mail goes?</b></summary>

<br>

1. **Your choice comes first.** Mail from people you have written to goes to People. Senders you have moved stay where you put them.
2. **Then Gmail's own signs:** the Promotions and Social tabs, mailing-list headers and the "important" mark.
3. **Then a few clear words** for codes, security alerts, receipts and replies to job applications.

| Block | What lands there |
|---|---|
| **People** | Mail written by a person: replies, recruiters, interview invitations, tests and offers, messages forwarded by LinkedIn, Upwork and similar, files shared with you |
| **Codes** | One-time codes, shown in the block so you can copy them without opening the mail |
| **Accounts** | Real security alerts: new sign-ins, password changes, apps asking for access |
| **Updates** | Receipts, orders, tickets, deliveries, statements, and the automatic "we got your application" and "we went with someone else" replies |
| **Noise** | Promotions, newsletters, job alerts, social notifications: a short list of who sends the most, each with **Unsubscribe** |

The script reads headers and preview text. Only when a code mail's preview doesn't show the code does it open that mail to find it.

</details>

## Install

<p align="center">
  <img src="docs/en/route.webp" width="900" alt="Four small jobs, about 10 minutes, once. 1: get your copy. 2: run and allow. 3: publish for you. 4: add to Chrome. Done!">
</p>

You need a Google account, and Chrome on a computer (Edge and Brave work too).

### 1. Get your own copy

<p align="center">
  <img src="docs/en/step1.webp" width="900" alt="Step 1. Open the template link and press Overview on the left. Then press Make a copy at the top right. From now on you work in Copy of Inbox blocks: that one is yours.">
</p>

A friend who uses Inbox blocks can send you a **template link**: the whole script, ready to copy. Open it with the Google account whose mail you want sorted.

<details>
<summary><b>No template link? Build it by hand, about 5 minutes more</b></summary>

<br>

<p align="center">
  <img src="docs/en/byhand.webp" width="900" alt="Step 1 by hand. Open script.google.com and press New project. In Project Settings, tick the box about appsscript.json. Press the plus sign, then Script, to add Classifier and WebApp; press plus, then HTML, to add Phone. Copy each file from GitHub, paste it over, and save.">
</p>

Name the project `Inbox blocks`. These are the five files:

| In the editor | Copy from GitHub |
|---|---|
| `appsscript.json`: already there, replace what is inside | [appsscript.json](apps-script/appsscript.json) |
| `Code.gs`: already there, replace what is inside | [Code.gs](apps-script/Code.gs) |
| **+ → Script**, name it `Classifier` | [Classifier.gs](apps-script/Classifier.gs) |
| **+ → Script**, name it `WebApp` | [WebApp.gs](apps-script/WebApp.gs) |
| **+ → HTML**, name it `Phone` | [Phone.html](apps-script/Phone.html) |

On GitHub, the two-squares button above the code copies the whole file.

</details>

### 2. Run it, then allow it

<p align="center">
  <img src="docs/en/step2.webp" width="900" alt="Step 2. Choose setup, press Run. Press Review permissions and pick your account. On the warning page press Advanced, then Go to your project (unsafe). Tick Select all, then press Continue. Wait for Setup done in the log.">
</p>

- **The warning is normal.** You made this copy a minute ago, so Google has not reviewed it.
- **Tick every box.** With one missing, the script stops with a permission error. If that happens, run `setup` again and tick **Select all**.
- **"Read, compose, send and permanently delete"** is how Google words full access to Gmail. The script needs it to label your mail. It never deletes any. It sends one only when you press **Unsubscribe** and that sender takes requests by mail.
- **The log says "so far"?** Your inbox is big. The rest keeps sorting by itself every 5 minutes.

### 3. Publish it, only for you

<p align="center">
  <img src="docs/en/step3.webp" width="900" alt="Step 3. Press Deploy, then New deployment. Press the gear and choose Web app. Keep Only myself. Press Deploy. Copy the URL, the one ending in /exec.">
</p>

There are two **Copy** buttons. Take the one under **Web app**: its link ends in `/exec`.

### 4. Put the blocks in Gmail

<p align="center">
  <a href="https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn"><img src="docs/en/step4.webp" width="900" alt="Step 4. In the Chrome Web Store press Add to Chrome, then Add extension. Press the puzzle icon, then Inbox blocks. Paste your link and press Agree and connect. Reload Gmail. Done!"></a>
</p>

Start here: **[Inbox blocks in the Chrome Web Store](https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn)**

- **Only looking?** Press **Try it with sample mail** on the extension's page. It needs no script.
- **More computers?** Sign in to Chrome with the same account and turn on sync. The extension and its link follow you.

### Optional: on your phone

<p align="center">
  <img src="docs/en/phone.webp" width="900" alt="On your phone. In the extension settings press Copy phone link. Open it on your phone with the same Google account. Add it to your home screen.">
</p>

- **Android:** ⋮ → **Add to Home screen**. In the Gmail app you can also turn on **Label notifications** for `Sorted/People` and `Sorted/Accounts`: the phone then only buzzes for mail that matters.
- **iPhone:** Share → **Add to Home Screen**.

## Every day

<p align="center">
  <img src="docs/en/day.webp" width="900" alt="Codes are ready to copy. Click Pip for a one-line summary. Wrong block? Press the three dots and pick another. Too much noise? See who sends the most and unsubscribe. Keep my inbox clean moves old codes and noise out; nothing is deleted. List view brings Gmail's own list back.">
</p>

<details>
<summary><b>Every button, explained</b></summary>

<br>

- **Open a mail:** click it. Going back to the inbox brings the blocks back.
- **Open a whole block in Gmail:** the ↗ button in the block's corner.
- **Codes:** press **Copy**. Codes older than a day fold into *Earlier*. Asked a site for a code? Come back to the Gmail tab: the blocks look for it again twice in the next 40 seconds, even when Gmail files it outside the Primary tab.
- **List view** at the top right switches between the blocks and Gmail's own list.
- **Move a sender:** point at the mail, press **⋮** and pick People, Updates or Noise. That sender's recent mail moves now, and their next mail goes there too. Moving a mail to another `Sorted/…` label in Gmail, on the web or the phone, works as well: the script learns it within 5 minutes.
- **Unsubscribe** asks once, then stops that sender's mail. Most senders take one click; a few send you to their own page to finish.
- **Keep my inbox clean** (in the extension settings) moves Noise out of the inbox right away, codes after 30 minutes and Updates after 3 days. People, Accounts and starred mail always stay. Nothing is deleted. Before it starts, the settings page tells you how many messages would leave.

</details>

## Meet Pip

<p align="center">
  <img src="docs/en/moods.svg" width="900" alt="Eight faces of Pip: all calm, new mail, updating, account alert, code copied, sender moved, something failed, you are away.">
</p>

Pip lives in the top corner of the blocks and reacts to your inbox. The dot on its corner shows what matters most right now: red for an account alert, orange for a fresh code, blue for mail from people.

If your computer asks for less motion, Pip only blinks and changes face. **Always animate** in the settings brings every move back.

## Something looks wrong?

| You see | Do this |
|---|---|
| *Google hasn't verified this app* | Normal for your own script. Press **Advanced**, then **Go to … (unsafe)** |
| A permission error in the script's log | Run `setup` again and tick **Select all** |
| *That is not a web app URL* | In Apps Script, open **Deploy → Manage deployments** and copy the link under **Web app**. It ends in `/exec` |
| *Google needs your OK once* | Press **Open and allow** next to it |
| Two sets of blocks in Gmail | An older copy from a zip file is still there. Remove it in `chrome://extensions`: the card with a small orange mark on its icon |
| The script was updated, but nothing changed | [Publish a new version](#updating): until then, the old one keeps answering |

Still stuck? [Open an issue](https://github.com/VinhDac/Gmail-sorter/issues). Please leave out real mail and codes.

## Updating

<p align="center">
  <img src="docs/en/update.webp" width="900" alt="Update your script. Paste the changed files over the old ones and save. Press Deploy, then Manage deployments. Press the pencil, choose New version, then Deploy.">
</p>

The extension updates itself. The script is yours, so you update it: the new files are in [`apps-script`](apps-script), and if you are not sure which ones changed, replace all five. When the sorting rules change, the last 30 days of mail are sorted again by themselves; senders you moved stay where you put them.

<details>
<summary><b>Did you install the extension from a zip file? Switch to the Store once</b></summary>

<br>

1. Copy the link from the **Web app URL** box in the old copy's settings.
2. Add the Store version and connect it with that link, as in [step 4](#4-put-the-blocks-in-gmail).
3. Remove the old copy in `chrome://extensions`: it's the card with a small orange mark on its icon.

</details>

### From 1.x to 2.0

<details>
<summary><b>Six steps. The order matters: it keeps the old version from running on the new labels</b></summary>

<br>

1. In Apps Script, run `uninstall`. It only stops the timer.
2. Paste all five files again and save.
3. Publish a new version, as above.
4. Run `setup` once. If Google asks for access again, tick **Select all** and continue: the script can now open unsubscribe links.

   Your labels change by themselves: `Sorted/Security` becomes `Sorted/Accounts`, `Sorted/Updates` becomes `Sorted/Noise`, and Applications, Money, Shopping, Google and Job alerts merge into People, Updates and Noise. Then your inbox and the last 60 days are sorted again with the new rules, newest first. This takes about half an hour.

   What 1.x had learned is not kept, because it could take its own labels for moves of yours. If you had moved a sender yourself, move it once more with **⋮**.
5. Switch to the Store version of the extension, as above, and reload Gmail.
6. In the extension settings, **Remove stars** takes off the stars the first version added. Stars you added yourself stay.

</details>

## Share it with a friend

<p align="center">
  <img src="docs/en/share.webp" width="900" alt="Share it with a friend. Copy your project and name it Inbox blocks. Press Share, choose Anyone with the link, Viewer. Send the link. Never run setup in the template, so it stays clean.">
</p>

- **Check that it is empty.** In the template, open ⚙ **Project Settings** and look at **Script properties**. A fresh copy shows only the **Add script property** button. Delete anything else: it belongs to your own mailbox.
- **Send the link only to people you know.** Anyone who opens it can see your Google name and email address.
- **New version?** Paste the changed files into the template too. Friends who already have a copy update their own.

## Stop or remove it

- **Hide the blocks:** remove the extension in `chrome://extensions`.
- **Stop the sorting:** run `uninstall` in Apps Script. Your mail and labels stay as they are.
- **Leave nothing behind:** delete the `Sorted/…` labels in Gmail, then delete the script project. The mail itself stays.

## Limits

- The blocks need Chrome or another Chromium browser (Edge, Brave…) on a computer. The Gmail app on a phone can't be changed; use the phone page instead.
- Each block shows its 15 newest conversations in your inbox; ↗ opens the rest in Gmail.
- Sorting follows rules. Mail that looks written by a person goes to **People**; automated mail it can't place goes to **Noise**. One move with **⋮** fixes a sender for good.
- Google limits how many requests a script makes per day. A very large inbox may take a day to sort the first time. If the limit is reached, everything pauses and carries on by itself.

## Development

<details>
<summary><b>Tests, previews and where things are</b></summary>

<br>

```bash
node test/classifier.test.js
```
Checks 107 sample mails against the sorting rules. After you change the rules, raise `RULES_REV` at the top of `Classifier.gs`: recent mail is then sorted again, once.

```bash
node test/sim.js --preview
```
Runs the whole script against a fake Gmail: the update from 1.x, a change of the rules, sorting, learning from your moves, Move and Unsubscribe, auto-clean, the blocks data, code reading, Gmail rate limits, Google's daily limit and unreadable mail. It also writes the phone preview.

```bash
node docs/source/draw.js
```
Draws every picture on this page again, in both languages, from the extension's own code and the words in [`words.js`](docs/source/words.js). It needs Chrome.

To run the extension from source, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the [`extension`](extension) folder.

To preview the UI without Gmail, run `python -m http.server 8765` in this folder and open:
- `http://localhost:8765/preview/blocks.html#inbox` (add `?dark` before the `#` for the dark theme)
- `http://localhost:8765/preview/phone.html`
- `http://localhost:8765/preview/pip.html` (every mood of Pip)

| Folder | What is inside |
|---|---|
| **[apps&#8209;script](apps-script)** | The script: `Classifier.gs` (rules), `Code.gs` (sorting), `WebApp.gs` (data, settings, phone page), `Phone.html` |
| **[extension](extension)** | The Chrome extension: `content.js` (the blocks), `pip.js` (the mascot), the settings page, `sample.json` (made-up mail) |
| **[docs](docs)** | The pictures on this page, and `source`, which draws them |
| **[test](test)** | The rule checks and the fake Gmail |
| **[preview](preview)** | Local preview pages |
| **[store](store)** | Texts and pictures for the Chrome Web Store |

</details>

<br>

<sub>Gmail is a trademark of Google LLC. This project is not made or endorsed by Google.</sub>
