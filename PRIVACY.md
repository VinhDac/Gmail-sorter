# Privacy policy: Inbox blocks

Last updated: 18 December 2026

Inbox blocks has two parts, and both run on your side: a Google Apps Script in your own Google account, and a Chrome extension that shows the result on your Gmail page. The developer runs no server and never receives your mail, your address or any usage data.

## What the extension uses

| Data | Where it comes from | Why |
|---|---|---|
| Sender name and address, subject, a short preview, time and unread state of recent mail | Your own script | To show your mail as blocks |
| One-time codes found in that mail | Your own script | To show the code with a **Copy** button |
| Your Gmail address | Your own script, and the title of the Gmail tab | To show the blocks only on the account they belong to |
| The unread count in the title of the Gmail tab | The Gmail tab | To know when new mail arrives |
| The address of your script's web app, and your settings | You | To connect to your script |

It starts only after you press **Agree and connect** in the extension's settings. The sample mail you can try before that is made up and comes with the extension.

Your script reads the headers and preview text of your mail to sort it. When the preview of a code mail does not show the code, the script also opens that mail to find it.

## Where it is kept

- The last update (the mail details above) is kept in Chrome's storage on your computer, so the blocks appear at once next time. Each update replaces the one before.
- The web app address and the animation setting are kept in Chrome's synced storage. If you use Chrome sync, Google copies them to your other computers.
- Your script keeps its settings, the senders you moved, the addresses you have written to, and a weekly count of noise senders. All of it stays in the script project, in your own Google account.

## Where it is sent

- The extension talks only to your own script, at `script.google.com` and `script.googleusercontent.com`.
- **Move**, **Unsubscribe** and **Keep my inbox clean** ask your script to do that in your Gmail.
- When you confirm **Unsubscribe**, your script contacts the unsubscribe address given in that sender's mail, or sends the unsubscribe mail they ask for from your account. If they only offer a page, it opens in a new tab.
- Nothing is sold, shared, used for advertising or collected for statistics.

## Limited use

The use of information received from Google APIs will adhere to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

## Removing your data

- **Disconnect** in the extension's settings deletes the web app address and the saved mail details. Removing the extension does the same.
- Running `uninstall` in your script stops the sorting. Deleting the script project deletes everything it kept. The `Sorted/…` labels stay in Gmail until you delete them.

## Questions

Open an issue at <https://github.com/VinhDac/Gmail-sorter/issues>. Changes to this policy appear on this page with a new date.
