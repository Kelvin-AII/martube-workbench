const peakThreshold = 6.5; // m/s² of linear acceleration
const reversalWindow = 480;
const quietPeriod = 500;

function vector(sample) {
  if (!sample || ![sample.x, sample.y, sample.z].some(Number.isFinite)) return null;
  const value = axis => Number.isFinite(sample[axis]) ? sample[axis] : 0;
  return {x: value('x'), y: value('y'), z: value('z')};
}

// Look for two strokes in opposing directions. Sustained shaking stays latched
// until the device is quiet, even if a spin finishes in the meantime.
export function createShakeDetector() {
  let gravity, peak, lastPeak, lastSample, latched;
  function reset() {
    gravity = peak = null;
    lastPeak = lastSample = -Infinity;
    latched = false;
  }
  reset();
  return {
    reset,
    sample(event, time) {
      const dt = time - lastSample;
      if (dt < 0 || dt > 600) reset();
      lastSample = time;
      let linear = vector(event.acceleration);
      if (!linear) {
        const total = vector(event.accelerationIncludingGravity);
        if (!total) return false;
        gravity ??= {...total};
        const blend = 1 - Math.exp(-Math.max(0, Math.min(dt, 100)) / 190);
        for (const axis of ['x', 'y', 'z']) {
          gravity[axis] += (total[axis] - gravity[axis]) * blend;
          total[axis] -= gravity[axis];
        }
        linear = total;
      }
      if (time - lastPeak > quietPeriod) latched = false;
      const length = Math.hypot(linear.x, linear.y, linear.z);
      if (!Number.isFinite(length) || length < peakThreshold) return false;
      lastPeak = time;
      if (latched) return false;
      if (!peak || time - peak.time > reversalWindow) {
        peak = {...linear, length, time};
        return false;
      }
      const dot = peak.x * linear.x + peak.y * linear.y + peak.z * linear.z;
      if (time - peak.time < 40 || dot > -.30 * peak.length * length) return false;
      latched = true;
      peak = null;
      return true;
    },
  };
}

export function createFoodShake(onShake) {
  const api = window.DeviceMotionEvent;
  const detector = createShakeDetector();
  let permission = typeof api?.requestPermission === 'function' ? 'prompt' :
    (api || 'ondevicemotion' in window ? 'granted' : 'unavailable');
  let active = false, listening = false, requesting = false;
  function motion(event) {
    if (detector.sample(event, event.timeStamp)) onShake();
  }
  function sync() {
    const enabled = active && !document.hidden && permission === 'granted';
    if (enabled === listening) return;
    listening = enabled;
    detector.reset();
    if (enabled) window.addEventListener('devicemotion', motion);
    else window.removeEventListener('devicemotion', motion);
  }
  async function requestFromGesture() {
    if (!active || requesting || permission !== 'prompt') return;
    requesting = true;
    try {
      // Call while the menu or hub click still has transient user activation.
      permission = await api.requestPermission();
    } catch {
      // An interrupted or gesture-less request may be retried on the next tap.
    } finally {
      requesting = false;
      sync();
    }
  }
  document.addEventListener('visibilitychange', sync);
  return {
    setActive(value) { active = value; sync(); },
    requestFromGesture,
    destroy() {
      active = false;
      sync();
      document.removeEventListener('visibilitychange', sync);
    },
  };
}
