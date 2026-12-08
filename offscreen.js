// Hidden page whose only job is the clipboard write the service worker cannot do.
// navigator.clipboard needs a focused document, so this uses execCommand.
chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message.target !== "offscreen") return;
  const box = document.getElementById("text");
  box.value = message.copy;
  box.select();
  reply(document.execCommand("copy"));
  box.value = "";
});
