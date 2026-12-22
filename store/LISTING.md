# Chrome Web Store listing

What to paste into the [developer dashboard](https://chrome.google.com/webstore/devconsole). The pictures use made-up mail.

## Package

`dist/inbox-blocks-extension-v2.0.0.zip` (the `extension` folder, with `manifest.json` at the top of the zip)

## Store listing

**Description**

```text
Inbox blocks turns your Gmail™ home page into blocks, so you see what needs you the moment you open it.

• People: mail written by a person, with interview invitations, tests and offers
• Codes: one-time codes, ready to copy without opening the mail
• Accounts: real security alerts, like new sign-ins and password changes
• Updates: receipts, orders, tickets, deliveries and statements
• Noise: newsletters, promotions and job alerts, as a short list of who sends the most, each with Unsubscribe

Wrong block? Press ⋮ next to the mail and move it. That sender's next mail goes there too.

Pip, a small envelope with a face, sits in the corner and tells you in one line what is waiting.

HOW IT WORKS
Your mail is sorted by a Google Apps Script that you set up once in your own Google account. The extension shows the result on your Gmail page. There is no server in between, and the developer never receives your mail.

WHAT YOU NEED
• Your own copy of the sorting script, about ten minutes to set up: https://github.com/VinhDac/Gmail-sorter#install
• Chrome on a computer

Want to look first? Click the extension's icon, choose "Try it with sample mail", then open Gmail.

Privacy policy: https://github.com/VinhDac/Gmail-sorter/blob/main/PRIVACY.md

Gmail is a trademark of Google LLC. Use of this trademark is subject to Google Permissions. Inbox blocks is not made or endorsed by Google.
```

| Field | Value |
|---|---|
| Category | Communication |
| Language | English |
| Store icon | `extension/icons/128.png` |
| Screenshots | `store/1-light.png`, `store/2-dark.png`, `store/3-settings.png` |
| Small promo tile | `store/4-tile.png` |
| Homepage URL | `https://github.com/VinhDac/Gmail-sorter` |
| Support URL | `https://github.com/VinhDac/Gmail-sorter/issues` |

## Privacy

**Single purpose**

```text
Shows the user's Gmail inbox as blocks (People, Codes, Accounts, Updates and Noise) on the Gmail home page.
```

**Why `storage`**

```text
Keeps the address of the user's own sorting script, their settings, and the last update of the blocks, so the blocks appear at once when Gmail opens.
```

**Why the host permissions**

```text
mail.google.com: draws the blocks on the Gmail inbox page. script.google.com and script.googleusercontent.com: fetches the blocks from the Apps Script web app the user set up in their own Google account, and sends it the user's Move, Unsubscribe and clean-inbox actions. No other host is contacted.
```

| Field | Value |
|---|---|
| Remote code | No, I am not using remote code |
| Data usage | Personally identifiable information · Authentication information (one-time codes) · Personal communications |
| The three statements | Tick all three |
| Privacy policy URL | `https://github.com/VinhDac/Gmail-sorter/blob/main/PRIVACY.md` |

## Distribution

Free · **Unlisted** (anyone with the link can install it; it does not show up in search) · all regions

## Test instructions

```text
No test account is needed.
1. Click the extension's icon to open its settings.
2. Press "Try it with sample mail".
3. Open or reload https://mail.google.com with any Gmail account.
The inbox shows the blocks with made-up mail. Copy, Move and Unsubscribe work on that sample.
For real mail, each user connects their own Google Apps Script web app: https://github.com/VinhDac/Gmail-sorter#install
```
