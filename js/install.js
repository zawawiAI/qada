const STORE_KEY = "qada.pwa.install.v1";
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const ENGAGE_MS = 5000;
const BUSY_RETRY_MS = 1500;

const ICONS = {
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2 8.8 6.4l1.4 1.4L11 6.99V15h2V6.99l.8.81 1.4-1.4L12 3.2ZM6 10v9a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9h-2v9H8v-9H6Z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.2 16.2 5.5 12.5l-1.4 1.4 5.1 5.1 10-10-1.4-1.4-8.6 8.6Z"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>`,
  browser: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 4v8h16V9H4Zm2-2.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Zm2.4 0a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z"/></svg>`,
};

let started = false;
let root = null;
let promptEvent = null;
let autoShown = false;
let engageTimer = 0;
let busyTimer = 0;
let lastFocus = null;
let storage = null;
let manualPopup = false;
const listeners = [];

function memoryStorage() {
  const map = new Map();
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
  };
}

export function safeStorage(candidate) {
  try {
    const probe = "__qada_install_probe__";
    candidate.setItem(probe, "1");
    candidate.removeItem(probe);
    return candidate;
  } catch {
    return memoryStorage();
  }
}

export function readInstallState(store = storage || memoryStorage()) {
  try {
    const raw = store.getItem(STORE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    return {
      dismissedUntil: Number(data.dismissedUntil) || 0,
      installed: Boolean(data.installed),
    };
  } catch {
    return { dismissedUntil: 0, installed: false };
  }
}

export function writeInstallState(store, patch) {
  const next = { ...readInstallState(store), ...patch };
  try {
    store.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    /* Keep going when storage is blocked. */
  }
  return next;
}

export function isCoolingDown(state, now = Date.now()) {
  return Number(state?.dismissedUntil) > now;
}

export function isStandalone(win = globalThis) {
  const nav = win.navigator || {};
  if (nav.standalone === true) return true;
  const modes = ["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"];
  return modes.some((mode) => {
    try {
      return Boolean(win.matchMedia && win.matchMedia(`(display-mode: ${mode})`).matches);
    } catch {
      return false;
    }
  });
}

export function detectPlatform(win = globalThis) {
  const nav = win.navigator || {};
  const ua = String(nav.userAgent || "");
  const brands = nav.userAgentData?.brands || [];
  const platform = String(nav.userAgentData?.platform || nav.platform || "");
  const touchPoints = Number(nav.maxTouchPoints) || 0;
  const iPadOS = /Mac/i.test(platform) && touchPoints > 1;
  const ios = /iPhone|iPad|iPod/i.test(ua) || iPadOS;
  const android = /Android/i.test(ua) || /Android/i.test(platform);
  const windows = /Win/i.test(platform) || /Windows/i.test(ua);
  const mac = !ios && (/Mac/i.test(platform) || /Mac OS X/i.test(ua));
  const linux = !android && !ios && (/Linux/i.test(platform) || /Linux/i.test(ua));
  const inApp = /(FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|Snapchat|TikTok|BytedanceWebview|WhatsApp|GSA\/)/i.test(ua);
  const chromium = brands.some((item) => /Chromium|Google Chrome|Microsoft Edge/i.test(item.brand)) || /Chrome|Chromium|CriOS|Edg/i.test(ua);
  const edge = /Edg/i.test(ua) || brands.some((item) => /Microsoft Edge/i.test(item.brand));
  const firefox = /Firefox|FxiOS/i.test(ua);
  const safari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/i.test(ua);
  const mobileHint = Boolean(nav.userAgentData?.mobile);
  const mobile = ios || android || mobileHint;
  let os = "unknown";
  if (ios) os = iPadOS || /iPad/i.test(ua) ? "ipados" : "ios";
  else if (android) os = "android";
  else if (windows) os = "windows";
  else if (mac) os = "macos";
  else if (linux) os = "linux";
  return {
    os,
    ios,
    ipad: os === "ipados",
    android,
    windows,
    mac,
    linux,
    mobile,
    desktop: !mobile,
    inApp,
    safari,
    chromium,
    edge,
    firefox,
    standalone: isStandalone(win),
    promptSupported: "onbeforeinstallprompt" in win || Boolean(win.__qadaInstall),
  };
}

export function installationGuide(platform, promptReady) {
  if (platform.standalone) {
    return {
      mode: "installed",
      title: "Qada' is installed",
      body: "This device is already running Qada' from the Home Screen.",
      steps: [],
      canNativeInstall: false,
    };
  }
  if (platform.inApp) {
    return {
      mode: "in-app",
      title: "Open Qada' in your browser",
      body: platform.ios || platform.ipad
        ? "This in-app browser cannot add Qada' to the Home Screen. Open the page in Safari, then install it."
        : "This in-app browser cannot install Qada'. Open the page in Chrome or Edge, then install it.",
      steps: [
        { icon: "menu", text: "Open the browser menu in this app." },
        { icon: "browser", text: platform.ios || platform.ipad ? "Choose Open in Safari." : "Choose Open in Chrome or another browser." },
        { icon: "plus", text: "Then add Qada' to the Home Screen." },
      ],
      canNativeInstall: false,
    };
  }
  if (promptReady) {
    return {
      mode: "native",
      title: "Install Qada'",
      body: "Add Qada' to this device for a full-screen app, faster return visits, and offline Quran reading.",
      steps: [],
      canNativeInstall: true,
    };
  }
  if (platform.ios || platform.ipad) {
    return {
      mode: "ios",
      title: "Add Qada' to Home Screen",
      body: "iPhone and iPad install Qada' from the Share menu. The browser cannot start that install for you.",
      steps: [
        { icon: "share", text: "Tap the Share button or open the browser menu." },
        { icon: "plus", text: "Select Add to Home Screen." },
        { icon: "check", text: "Confirm by tapping Add." },
      ],
      canNativeInstall: false,
    };
  }
  if (platform.android) {
    return {
      mode: "android-manual",
      title: "Install Qada'",
      body: "Chrome can install Qada' from the browser menu when the automatic prompt is not available.",
      steps: [
        { icon: "menu", text: "Tap the Chrome menu." },
        { icon: "plus", text: "Tap Install app or Add to Home screen." },
        { icon: "check", text: "Confirm Install." },
      ],
      canNativeInstall: false,
    };
  }
  if (platform.safari && platform.mac) {
    return {
      mode: "safari-mac",
      title: "Add Qada' to Dock",
      body: "Safari on Mac can keep Qada' in the Dock as an app.",
      steps: [
        { icon: "share", text: "Open the Share menu or the File menu." },
        { icon: "plus", text: "Choose Add to Dock." },
        { icon: "check", text: "Confirm Add." },
      ],
      canNativeInstall: false,
    };
  }
  if (platform.firefox) {
    return {
      mode: "manual",
      title: "Install Qada'",
      body: "This browser may not offer a full install prompt. Chrome or Edge can install Qada' as an app.",
      steps: [
        { icon: "browser", text: "Open Qada' in Chrome or Edge for the install prompt." },
        { icon: "menu", text: "Or use this browser menu and look for Install or Add to Home Screen." },
      ],
      canNativeInstall: false,
    };
  }
  return {
    mode: "desktop-manual",
    title: "Install Qada'",
    body: "Use the browser install control when it appears, or follow the menu steps below.",
    steps: [
      { icon: "browser", text: "Look for the install icon in the address bar." },
      { icon: "menu", text: "Or open the browser menu and choose Install Qada' or Apps → Install this site." },
      { icon: "check", text: "Confirm the install." },
    ],
    canNativeInstall: false,
  };
}

export function shouldAutoShow({ standalone, coolingDown, alreadyShown, busy }) {
  return !standalone && !coolingDown && !alreadyShown && !busy;
}

function currentPrompt() {
  return promptEvent || globalThis.__qadaInstall?.promptEvent || null;
}

export function isQuranReader(hash = globalThis.location?.hash || "") {
  return /^#\/quran(?:\/|$)/.test(hash);
}

function isBusy() {
  const playing = document.getElementById("now-playing");
  if (playing && !playing.hidden) return true;
  if (document.querySelector(".qibla")) return true;
  if (document.querySelector(".scrim")) return true;
  if (isQuranReader()) return true;
  const active = document.activeElement;
  if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return true;
  return false;
}

function on(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  listeners.push([target, type, handler, options]);
}

function stepList(steps) {
  if (!steps.length) return "";
  return `<ol class="install-steps">${steps.map((step, index) => `
    <li>
      <span class="install-step-icon">${ICONS[step.icon] || ICONS.plus}</span>
      <span><strong>Step ${index + 1}</strong>${step.text}</span>
    </li>`).join("")}</ol>`;
}

function renderPopup(guide) {
  const installLabel = guide.canNativeInstall ? "Install App" : "Got it";
  return `
    <div class="install-scrim" data-install="later"></div>
    <div class="install-sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" aria-describedby="install-desc" tabindex="-1">
      <button type="button" class="install-close" data-install="later" aria-label="Close">Close</button>
      <div class="install-brand">
        <img src="./icons/icon-192.png?v=2" width="56" height="56" alt="">
        <div>
          <p class="install-kicker">Qada'</p>
          <h2 id="install-title">${guide.title}</h2>
        </div>
      </div>
      <p id="install-desc">${guide.body}</p>
      ${stepList(guide.steps)}
      <div class="install-actions">
        ${guide.mode === "installed" ? "" : `<button type="button" class="primary" data-install="${guide.canNativeInstall ? "install" : "later"}">${installLabel}</button>`}
        <button type="button" class="ghost install-later" data-install="later">${guide.mode === "installed" ? "Close" : "Maybe Later"}</button>
      </div>
    </div>`;
}

function focusables() {
  return [...root.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
    .filter((el) => !el.disabled && el.offsetParent !== null);
}

function trapFocus(event) {
  if (!root || root.hidden || event.key !== "Tab") return;
  const items = focusables();
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function onKey(event) {
  if (!root || root.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closePopup({ persist: true });
    return;
  }
  trapFocus(event);
}

function ensureRoot() {
  if (root) return root;
  root = document.createElement("div");
  root.className = "install-root";
  root.hidden = true;
  document.body.appendChild(root);
  root.addEventListener("click", onRootClick);
  return root;
}

function openPopup({ manual = false } = {}) {
  const platform = detectPlatform(window);
  if (platform.standalone && !manual) return false;
  const guide = installationGuide(platform, Boolean(currentPrompt()));
  if (!manual && platform.standalone) return false;
  ensureRoot();
  lastFocus = document.activeElement;
  root.hidden = false;
  root.dataset.layout = platform.mobile ? "sheet" : "modal";
  root.innerHTML = renderPopup(guide);
  requestAnimationFrame(() => root.classList.add("open"));
  const dialog = root.querySelector(".install-sheet");
  dialog?.focus();
  manualPopup = manual;
  if (!manual) autoShown = true;
  return true;
}

function closePopup({ persist = false, installed = false } = {}) {
  if (!root || root.hidden) return;
  root.classList.remove("open");
  root.classList.add("closing");
  const finish = () => {
    if (!root) return;
    root.hidden = true;
    root.classList.remove("closing");
    root.innerHTML = "";
    manualPopup = false;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  };
  window.setTimeout(finish, 180);
  if (installed) writeInstallState(storage, { installed: true, dismissedUntil: 0 });
  else if (persist) writeInstallState(storage, { dismissedUntil: Date.now() + COOLDOWN_MS });
}

async function runNativeInstall() {
  const event = currentPrompt();
  if (!event) {
    openPopup({ manual: true });
    return;
  }
  promptEvent = null;
  if (globalThis.__qadaInstall) globalThis.__qadaInstall.promptEvent = null;
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice?.outcome === "accepted") closePopup({ installed: true });
  } catch {
    openPopup({ manual: true });
  }
}

function onRootClick(event) {
  const el = event.target.closest("[data-install]");
  if (!el) return;
  const action = el.dataset.install;
  if (action === "install") runNativeInstall();
  if (action === "later") closePopup({ persist: true });
}

function scheduleAutoShow() {
  window.clearTimeout(engageTimer);
  window.clearTimeout(busyTimer);
  engageTimer = window.setTimeout(tryAutoShow, ENGAGE_MS);
}

function tryAutoShow() {
  const platform = detectPlatform(window);
  const state = readInstallState(storage);
  if (state.installed && !currentPrompt()) return;
  if (!shouldAutoShow({
    standalone: platform.standalone,
    coolingDown: isCoolingDown(state),
    alreadyShown: autoShown,
    busy: isBusy(),
  })) {
    if (!platform.standalone && !autoShown && !isCoolingDown(state) && isBusy()) {
      busyTimer = window.setTimeout(tryAutoShow, BUSY_RETRY_MS);
    }
    return;
  }
  openPopup({ manual: false });
}

export function openInstallAssistant() {
  openPopup({ manual: true });
}

export function startInstallAssistant() {
  if (started || typeof window === "undefined" || typeof document === "undefined") return;
  started = true;
  try {
    storage = safeStorage(window.localStorage);
  } catch {
    storage = memoryStorage();
  }
  promptEvent = currentPrompt();
  on(window, "qada-installavailable", () => {
    promptEvent = currentPrompt();
    writeInstallState(storage, { installed: false });
    if (root && !root.hidden) openPopup({ manual: true });
  });
  on(window, "qada-appinstalled", () => {
    promptEvent = null;
    closePopup({ installed: true });
  });
  on(window, "beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    if (globalThis.__qadaInstall) globalThis.__qadaInstall.promptEvent = event;
    writeInstallState(storage, { installed: false });
  });
  on(window, "appinstalled", () => {
    promptEvent = null;
    closePopup({ installed: true });
  });
  on(document, "keydown", onKey);
  on(window, "hashchange", () => {
    if (!manualPopup && root && !root.hidden && isQuranReader()) closePopup({ persist: false });
  });
  if (!detectPlatform(window).standalone) scheduleAutoShow();
}

export function stopInstallAssistant() {
  window.clearTimeout(engageTimer);
  window.clearTimeout(busyTimer);
  for (const [target, type, handler, options] of listeners) {
    target.removeEventListener(type, handler, options);
  }
  listeners.length = 0;
  started = false;
}
