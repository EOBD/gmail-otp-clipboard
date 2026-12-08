// Receives one-time codes found by content.js in the Gmail tab, copies them to the
// clipboard and shows a notification. Makes no network requests.

const RECOPY_MS = 2 * 60_000; // copy again if Chrome gets focus within this time
const DONE_LIMIT = 50;

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.otp && sender.tab) deliver(message.otp);
});
chrome.windows.onFocusChanged.addListener(recopyOnFocus);

async function deliver({ id, code, from }) {
  // Two Gmail tabs, or a reloaded one, report the same message: handle it once.
  const { done = [] } = await chrome.storage.session.get("done");
  if (done.includes(id)) return;
  await chrome.storage.session.set({ done: [id, ...done].slice(0, DONE_LIMIT) });

  await copy(code);
  // Some desktops (Wayland compositors such as GNOME) ignore clipboard writes from
  // a window that is not focused, and do not report that, so remember the code and
  // copy it again on focus.
  const focused = (await chrome.windows.getLastFocused().catch(() => null))?.focused;
  if (focused) await chrome.storage.session.remove("pending");
  else await chrome.storage.session.set({ pending: { code, at: Date.now() } });
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icon.png",
    title: `Code ${code} copied`,
    message: focused ? from : `${from}\nIf paste gives something else, click Chrome once and paste again.`,
  });
}

async function recopyOnFocus(windowId) {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  const { pending } = await chrome.storage.session.get("pending");
  if (!pending) return;
  await chrome.storage.session.remove("pending");
  if (Date.now() - pending.at <= RECOPY_MS) await copy(pending.code);
}

// Service workers cannot touch the clipboard; a hidden offscreen page can.
async function copy(text) {
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["CLIPBOARD"],
      justification: "Write the one-time code to the clipboard.",
    });
  }
  await chrome.runtime.sendMessage({ target: "offscreen", copy: text });
}
