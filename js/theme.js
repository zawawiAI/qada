(function () {
  if (window.top !== window.self) {
    try {
      window.top.location = window.self.location.href;
    } catch {
      document.documentElement.hidden = true;
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem("qada.pwa.settings.v1") || "{}");
    const theme = saved && (saved.theme === "light" || saved.theme === "dark") ? saved.theme : "system";
    document.documentElement.dataset.theme = theme;
  } catch {
    document.documentElement.dataset.theme = "system";
  }
})();
