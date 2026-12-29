import {
  detectPlatform,
  installationGuide,
  isCoolingDown,
  isStandalone,
  readInstallState,
  safeStorage,
  shouldAutoShow,
  writeInstallState,
  isQuranReader,
} from "../js/install.js";

let passed = 0;
let failed = 0;

function assert(name, condition) {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${name}`);
  }
}

function fakeWindow({ ua, platform, standalone = false, touch = 0, mobile = false, brands = [] }) {
  return {
    navigator: {
      userAgent: ua,
      platform,
      maxTouchPoints: touch,
      standalone,
      userAgentData: { platform, mobile, brands },
    },
    matchMedia(query) {
      return { matches: standalone && query.includes("display-mode: standalone") };
    },
  };
}

const androidChrome = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  platform: "Android",
  mobile: true,
  brands: [{ brand: "Google Chrome" }],
}));
assert("Android Chrome is detected", androidChrome.android && androidChrome.chromium && androidChrome.mobile);

const iphoneSafari = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  platform: "iPhone",
  mobile: true,
}));
assert("iPhone Safari is detected", iphoneSafari.ios && iphoneSafari.safari && !iphoneSafari.ipad);

const ipadSafari = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  platform: "iPad",
  mobile: true,
  touch: 5,
}));
assert("iPad Safari is detected", ipadSafari.ipad && ipadSafari.safari);

const ipadDesktopUa = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  platform: "MacIntel",
  touch: 5,
}));
assert("iPadOS desktop user agent is detected", ipadDesktopUa.ipad && ipadDesktopUa.ios);

const desktopChrome = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  platform: "Windows",
  brands: [{ brand: "Google Chrome" }],
}));
assert("Desktop Chrome on Windows is detected", desktopChrome.windows && desktopChrome.chromium && desktopChrome.desktop);

const desktopEdge = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  platform: "Windows",
  brands: [{ brand: "Microsoft Edge" }],
}));
assert("Microsoft Edge is detected", desktopEdge.edge && desktopEdge.windows);

const firefox = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  platform: "Linux x86_64",
}));
assert("Linux Firefox is detected as unsupported desktop", firefox.linux && firefox.firefox && !firefox.chromium);

const inApp = detectPlatform(fakeWindow({
  ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0",
  platform: "iPhone",
  mobile: true,
}));
assert("Instagram in-app browser is detected", inApp.inApp && inApp.ios);

assert("Standalone display mode is detected", isStandalone(fakeWindow({
  ua: "Mozilla/5.0",
  platform: "iPhone",
  standalone: true,
})));

const iosGuide = installationGuide(iphoneSafari, false);
assert("iOS guide uses Add to Home Screen steps", iosGuide.mode === "ios" && iosGuide.steps.length === 3 && !iosGuide.canNativeInstall);

const androidNative = installationGuide(androidChrome, true);
assert("Android native prompt offers Install App", androidNative.mode === "native" && androidNative.canNativeInstall);

const androidManual = installationGuide(androidChrome, false);
assert("Android without prompt uses manual instructions", androidManual.mode === "android-manual" && androidManual.steps.length === 3);

const desktopNative = installationGuide(desktopChrome, true);
assert("Desktop Chrome uses the native install prompt", desktopNative.canNativeInstall);

const inAppGuide = installationGuide(inApp, false);
assert("In-app browsers are told to open a real browser", inAppGuide.mode === "in-app");

const installedGuide = installationGuide({ ...iphoneSafari, standalone: true }, false);
assert("Standalone sessions show the installed state", installedGuide.mode === "installed");

assert("Auto popup waits for a free, eligible session", shouldAutoShow({
  standalone: false,
  coolingDown: false,
  alreadyShown: false,
  busy: false,
}));
assert("Auto popup stays hidden in standalone mode", !shouldAutoShow({
  standalone: true,
  coolingDown: false,
  alreadyShown: false,
  busy: false,
}));
assert("Auto popup stays hidden during the seven-day cooldown", !shouldAutoShow({
  standalone: false,
  coolingDown: true,
  alreadyShown: false,
  busy: false,
}));
assert("Auto popup does not repeat after it has already appeared", !shouldAutoShow({
  standalone: false,
  coolingDown: false,
  alreadyShown: true,
  busy: false,
}));
assert("Auto popup waits while a critical interaction is open", !shouldAutoShow({
  standalone: false,
  coolingDown: false,
  alreadyShown: false,
  busy: true,
}));

const store = safeStorage({
  data: {},
  getItem(key) { return this.data[key] ?? null; },
  setItem(key, value) { this.data[key] = String(value); },
  removeItem(key) { delete this.data[key]; },
});
writeInstallState(store, { dismissedUntil: Date.now() + 7 * 24 * 60 * 60 * 1000 });
assert("Maybe Later stores a seven-day cooldown", isCoolingDown(readInstallState(store)));
writeInstallState(store, { dismissedUntil: Date.now() - 1000 });
assert("Expired cooldown allows the popup again", !isCoolingDown(readInstallState(store)));

const blocked = safeStorage({
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); },
});
writeInstallState(blocked, { dismissedUntil: Date.now() + 1000 });
assert("Blocked localStorage falls back to memory", isCoolingDown(readInstallState(blocked)));
assert("Quran reader routes are treated as reading views", isQuranReader("#/quran") && isQuranReader("#/quran/2/255"));
assert("Home is not treated as the Quran reader", !isQuranReader("#/") && !isQuranReader("#/appearance"));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
