# Gmail OTP to Clipboard

A small Chrome extension that copies one-time codes to your clipboard the moment
they show up in an open Gmail tab, and shows a notification with the code.

It needs no password, API key or OAuth setup: it only reads the message list that
Gmail has already drawn in your own tab.

## What it does

1. A script in the Gmail tab reads the visible message list (sender, subject and
   snippet) once a second, and whenever Gmail updates the list.
2. If a new, unread message from the last 10 minutes contains a one-time code,
   the code is copied to the clipboard.
3. A notification shows the code and who sent it.

What it does not do:

- It makes **no network requests**, to Google or anyone else.
- It never opens a message, so nothing is marked as read.
- It stores nothing except the ids of recently handled messages, in memory, for
  the browser session.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the repository folder.
4. Reload any Gmail tab that was already open.

Keep a Gmail tab open on a message list (pinning it works well).

## Which codes are recognised

- A number of 4 to 8 digits next to a word that names it: "code", "OTP", "PIN",
  "passcode", "password". Split forms such as `123-456`, `123 456` and
  `1234-5678` count too.
- A bare 6-digit number near a sign-in word such as "verify", "sign in",
  "security" or "confirm".
- Label words are included for English, Hebrew, Spanish, Italian, Russian,
  Chinese, Japanese and Korean.

Rejected on purpose: promo, zip, error and booking codes; order, invoice, account,
card and phone numbers; prices, amounts, years, numbers inside links, and codes
that are all zeros.

The rule lives in [`detect.js`](detect.js). To check it, open
[`test/test.html`](test/test.html) in a browser; sample messages are in
[`test/cases.js`](test/cases.js). If a real mail is missed or misread, adding its
subject and snippet there is the way to fix it.

## Limits

- **A Gmail tab must be open** and showing a message list. A tab that the browser
  has put to sleep does nothing until you visit it again.
- **Only the subject and snippet are read.** A code that Gmail does not show in
  the list is missed.
- **Inbox category tabs:** a code that lands in a category you are not viewing is
  not seen.
- **Codes with letters** (such as `A1B-2C3`) are skipped, because they are hard
  to tell apart from promo codes.
- **Clipboard on Wayland:** some desktops (GNOME, for one) ignore a clipboard
  write from a window that is not focused. The extension copies the code again
  the next time a Chrome window gets focus, within 2 minutes; the notification
  shows the code either way.
- **Gmail's markup:** the script relies on Gmail's internal class names
  (`tr.zA`, `.zE`, `.y2`). They have been stable for years but are not a public
  interface and can change.
- The message date is read from Gmail's date tooltip. In display languages where
  that cannot be parsed, the extension only considers mail that arrives while the
  tab is open.

## Security notes

- A code on the clipboard can be read by other applications and by clipboard
  managers, and the notification shows it on screen.
- Permissions: `clipboardWrite`, `notifications`, `offscreen` (a hidden page that
  performs the clipboard write) and `storage` (session-only), plus a content
  script on `https://mail.google.com/mail/*`.

## Files

| File | Job |
|---|---|
| `detect.js` | Decides whether a subject + snippet contains a one-time code |
| `content.js` | Runs in the Gmail tab and reads the message list |
| `background.js` | Copies the code and shows the notification |
| `offscreen.html`, `offscreen.js` | Hidden page that performs the clipboard write |
| `test/` | Sample messages and a test page |

## Licence

MIT, see [LICENSE](LICENSE).

This project is not affiliated with or endorsed by Google. Gmail is a trademark of
Google LLC.
