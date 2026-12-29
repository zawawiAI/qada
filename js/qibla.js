const DEG = Math.PI / 180;

export function wrapHeading(value) {
  return ((Number(value) % 360) + 360) % 360;
}

export function isAppleTouchDevice(nav = globalThis.navigator) {
  const ua = nav?.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return nav?.platform === "MacIntel" && Number(nav?.maxTouchPoints) > 1;
}

export function screenOrientationAngle(nav = globalThis.navigator) {
  const legacy = window.orientation;
  const modern = window.screen?.orientation?.angle;
  if (isAppleTouchDevice(nav) && typeof legacy === "number" && Number.isFinite(legacy)) return legacy;
  if (typeof modern === "number" && Number.isFinite(modern)) return modern;
  if (typeof legacy === "number" && Number.isFinite(legacy)) return legacy;
  return 0;
}

export function smoothHeading(previous, next, amount = 0.22) {
  if (previous == null || !Number.isFinite(previous)) return wrapHeading(next);
  const delta = ((wrapHeading(next) - previous + 540) % 360) - 180;
  return wrapHeading(previous + delta * amount);
}

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function uprightPose(beta, gamma) {
  return Math.abs(beta || 0) >= 35 || Math.abs(gamma || 0) >= 35;
}

export function tiltCompensatedHeading(alpha, beta, gamma) {
  if (!finite(alpha)) return null;
  if (!finite(beta) || !finite(gamma) || !uprightPose(beta, gamma)) {
    return wrapHeading(360 - alpha);
  }
  const x = beta * DEG;
  const y = gamma * DEG;
  const z = alpha * DEG;
  const cX = Math.cos(x);
  const cY = Math.cos(y);
  const cZ = Math.cos(z);
  const sX = Math.sin(x);
  const sY = Math.sin(y);
  const sZ = Math.sin(z);
  const vx = -cZ * sY - sZ * sX * cY;
  const vy = -sZ * sY + cZ * sX * cY;
  if (vx === 0 && vy === 0) return wrapHeading(360 - alpha);
  return wrapHeading(Math.atan2(vx, vy) / DEG);
}

export function iosCompassSample(event, nav = globalThis.navigator) {
  if (!event || !("webkitCompassHeading" in event)) return null;
  const heading = event.webkitCompassHeading;
  const accuracy = event.webkitCompassAccuracy;
  if (!finite(heading) || heading < 0) {
    return { heading: null, calibrated: false, present: true };
  }
  if (finite(accuracy) && accuracy < 0) {
    return { heading: null, calibrated: false, present: true };
  }
  return {
    heading: wrapHeading(heading + screenOrientationAngle(nav)),
    calibrated: true,
    present: true,
  };
}

export function headingFromOrientationEvent(event, absoluteEvent = false, nav = globalThis.navigator) {
  const ios = iosCompassSample(event, nav);
  if (ios) return ios.heading;
  if (!absoluteEvent && event?.absolute !== true) return null;
  const heading = tiltCompensatedHeading(event.alpha, event.beta, event.gamma);
  if (heading == null) return null;
  if (uprightPose(event.beta, event.gamma)) return heading;
  return wrapHeading(heading + screenOrientationAngle(nav));
}

function rotateByQuaternion(vector, quaternion) {
  const [qx, qy, qz, qw] = quaternion;
  const [vx, vy, vz] = vector;
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

export function headingFromQuaternion(quaternion) {
  if (!Array.isArray(quaternion) || quaternion.length < 4 || quaternion.some((value) => !finite(value))) return null;
  const back = rotateByQuaternion([0, 0, -1], quaternion);
  if (Math.hypot(back[0], back[1]) >= 0.28) {
    return wrapHeading(Math.atan2(back[0], back[1]) / DEG);
  }
  const top = rotateByQuaternion([0, 1, 0], quaternion);
  if (Math.hypot(top[0], top[1]) < 0.05) return null;
  return wrapHeading(Math.atan2(top[0], top[1]) / DEG);
}

export function cameraErrorMessage(error) {
  const name = error?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission was denied.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is in use or unavailable.";
  }
  if (name === "SecurityError") {
    return "Camera needs HTTPS and permission.";
  }
  return "Camera is unavailable.";
}

function permissionDenied(error) {
  return ["NotAllowedError", "PermissionDeniedError", "SecurityError"].includes(error?.name);
}

async function tryCamera(constraints) {
  return navigator.mediaDevices.getUserMedia(constraints);
}

export async function openRearCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    const error = new Error("Camera is unavailable on this device or browser.");
    error.name = "NotSupportedError";
    throw error;
  }

  const attempts = [
    { audio: false, video: { facingMode: { ideal: "environment" } } },
    { audio: false, video: { facingMode: "environment" } },
  ];
  let lastError = null;

  for (const constraints of attempts) {
    try {
      return await tryCamera(constraints);
    } catch (error) {
      lastError = error;
      if (permissionDenied(error)) throw error;
    }
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((device) => device.kind === "videoinput" && device.deviceId);
    const rear = cameras.find((device) => /back|rear|environment|trás|trasera|后置|背面/i.test(device.label));
    const ordered = rear ? [rear, ...cameras.filter((device) => device !== rear)] : cameras;
    for (const device of ordered) {
      try {
        return await tryCamera({ audio: false, video: { deviceId: { exact: device.deviceId } } });
      } catch (error) {
        lastError = error;
        if (permissionDenied(error)) throw error;
      }
    }
  } catch (error) {
    lastError = error;
    if (permissionDenied(error)) throw error;
  }

  try {
    return await tryCamera({ audio: false, video: true });
  } catch (error) {
    throw error || lastError;
  }
}

export async function requestCompassPermission() {
  if (typeof DeviceOrientationEvent?.requestPermission === "function") {
    let permission;
    if (isAppleTouchDevice()) {
      permission = await DeviceOrientationEvent.requestPermission();
    } else {
      try {
        permission = await DeviceOrientationEvent.requestPermission(true);
      } catch {
        permission = await DeviceOrientationEvent.requestPermission();
      }
    }
    if (permission !== "granted") {
      throw new Error("Compass permission was denied. Allow Motion & Orientation Access, then try again.");
    }
  }
  if (typeof DeviceMotionEvent?.requestPermission === "function") {
    try {
      await DeviceMotionEvent.requestPermission();
    } catch {
      /* Motion permission is optional for heading. */
    }
  }
}

export function startQiblaCompass(onHeading, options = {}) {
  let stopped = false;
  let gotAbsolute = false;
  let sensor = null;
  let smoothed = null;
  const onUncalibrated = typeof options.onUncalibrated === "function" ? options.onUncalibrated : null;

  const emit = (heading) => {
    if (stopped || !finite(heading)) return;
    smoothed = smoothHeading(smoothed, heading);
    onHeading(smoothed);
  };

  const onAbsolute = (event) => {
    const heading = headingFromOrientationEvent(event, true);
    if (heading == null) return;
    gotAbsolute = true;
    emit(heading);
  };

  const onRelative = (event) => {
    const ios = iosCompassSample(event);
    if (ios) {
      if (ios.heading == null) {
        onUncalibrated?.();
        return;
      }
      emit(ios.heading);
      return;
    }
    if (gotAbsolute) return;
    const heading = headingFromOrientationEvent(event, false);
    if (heading != null) {
      gotAbsolute = true;
      emit(heading);
    }
  };

  window.addEventListener("deviceorientationabsolute", onAbsolute);
  window.addEventListener("deviceorientation", onRelative);

  if ("AbsoluteOrientationSensor" in window) {
    try {
      sensor = new window.AbsoluteOrientationSensor({ frequency: 30, referenceFrame: "device" });
      sensor.addEventListener("reading", () => {
        if (gotAbsolute) return;
        emit(headingFromQuaternion(sensor.quaternion));
      });
      sensor.addEventListener("error", () => {
        sensor = null;
      });
      sensor.start();
    } catch {
      sensor = null;
    }
  }

  return {
    stop() {
      stopped = true;
      window.removeEventListener("deviceorientationabsolute", onAbsolute);
      window.removeEventListener("deviceorientation", onRelative);
      try {
        sensor?.stop();
      } catch {
        /* Sensor already stopped. */
      }
      sensor = null;
    },
    hasHeading() {
      return smoothed != null;
    },
  };
}
