import {
  headingFromOrientationEvent,
  iosCompassSample,
  isAppleTouchDevice,
  wrapHeading,
} from "../js/qibla.js";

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

function withWindow(stub, run) {
  const previous = globalThis.window;
  globalThis.window = stub;
  try {
    run();
  } finally {
    globalThis.window = previous;
  }
}

assert("wrapHeading keeps north at 0", wrapHeading(0) === 0);
assert("wrapHeading turns -1 into 359", wrapHeading(-1) === 359);
assert("wrapHeading turns 360 into 0", wrapHeading(360) === 0);

assert("iPad desktop UA is treated as Apple touch", isAppleTouchDevice({
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  platform: "MacIntel",
  maxTouchPoints: 5,
}));
assert("desktop Mac without touch is not Apple touch", !isAppleTouchDevice({
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  platform: "MacIntel",
  maxTouchPoints: 0,
}));
assert("iPhone UA is Apple touch", isAppleTouchDevice({
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
  platform: "iPhone",
  maxTouchPoints: 5,
}));

withWindow({ orientation: 0, screen: { orientation: { angle: 0 } } }, () => {
  assert("iOS heading 0 is valid north", headingFromOrientationEvent({
    webkitCompassHeading: 0,
    webkitCompassAccuracy: 12,
  }) === 0);
  assert("iOS heading -1 is rejected", headingFromOrientationEvent({
    webkitCompassHeading: -1,
    webkitCompassAccuracy: 12,
  }) == null);
  assert("iOS uncalibrated accuracy is rejected", headingFromOrientationEvent({
    webkitCompassHeading: 42,
    webkitCompassAccuracy: -1,
  }) == null);
  const invalid = iosCompassSample({ webkitCompassHeading: -1, webkitCompassAccuracy: -1 });
  assert("invalid iOS sample stays uncalibrated", invalid?.present === true && invalid.heading == null);
});

const iPadNav = {
  userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)",
  platform: "iPad",
  maxTouchPoints: 5,
};

withWindow({ orientation: 90, screen: { orientation: { angle: 90 } } }, () => {
  assert("iPad landscape adds window orientation", headingFromOrientationEvent({
    webkitCompassHeading: 10,
    webkitCompassAccuracy: 8,
  }, false, iPadNav) === 100);
});

withWindow({ orientation: -90, screen: { orientation: { angle: 90 } } }, () => {
  assert("iPad landscape prefers window orientation when APIs disagree", headingFromOrientationEvent({
    webkitCompassHeading: 10,
    webkitCompassAccuracy: 8,
  }, false, iPadNav) === 280);
});

assert("relative Android alpha is ignored", headingFromOrientationEvent({
  alpha: 40,
  beta: 70,
  gamma: 0,
  absolute: false,
}, false) == null);

assert("absolute Android heading uses tilt compensation", Number.isFinite(headingFromOrientationEvent({
  alpha: 40,
  beta: 70,
  gamma: 0,
  absolute: true,
}, true)));

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
