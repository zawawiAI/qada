(function () {
  if (window.__qadaInstall) return;
  window.__qadaInstall = { promptEvent: null, installed: false };
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    window.__qadaInstall.promptEvent = event;
    window.dispatchEvent(new Event("qada-installavailable"));
  });
  window.addEventListener("appinstalled", function () {
    window.__qadaInstall.promptEvent = null;
    window.__qadaInstall.installed = true;
    window.dispatchEvent(new Event("qada-appinstalled"));
  });
})();
