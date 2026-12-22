# Inbox blocks

Your Gmail home page, sorted by what you need to do, so you know where to look the moment you open it.

| Block | What lands there |
|---|---|
| **People** | Mail written by a person: replies, recruiters, interview invitations, tests and offers, messages forwarded by LinkedIn, Upwork and similar, files shared with you |
| **Codes** | One-time codes. The code is shown in the block, so you can copy it without opening the mail |
| **Accounts** | Real security alerts: new sign-ins, password changes, apps asking for access |
| **Updates** | Receipts, orders, tickets, deliveries, statements, and the automatic "we got your application" and "we went with someone else" replies |
| **Noise** | Promotions, newsletters, job alerts, social notifications. Not listed mail by mail: a short list of who sends the most, each with **Unsubscribe** |

![Inbox blocks in Gmail](docs/desktop-light.png)

<p align="center"><img src="docs/phone.jpg" width="300" alt="Inbox blocks on a phone"></p>

*Screenshots use made-up mail.*

## How it works

- **A Google Apps Script** in your own Google account sorts new mail every 5 minutes and gives each message a `Sorted/…` label. It reads headers and preview text; when a code mail's preview doesn't show the code, it opens that mail to find it. It never deletes mail and never stars it: stars are yours.
- **A Chrome extension** draws the blocks on the Gmail inbox page. It gets its data from the script, which you publish as a web app that only you can open. When Gmail shows new mail, the blocks follow within seconds.
- **A phone page**: the same web app link opened on your phone shows the blocks as a page you can add to your home screen.

There is no server in between. Everything runs in your Google account and your browser. The details are in the [privacy policy](PRIVACY.md).

Mail is sorted by these signals, in this order:
1. **Yours.** Mail from people you have written to goes to People. Senders you have moved stay where you put them.
2. **Gmail's.** The Promotions and Social tabs, mailing-list headers, and Gmail's "important" mark.
3. **A few clear words**, for codes, security alerts, receipts and replies to job applications.

The look stays close to Gmail: neutral colours, Gmail's fonts, light and dark themes. Motion is small and has a job to do:
- new mail glows briefly when it arrives;
- unread counts bump when they change;
- each code shows how fresh it is;
- the blocks rise in gently.

Reduced-motion settings are respected.

## Meet Pip

Pip is a small envelope with a face. It lives in the top corner of the blocks, and its moods follow your inbox:

![Pip's moods](docs/pip.png)

| When | Pip |
|---|---|
| The blocks are updating | thinks, with three bouncing dots |
| New mail arrives | the flap opens, a letter slides out, sparkles and a hop, plus a bubble naming the sender |
| An account alert is unread | looks surprised, its badge turns red and it shakes now and then |
| You copy a code | winks |
| You move a sender or unsubscribe | cheers with a hop |
| Something fails | frowns |
| You've been away for 90 seconds | naps (zz…), then stretches awake when you're back |
| Any other time | breathes, blinks, follows your pointer with its eyes, and now and then looks around, hops, wiggles or spins |

The small badge on Pip's corner shows what matters most right now: red for account alerts, orange for a fresh code, blue for mail from people. Click Pip for a one-line summary.

If your computer asks apps to reduce motion, Pip only blinks and changes face. Turn on **Always animate** in the settings to see everything.

*Gmail is a trademark of Google LLC. This project is not made or endorsed by Google.*

## Install

About 10–15 minutes, once.

Everyone runs their own copy: the script lives in your own Google account, so your mail never passes through anyone else's.

**Got a template link from a friend?**
1. Open it, go to **Overview**, and choose **Make a copy**.
2. In your copy, run `setup` as in step 1.4 below, then continue with steps 2 and 3. You don't need to paste any files.

### 1. The script
1. Open [script.google.com](https://script.google.com) → **New project**, and name it `Inbox sorter`.
2. In **Project Settings**, tick **Show "appsscript.json" manifest file in editor**.
3. In the editor, create these files and paste in their contents from this repo:

   | In the editor | From |
   |---|---|
   | `appsscript.json` (replace) | [`apps-script/appsscript.json`](apps-script/appsscript.json) |
   | `Code.gs` (replace) | [`apps-script/Code.gs`](apps-script/Code.gs) |
   | **+ → Script** `Classifier` | [`apps-script/Classifier.gs`](apps-script/Classifier.gs) |
   | **+ → Script** `WebApp` | [`apps-script/WebApp.gs`](apps-script/WebApp.gs) |
   | **+ → HTML** `Phone` | [`apps-script/Phone.html`](apps-script/Phone.html) |

4. Select the `setup` function → **Run**. Allow access when Google asks. *"Google hasn't verified this app"* appears because this is your own script: choose **Advanced → Go to Inbox sorter**.

   A big inbox is sorted over several runs. The log says so, and the rest continues by itself.

### 2. The web app
**Deploy → New deployment → ⚙ → Web app**, with **Execute as: Me** and **Who has access: Only myself**. Copy the **Web app URL** (it ends in `/exec`).

### 3. The Chrome extension
1. Open [Inbox blocks in the Chrome Web Store](https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn), press **Add to Chrome**, then **Add extension**.
2. Press 🧩 at the top right of Chrome, then **Inbox blocks**. Paste the web app URL and press **Agree and connect**. Want to look around before you set up the script? **Try it with sample mail** on the same page shows the blocks with made-up mail.
3. Reload Gmail.

On your other computers, sign in to Chrome with the same account and turn on sync: the extension and its link follow you.

### 4. On your phone (optional)
1. Open the same web app URL on your phone, signed in to the same Google account. The settings page has a **Copy phone link** button.
2. Use **Add to Home Screen**.

On Android, you can also turn on **Label notifications** for `Sorted/People` and `Sorted/Accounts` in the Gmail app. Then your phone only buzzes for mail that matters.

## Using it

- **Open a mail:** click it. Going back to the inbox brings the blocks back.
- **Open a whole block in Gmail:** the ↗ button in the block's corner.
- **Codes:** press **Copy**. Codes older than a day fold into *Earlier*. Asked a site for a code? Come back to the Gmail tab: the blocks look for it again twice in the next 40 seconds, even when Gmail files it outside the Primary tab.
- **Back to Gmail's own list:** **List view** at the top right switches between the blocks and Gmail's list.
- **Wrong block?** Point at the mail, press **⋮** and pick People, Updates or Noise. That sender's recent mail moves now, and their next mail goes there too. Moving a mail to another `Sorted/…` label in Gmail, on the web or the phone, works as well: the script learns it within 5 minutes.
- **Too much noise?** The Noise strip lists who sent the most this week. **Unsubscribe** asks once, then stops their mail. Most senders take one click; a few send you to their own page to finish.
- **Keep my inbox clean** (in the extension settings) moves mail out of the inbox:
  - Noise right away;
  - codes after 30 minutes;
  - Updates after 3 days.

  People, Accounts and starred mail always stay, and nothing is deleted. Before it starts, the settings page tells you how many messages would leave.

## Updating

After you change a `.gs` or `.html` file in Apps Script, publish a new version of the web app. The URL stays the same:

**Deploy → Manage deployments → ✏️ → Version: New version → Deploy**

If the new version changes the sorting rules, your mail from the last month is sorted again by itself. Senders you moved stay where you put them.

The extension updates itself from the Chrome Web Store.

Did you install it from a zip file before? Switch once. Copy the link from the **Web app URL** box in the old copy's settings, then add the Store version and connect it with that link (step 3 above). After that, remove the old copy in `chrome://extensions`: it's the card with a small orange mark on its icon.

### From 1.x to 2.0
The order matters: it keeps the old version from running on the new labels.
1. In Apps Script, run `uninstall`. It only stops the timer.
2. Paste all five files again and save.
3. Publish a new web app version, as above.
4. Run `setup` once. If Google asks for access again, allow it: the script can now open unsubscribe links.

   Your labels change by themselves: `Sorted/Security` becomes `Sorted/Accounts`, `Sorted/Updates` becomes `Sorted/Noise`, and Applications, Money, Shopping, Google and Job alerts merge into People, Updates and Noise. Then your inbox and the last 60 days are sorted again with the new rules, newest first. This takes about half an hour.

   What 1.x had learned is not kept, because it could take its own labels for moves of yours. If you had moved a sender yourself, move it once more with **⋮**.
5. Switch to the Store version of the extension, as above, and reload Gmail.
6. In the extension settings, **Remove stars** takes off the stars the first version added. Stars you added yourself stay.

### Sharing with friends
Make a clean template project:
1. Create a new Apps Script project and paste the five files, but **don't run `setup`** in it.
2. Share it as **Anyone with the link · Viewer**, and send that link privately: viewers can see your Google account name.

Friends make a copy and follow the steps above. [HUONG-DAN.md](HUONG-DAN.md) walks through it in Vietnamese.

## Development

```bash
node test/classifier.test.js
```
Checks 107 sample mails against the sorting rules. After you change the rules, raise `RULES_REV` at the top of `Classifier.gs`: recent mail is then sorted again, once.

```bash
node test/sim.js --preview
```
Runs the whole script against a fake Gmail: the update from 1.x, a change of the rules, sorting, learning from your moves, Move and Unsubscribe, auto-clean, the blocks data, code reading, Gmail rate limits, Google's daily limit and unreadable mail. It also writes the phone preview.

To run the extension from source, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the [`extension`](extension) folder.

To preview the UI without Gmail, run `python -m http.server 8765` in this folder and open:
- `http://localhost:8765/preview/blocks.html#inbox` (add `?dark` before the `#` for the dark theme)
- `http://localhost:8765/preview/phone.html`
- `http://localhost:8765/preview/pip.html` (every mood of Pip)

```
apps-script/   Classifier.gs (rules) · Code.gs (sorting) · WebApp.gs (data, settings, phone page) · Phone.html
extension/     content.js (the blocks) · pip.js (the mascot) · background.js · options page · sample.json (made-up mail)
store/         texts and pictures for the Chrome Web Store
test/          classifier.test.js · sim.js (fake Gmail)
preview/       local preview pages
docs/          screenshots
```

## Limits

- The blocks need Chrome or another Chromium browser (Edge, Brave…) on a computer. The Gmail app on a phone can't be changed; use the phone page instead.
- Each block shows its 15 newest conversations in your inbox; ↗ opens the rest in Gmail.
- Sorting is rule-based. Mail that looks written by a person goes to **People**; automated mail it can't place goes to **Noise**. One move with **⋮** fixes a sender for good.
- Google limits how many requests a script makes per day. A very large inbox may take a day to sort the first time; if the limit is reached, everything pauses and carries on by itself.

A Vietnamese install guide is in [HUONG-DAN.md](HUONG-DAN.md).
