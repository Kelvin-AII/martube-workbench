import { createGravitySand } from './gravity-sand.js';

const RAD = Math.PI / 180;
const DOWN = {x: 0, y: 1, z: 0};

function permissionAPI() {
  return [window.DeviceOrientationEvent, window.DeviceMotionEvent]
    .find(api => typeof api?.requestPermission === 'function');
}

export function gravityPermissionRequired() {
  return Boolean(permissionAPI());
}

// Device orientation uses intrinsic Z-X-Y rotations. Canvas +Y points down.
// Heading (alpha) does not affect the direction of gravity.
export function orientationGravity(beta, gamma) {
  const b = beta * RAD, g = gamma * RAD;
  return {x: Math.cos(b) * Math.sin(g), y: Math.sin(b), z: -Math.cos(b) * Math.cos(g)};
}

export function rotateForScreen({x,y,z}, degrees) {
  const c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD);
  return {x: x*c + y*s, y: -x*s + y*c, z};
}

// Inverse of the case's world Y-X-Z transform. Only the two axes in the
// display plane can accelerate the grains. Keep a flat phone at zero tilt.
export function projectOnCase({x,y,z}, pose) {
  if (!pose || !pose.active) return {x, y};
  const {yaw,pitch,roll} = pose;
  const vx = x*Math.cos(yaw) - z*Math.sin(yaw);
  const vz = x*Math.sin(yaw) + z*Math.cos(yaw);
  const vy = -y*Math.cos(pitch) + vz*Math.sin(pitch);
  return {x: vx*Math.cos(roll) + vy*Math.sin(roll), y: vx*Math.sin(roll) - vy*Math.cos(roll)};
}

export function createGravityExperience(canvas, {getCasePose=()=>null, onInputState=()=>{}}={}) {
  const sand = createGravitySand(canvas);
  const stage = canvas.closest('#case-stage');
  let permission = gravityPermissionRequired() ? 'prompt' :
    (window.DeviceOrientationEvent || window.DeviceMotionEvent ? 'granted' : 'unavailable');
  let active = false, destroyed = false, listening = false, request = null;
  let sensor = null, sensorSource = null, orientationTime = -Infinity;
  let source = 'rest', gravity = {x:0, y:1}, manual = false;
  let drag = null, manualSensor = null, previousPose = null, reported = '';
  let gravityEstimate = null;

  function getState() {
    return {active, permission, source, gravity:{...gravity}, simulation:sand.getState()};
  }
  function report() {
    const key = [active,permission,source].join('/');
    if (!destroyed && reported !== key) {
      reported = key;
      onInputState(getState());
    }
  }
  function apply(vector, input) {
    const norm = Math.max(1, Math.hypot(vector.x, vector.y));
    const next = {x:vector.x/norm, y:vector.y/norm};
    const sensorInput = input === 'orientation' || input === 'motion';
    if (source === input && sensorInput && Math.hypot(next.x-gravity.x, next.y-gravity.y) < .012) return;
    gravity = next;
    source = input;
    sand.setGravity(gravity.x, gravity.y);
    report();
  }
  function refresh() {
    if (!active || document.hidden || manual) return;
    const angle = window.screen.orientation?.angle ?? window.orientation ?? 0;
    const pose = getCasePose();
    const world = sensor ? rotateForScreen(sensor, angle) : DOWN;
    apply(projectOnCase(world, pose), sensorSource || (pose?.active ? 'case' : 'rest'));
  }
  function acceptSensor(vector, input) {
    sensor = vector;
    sensorSource = input;
    if (manual) {
      if (drag) return;
      manualSensor ??= vector;
      if (Math.hypot(vector.x-manualSensor.x, vector.y-manualSensor.y, vector.z-manualSensor.z) < .12) return;
      manual = false;
    }
    refresh();
  }
  function orientation(e) {
    if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    orientationTime = performance.now();
    acceptSensor(orientationGravity(e.beta, e.gamma), 'orientation');
  }
  function motion(e) {
    const accel = e.accelerationIncludingGravity;
    let linear = e.acceleration;
    const dt = Math.max(.008, Math.min(.06, (e.interval || 16) / 1000));
    if (!Number.isFinite(linear?.x) && Number.isFinite(accel?.x) && Number.isFinite(accel?.y)) {
      gravityEstimate ??= {x:accel.x,y:accel.y,z:accel.z ?? 0};
      linear = {};
      for (const axis of ['x','y','z']) {
        const value = accel[axis] ?? 0;
        gravityEstimate[axis] += (value - gravityEstimate[axis]) * (1 - Math.exp(-dt / .23));
        linear[axis] = value - gravityEstimate[axis];
      }
    }
    if (!drag && [linear?.x,linear?.y].every(Number.isFinite) && Math.hypot(linear.x,linear.y,linear.z || 0) > 1.6) {
      const angle = window.screen.orientation?.angle ?? window.orientation ?? 0;
      const acceleration = rotateForScreen({x:-linear.x,y:linear.y,z:-(linear.z || 0)},angle);
      const plane = projectOnCase(acceleration,getCasePose());
      sand.shake(plane.x * dt * 2, plane.y * dt * 2, acceleration.z * dt);
    }
    if (performance.now() - orientationTime < 650) return;
    if (!accel || !Number.isFinite(accel.x) || !Number.isFinite(accel.y)) return;
    // A stationary accelerometer measures support force opposite to gravity.
    const component = key => ((accel[key] ?? 0) - (linear?.[key] ?? 0)) / 9.80665;
    const vector = {x:-component('x'), y:component('y'), z:-component('z')};
    if (Object.values(vector).every(Number.isFinite)) acceptSensor(vector, 'motion');
  }
  function sync() {
    const visible = active && !document.hidden;
    const shouldListen = visible && permission === 'granted';
    if (listening !== shouldListen) {
      listening = shouldListen;
      if (listening) {
        window.addEventListener('deviceorientation', orientation);
        window.addEventListener('devicemotion', motion);
      } else {
        window.removeEventListener('deviceorientation', orientation);
        window.removeEventListener('devicemotion', motion);
        orientationTime = -Infinity;
        gravityEstimate = null;
      }
    }
    sand.setActive(visible);
    refresh();
    report();
  }
  function activateSensor() {
    if (request) return request;
    if (permission !== 'prompt' || !active || destroyed) return Promise.resolve(permission);
    const api = permissionAPI();
    permission = 'requesting';
    report();
    let response;
    try { response = api.requestPermission(); } // Must run inside the originating click.
    catch { response = 'denied'; }
    request = Promise.resolve(response).catch(()=>'denied').then(result=>{
      permission = result === 'granted' ? 'granted' : 'denied';
      request = null;
      if (!destroyed) sync();
      return permission;
    });
    return request;
  }
  function localPoint(e) {
    const mapped = canvas.closest('#screen-anchor')?.caseScreenPoint?.(e.clientX,e.clientY);
    if (mapped) return mapped;
    const box = canvas.getBoundingClientRect();
    return {x:(e.clientX-box.left)/Math.max(box.width,1), y:(e.clientY-box.top)/Math.max(box.height,1)};
  }
  function pointerDown(e) {
    if (!active || drag || !e.isPrimary || e.button !== 0) return;
    drag = {...localPoint(e), id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  }
  function pointerMove(e) {
    if (drag?.id !== e.pointerId) return;
    const p = localPoint(e), x = p.x-drag.x, y = p.y-drag.y;
    const distance = Math.hypot(x,y);
    if (distance < .022) return;
    manual = true;
    const scale = 1/Math.max(.18, distance);
    apply({x:x*scale, y:y*scale}, 'drag');
  }
  function finishDrag(e) {
    if (!drag || (e?.pointerId != null && e.pointerId !== drag.id)) return;
    const id = drag.id;
    drag = null;
    manualSensor = sensor;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function poseChanged() {
    const p = getCasePose();
    const key = p?.active ? [p.yaw,p.pitch,p.roll].join('/') : '';
    if (previousPose !== null && previousPose !== key && !drag) manual = false;
    previousPose = key;
    refresh();
  }
  function screenRotated() {
    if (sensor && !drag) manual = false;
    refresh();
  }
  const handlers = [
    [canvas,'pointerdown',pointerDown], [canvas,'pointermove',pointerMove], [canvas,'pointerup',finishDrag],
    [canvas,'pointercancel',finishDrag], [canvas,'lostpointercapture',finishDrag], [window,'blur',finishDrag],
    [stage,'caseposechange',poseChanged], [window,'resize',poseChanged],
    [window,'orientationchange',screenRotated], [window.screen.orientation,'change',screenRotated], [document,'visibilitychange',sync],
  ];
  for (const [target,type,handler] of handlers) target?.addEventListener(type,handler);
  return {
    getState, activateSensor,
    tilt(x, y) { manual = true; manualSensor = null; apply({x,y}, 'button'); },
    setActive(value) {
      const next = Boolean(value);
      if (destroyed || active === next) return;
      active = next;
      if (!next) finishDrag();
      else poseChanged();
      sync();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true; active = false; finishDrag(); sync();
      for (const [target,type,handler] of handlers) target?.removeEventListener(type,handler);
      sand.destroy();
    },
  };
}
