// Runs inside the Gmail tab. Once a second it reads the message list Gmail has already
// drawn (sender, subject, snippet) and reports any fresh one-time code to the extension.
// It only reads the page: no requests to Google, and no mail is opened or marked as read.
// findCode() comes from detect.js.

const SCAN_MS = 1000;
const MAX_AGE_MS = 10 * 60_000; // ignore mail older than this

// Gmail's list markup: tr.zA = a message row, .zE = unread, .y2 = snippet,
// td.xW span[title] = full date, span[email] = sender.
const seen = new Set(); // message ids already looked at
let firstScan = true;
let lastScan = 0;

function scan() {
  lastScan = performance.now();
  const rows = document.querySelectorAll("tr.zA");
  if (!rows.length) return;
  for (const row of rows) {
    const subject = row.querySelector("[data-legacy-last-message-id]");
    const id = subject?.getAttribute("data-legacy-last-message-id");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (!row.classList.contains("zE")) continue; // already read: not a code we wait for

    const date = Date.parse(row.querySelector("td.xW span[title]")?.title ?? "");
    // If the date cannot be read (other display language), fall back to "arrived
    // while this tab was open".
    if (Number.isFinite(date) ? Date.now() - date > MAX_AGE_MS : firstScan) continue;

    const snippet = row.querySelector(".y2")?.textContent ?? "";
    const code = findCode(`${subject.textContent} \n ${snippet}`);
    if (!code) continue;
    const sender = row.querySelector("span[email]");
    const from = sender?.getAttribute("name") || sender?.textContent || "";
    chrome.runtime.sendMessage({ otp: { id, code, from } }).catch(stop);
  }
  firstScan = false;
}

// Timers in a background tab can be slowed to once a minute; Gmail changing its own
// list is not, so scan on that too (at most once per 300 ms).
const observer = new MutationObserver(() => {
  if (performance.now() - lastScan > 300) scan();
});
observer.observe(document.documentElement, { childList: true, subtree: true });
const timer = setInterval(scan, SCAN_MS);

// After the extension is reloaded or removed this copy of the script is orphaned.
function stop() {
  clearInterval(timer);
  observer.disconnect();
}
