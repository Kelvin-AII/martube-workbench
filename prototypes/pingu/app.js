import { materials } from './materials.js';
import { createCaseExterior, createSquishEngine } from './engine.bundle.js';
import { createGravityExperience } from './gravity-input.js';
import { createFoodSpinner } from './food-spinner.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const screen = $('#touchscreen');
const canvas = $('#squish-canvas');
const wallpapers = [
  { id: 'kitchen', name: '晨间面包房', image: './assets/pingu-kitchen.webp' },
  { id: 'skate', name: '冰上散步', image: './assets/pingu-skate.webp' },
  { id: 'night', name: '极夜星光', image: './assets/pingu-night.webp' },
];

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* Embedded WebViews may disable persistence. */ }
}
function storedIndex(list, key, fallback) {
  const index = list.findIndex((item) => item.id === read(key));
  return index < 0 ? fallback : index;
}
function storedNumber(key, fallback, max) {
  const raw = read(key);
  const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : fallback;
}
const isMode = (value) => ['wallpaper','squish','sand','food','volume','launcher'].includes(value);
const params = new URLSearchParams(location.search);
const component = params.get('component');
const embedded = document.documentElement.classList.contains('device-embed') &&
  ['wallpaper', 'sand', 'food', 'volume'].includes(component);
let embeddedPaused = false;
if (embedded) document.body.dataset.component = component;
const validCover = value => ['none','apple','flower'].includes(value);
const initialVariant = params.get('case') ?? read('pingu-case');
let caseVariant = initialVariant === 'round' ? 'round' : 'classic';
const initialCover = params.get('case') === 'round' ? params.get('cover') : read('pingu-round-cover');
let roundCover = validCover(initialCover) ? initialCover : 'none';
let mode = 'wallpaper';
let wallpaperSwipe = null;
if (read('martube-ball') === 'mochi') save('martube-ball', 'blocks');
let selectedIndex = storedIndex(materials, 'martube-ball', 1);
let wallpaperIndex = storedIndex(wallpapers, 'martube-wallpaper', 0);
let focusLocked = false;
let unlockTap = null;
let suppressUnlockClick = false;
let volume = storedNumber('nienie-volume', read('nienie-sound') === 'false' ? 0 : .65, 1);
let lastVolume = storedNumber('nienie-last-volume', volume || .65, 1) || .65;
let interactionMode = 'squish';
let engine, caseExterior, gravityExperience, foodSpinner, noticeTimer, pendingScene, activeMaterialId;
let pure = embedded || params.get('screen') === '1';
let powered = true, lidOpen = false;
const displayActive = () => !embeddedPaused && (pure || (powered && !lidOpen));

function notify(message) {
  const notice = $('#screen-announcement');
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.toggle('is-visible', Boolean(message));
  if (message) noticeTimer = setTimeout(() => { notice.classList.remove('is-visible'); notice.textContent = ''; }, 1700);
}
function icon(button, id) { button.querySelector('use').setAttribute('href', '#i-' + id); }
function caption(button, label) { button.title = label; button.setAttribute('aria-label', label); }
function pressed(button, selected) {
  button.classList.toggle('is-selected', selected);
  button.setAttribute('aria-pressed', String(selected));
}
function updateVolume() {
  const percent = Math.round(volume * 100);
  const mute = $('#volume-mute');
  icon(mute, volume ? 'volume' : 'mute');
  caption(mute, volume ? '静音' : '恢复声音');
  mute.setAttribute('aria-pressed', String(!volume));
  $('#watch-volume').value = String(percent);
  $('#watch-volume').setAttribute('aria-valuetext', percent + '%');
  $('#volume-value').value = percent + '%';
}
function setVolume(value) {
  if (!Number.isFinite(Number(value))) return;
  volume = Math.max(0, Math.min(1, Number(value)));
  if (volume > 0) lastVolume = volume;
  save('nienie-volume', volume); save('nienie-last-volume', lastVolume);
  engine?.setVolume(volume); engine?.setSound(volume > 0);
  updateVolume();
}
function setSound(enabled) { setVolume(enabled ? volume || lastVolume : 0); }

function updateClock() {
  const now = new Date();
  const digits = (n) => String(n).padStart(2, '0');
  const clock = $('#watch-time');
  const time = digits(now.getHours()) + ':' + digits(now.getMinutes());
  if (clock.textContent !== time) {
    clock.textContent = time;
    clock.dateTime = time;
  }
  const date = (now.getMonth() + 1) + '月' + now.getDate() + '日 · 周' + '日一二三四五六'[now.getDay()];
  if ($('#watch-date').textContent !== date) $('#watch-date').textContent = date;
}
function applyWallpaper(animate = false) {
  const current = wallpapers[wallpaperIndex];
  const img = $('#wallpaper-image');
  if (img.getAttribute('src') !== current.image) {
    img.src = current.image;
    if (animate) {
      cancelAnimationFrame(pendingScene);
      img.classList.remove('scene-change');
      pendingScene = requestAnimationFrame(() => img.classList.add('scene-change'));
    }
  }
  img.alt = current.name + ' Pingu 壁纸';
  screen.dataset.wallpaper = current.id;
  const sample = $('#dial-wallpaper');
  if (sample.getAttribute('src') !== current.image) sample.src = current.image;
}
function drawSandSwatch() {
  const ctx = $('#sand-swatch').getContext('2d');
  if (!ctx) return;
  const colors = ['#2549a1','#316ac5','#4098de','#65c7ef','#b3f1ff'];
  ctx.translate(72,45);
  ctx.rotate(-.18);
  for (let row=0; row<13; row++) {
    for (let col=0; col<23; col++) {
      const noise = Math.sin(col*37.2+row*14.6);
      const x = (col-11)*5.45+(row%2)*2.5+noise*1.15;
      const y = (row-5)*5.05+Math.cos(col*8.1+row)*1.2;
      if ((x/63)**2+(y/40)**2>1 || y < -10 - x*.23 - 9*Math.sin(x/17)) continue;
      const band = Math.max(0,Math.min(4,Math.floor(2+(x/64)*1.6-y*.025+noise*.85)));
      ctx.fillStyle = colors[band];
      ctx.beginPath();ctx.arc(x,y,3.45+noise*.45,0,Math.PI*2);ctx.fill();
      ctx.fillStyle = '#e6fcffc2';
      ctx.beginPath();ctx.arc(x-.8,y-1.25,.8,0,Math.PI*2);ctx.fill();
    }
  }
}
function createChoice(item, isWallpaper) {
  const button = document.createElement('button');
  button.className = 'choice-card ' + (isWallpaper ? 'wallpaper-card' : 'material-card');
  button.type = 'button';
  button.dataset[isWallpaper ? 'wallpaper' : 'material'] = item.id;
  button.setAttribute('aria-label', '选择' + item.name);
  const img = new Image();
  img.loading = 'lazy'; img.src = item.image; img.alt = ''; img.width = 140; img.height = 140; img.draggable = false;
  const label = document.createElement('span');
  label.textContent = item.name;
  button.append(img, label);
  button.addEventListener('click', () => {
    showFront();
    if (isWallpaper) selectWallpaper(item.id);
    else if (mode === 'squish' && materials[selectedIndex].id === item.id) resetMaterial();
    else selectMaterial(item.id);
  });
  return button;
}
const guides = {
  wallpaper: [['wallpaper', '在圆屏上左右滑动，切换壁纸'], ['home', '点小房子，选择屏幕功能']],
  launcher: [['mode', '点选转盘上的功能']],
  sand: [['sand', '倾斜或轻摇手机，观察沙粒流动'], ['orbit', '在圆屏上拖动可改变流向'], ['back', '返回功能选择']],
  food: [['food', '点中央的 Pingu 或摇一摇手机，转动餐盘'], ['back', '返回功能选择']],
  volume: [['volume', '拖动滑杆调节音量，点喇叭静音'], ['back', '返回功能选择']],
  squish: [['balls', '点底部按钮换球'], ['lock', '锁定后轻点球外空白处解锁'], ['back', '退出捏捏球，选择功能']],
  focus: [['lock', '正在专注揉捏，轻点球外空白处解锁']],
};
function renderGuide() {
  const rows = $('#guide-rows');
  rows.replaceChildren();
  for (const [symbol, text] of guides[focusLocked ? 'focus' : mode]) {
    const row = document.createElement('div');
    row.className = 'guide-row';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#i-' + symbol);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    row.append(svg, document.createTextNode(text));
    rows.append(row);
  }
}
function updateControls() {
  const watch = mode === 'wallpaper', game = mode === 'squish';
  const material = materials[selectedIndex], wallpaper = wallpapers[wallpaperIndex];
  screen.dataset.function = mode;
  screen.dataset.focus = String(focusLocked);
  document.body.classList.toggle('focus-mode', focusLocked);
  $('#watch-face').hidden = !watch;
  $('#wallpaper-controls').hidden = !watch;
  $('#game-surface').hidden = !game;
  $('#game-controls').hidden = !game || focusLocked;
  $('#function-launcher').hidden = mode !== 'launcher';
  $('#volume-screen').hidden = mode !== 'volume';
  $('#sand-surface').hidden = mode !== 'sand';
  $('#food-screen').hidden = mode !== 'food';
  $('.selection-heading').hidden = (!watch && !game) || focusLocked;
  $('#wallpaper-grid').hidden = !watch;
  $('#material-grid').hidden = !game || focusLocked;
  $('.function-tabs').hidden = focusLocked;
  $('.stage-controls').inert = focusLocked;
  $('.hardware-picker').inert = focusLocked;
  $('.header-actions').inert = focusLocked;
  $('.brand').inert = focusLocked;
  $$('.function-tab').forEach((b) => pressed(b, b.dataset.mode === mode));
  $$('.wallpaper-card').forEach((b) => pressed(b, b.dataset.wallpaper === wallpaper.id));
  $$('.material-card').forEach((b) => pressed(b, b.dataset.material === material.id));
  $('#selection-title').textContent = watch ? '选择壁纸' : '选择捏捏球';
  $('#selection-count').textContent = watch ? '3 张' : '6 款';
  $('#selection-description').textContent = material.hint;
  $('#selection-description').hidden = !game || focusLocked;
  canvas.setAttribute('aria-label', material.name + '。' + material.hint + (focusLocked ? ' 轻点球外空白处或按 Escape 解锁。' : ''));
  renderGuide();
}
function setFocus(enabled) {
  if (mode !== 'squish' || focusLocked === enabled) return;
  focusLocked = enabled;
  unlockTap = null;
  updateControls();
  notify(enabled ? '轻点球外空白处解锁' : '');
  if (enabled) canvas.focus({ preventScroll: true });
}
function setInteractionMode(next) {
  interactionMode = next === 'rotate' ? 'rotate' : 'squish';
  engine?.setInteractionMode(interactionMode);
}
function activateEngine() {
  if (mode !== 'squish' || !displayActive()) { engine?.setActive(false); return; }
  const loading = $('#screen-loading');
  try {
    if (!engine) {
      engine = createSquishEngine(canvas, {
        onState(state) {
          if (state.contextLost) {
            loading.textContent = '画面恢复中…';
            loading.hidden = false;
          } else if (state.ready) {
            loading.hidden = true;
          }
        },
      });
      engine.setVolume(volume); engine.setSound(volume > 0);
    }
    engine.setActive(true);
    const material = materials[selectedIndex];
    if (activeMaterialId !== material.id) {
      engine.setMaterial(material);
      activeMaterialId = material.id;
    }
    loading.hidden = true;
  } catch (error) {
    loading.textContent = '请使用支持 WebGL 2 的浏览器体验捏捏球';
    loading.hidden = false;
    console.error('Unable to initialize the squeeze screen:', error);
  }
}
function activateSand(fromGesture) {
  if (mode !== 'sand' || !displayActive()) { gravityExperience?.setActive(false); return; }
  if (!gravityExperience) {
    gravityExperience = createGravityExperience($('#sand-canvas'), {
      getCasePose: () => pure ? null : caseExterior?.getState(),
    });
  }
  gravityExperience.setActive(true);
  if (fromGesture) gravityExperience.activateSensor().then(permission => {
    if (mode === 'sand' && displayActive() && permission === 'denied') notify('可在圆屏上拖动流沙');
  });
}
function activateFood(fromGesture = false) {
  const active = mode === 'food' && displayActive();
  if (active && !foodSpinner) foodSpinner = createFoodSpinner($('#food-game'));
  foodSpinner?.setActive(active, fromGesture);
}
function syncUrl() {
  const url = new URL(location.href);
  if (pure) url.searchParams.set('screen', '1'); else url.searchParams.delete('screen');
  url.searchParams.delete('mode');
  if (caseVariant === 'round') {
    url.searchParams.set('case', 'round');
    if (roundCover !== 'none') url.searchParams.set('cover',roundCover);
    else url.searchParams.delete('cover');
  } else {
    url.searchParams.delete('case'); url.searchParams.delete('cover');
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
function setMode(next, { fromGesture = false } = {}) {
  if (focusLocked || !isMode(next)) return;
  mode = next;
  wallpaperSwipe = null;
  notify('');
  caseExterior?.setTiltMode(mode === 'sand');
  updateControls(); applyWallpaper(); activateEngine(); activateSand(fromGesture); activateFood(fromGesture); updateClock();
}
function selectMaterial(value) {
  const index = typeof value === 'string' ? materials.findIndex((item) => item.id === value) : value;
  if (focusLocked || !Number.isInteger(index) || !materials[index]) return;
  selectedIndex = index;
  save('martube-ball', materials[index].id);
  setMode('squish');
}
function selectWallpaper(value) {
  const index = typeof value === 'string' ? wallpapers.findIndex((item) => item.id === value) : value;
  if (focusLocked || !Number.isInteger(index) || !wallpapers[index]) return;
  wallpaperIndex = index;
  save('martube-wallpaper', wallpapers[index].id);
  applyWallpaper(true);
  setMode('wallpaper');
}
function cycleChoice(direction) {
  if (mode === 'wallpaper') selectWallpaper((wallpaperIndex + direction + wallpapers.length) % wallpapers.length);
  else if (mode === 'squish') selectMaterial((selectedIndex + direction + materials.length) % materials.length);
}
function resetMaterial() {
  if (focusLocked || mode !== 'squish' || !engine) return;
  engine.reset();
}
function showFront() {
  caseExterior?.setLidOpen(false);
  caseExterior?.front();
}
function updateCasePicker() {
  $('#cover-picker').hidden = caseVariant !== 'round';
  for (const b of $$('[data-case-variant]')) pressed(b,b.dataset.caseVariant === caseVariant);
  for (const b of $$('[data-case-cover]')) pressed(b,b.dataset.caseCover === roundCover);
}
function chooseVariant(next) {
  if (focusLocked || next === caseVariant) return;
  caseVariant = next;
  caseExterior?.setVariant(next);
  if (next === 'round') caseExterior?.setCover(roundCover);
  save('pingu-case',next);
  updateCasePicker();
  syncUrl();
}
function chooseCover(next) {
  if (focusLocked || caseVariant !== 'round' || !validCover(next)) return;
  roundCover = next === roundCover ? 'none' : next;
  caseExterior?.setCover(roundCover);
  save('pingu-round-cover',roundCover);
  updateCasePicker();
  syncUrl();
}
function syncHardware() {
  screen.dataset.powered = String(pure || powered);
  screen.inert = !displayActive();
  $('.control-panel').inert = !pure && !powered;
  $('#case-lid').setAttribute('aria-pressed', String(lidOpen));
  $('#case-lid').textContent = lidOpen ? '合上耳机盒' : '打开耳机盒';
  if (!displayActive() && focusLocked) setFocus(false);
  activateEngine();
  activateSand(false);
  activateFood();
}
function setPureMode(enabled, writeUrl = true) {
  if (focusLocked) return;
  pure = Boolean(enabled);
  wallpaperSwipe = null;
  document.body.classList.toggle('pure-mode', pure);
  if (!pure && !caseExterior) {
    try {
      caseExterior = createCaseExterior($('#case-mount'), $('#screen-anchor'), {
        variant:caseVariant, cover:roundCover, wordmark:'./assets/pingu-wordmark.webp', logo:'./assets/martube-logo.webp',
        onPowerToggle(next) {
          powered = next;
          if (powered) setMode('wallpaper');
          syncHardware();
        },
        onLidChange(next) { lidOpen = next; syncHardware(); }
      });
    } catch (error) {
      $('#case-stage').classList.add('case-unavailable');
      $('#case-front').disabled = true;
      $('#case-lid').disabled = true;
      $('.stage-hint').textContent = '当前浏览器仅显示触屏预览';
      console.error('Unable to initialize the product preview:', error);
    }
  }
  caseExterior?.setActive(!pure);
  caseExterior?.setTiltMode(mode === 'sand');
  if (!pure) caseExterior?.resize();
  syncHardware();
  if (writeUrl) syncUrl();
  window.dispatchEvent(new Event('resize'));
}

wallpapers.forEach((item) => $('#wallpaper-grid').append(createChoice(item, true)));
materials.forEach((item) => $('#material-grid').append(createChoice(item, false)));
drawSandSwatch();
updateCasePicker();
$$('[data-case-variant]').forEach(b => b.addEventListener('click', () => chooseVariant(b.dataset.caseVariant)));
$$('[data-case-cover]').forEach(b => b.addEventListener('click', () => chooseCover(b.dataset.caseCover)));
$$('.function-tab').forEach((b) => b.addEventListener('click', () => {
  showFront();
  setMode(b.dataset.mode, { fromGesture:true });
}));
const watchFace = $('#watch-face');
watchFace.addEventListener('pointerdown', (event) => {
  if (mode !== 'wallpaper' || !event.isPrimary || event.button !== 0) {
    wallpaperSwipe = null;
    return;
  }
  wallpaperSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  watchFace.setPointerCapture(event.pointerId);
});
watchFace.addEventListener('pointerup', (event) => {
  if (wallpaperSwipe?.id !== event.pointerId) return;
  const dx = event.clientX - wallpaperSwipe.x;
  const dy = event.clientY - wallpaperSwipe.y;
  wallpaperSwipe = null;
  const threshold = Math.max(18, Math.min(44, watchFace.getBoundingClientRect().width * .12));
  if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.3) {
    cycleChoice(dx < 0 ? 1 : -1);
  }
});
for (const type of ['pointercancel', 'lostpointercapture']) {
  watchFace.addEventListener(type, (event) => {
    if (wallpaperSwipe?.id === event.pointerId) wallpaperSwipe = null;
  });
}

// Trackpads deliver a stream of wheel events, including momentum after lift.
let lastScrollTime = -Infinity;
let scrollDistance = 0;
let scrollSwitched = false;
watchFace.addEventListener('wheel', (event) => {
  if (mode !== 'wallpaper' || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.3) return;
  event.preventDefault();
  if (event.timeStamp - lastScrollTime > 200) {
    scrollDistance = 0;
    scrollSwitched = false;
  }
  lastScrollTime = event.timeStamp;
  if (scrollSwitched) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? watchFace.clientWidth : 1;
  scrollDistance += event.deltaX * unit;
  if (Math.abs(scrollDistance) >= 30) {
    scrollSwitched = true;
    cycleChoice(Math.sign(scrollDistance));
  }
}, { passive: false });
$('#next-ball').addEventListener('click', () => cycleChoice(1));
for (const id of ['#screen-function', '#game-exit', '#volume-back', '#sand-back', '#food-back']) {
  $(id).addEventListener('click', () => setMode('launcher'));
}
$$('[data-launch]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.launch, { fromGesture:true })));
$('#focus-lock').addEventListener('click', () => setFocus(true));
$('#watch-volume').addEventListener('input', (e) => setVolume(Number(e.target.value) / 100));
$('#volume-mute').addEventListener('click', () => setSound(volume === 0));
$('#screen-mode-button').addEventListener('click', () => {
  setPureMode(true);
  setMode('wallpaper');
});
$('#pure-exit-button').addEventListener('click', () => setPureMode(false));
$('#case-front').addEventListener('click', showFront);
$('#case-lid').addEventListener('click', () => caseExterior?.toggleLid());

// The canvas retains all game gestures. Only an unmoved, single-finger tap
// which started on empty glass can unlock it.
// A touchscreen may synthesize a click at the lift position after controls
// reappear. Consume this tap; a new pointer press is always a new action.
window.addEventListener('pointerdown', () => { suppressUnlockClick = false; }, true);
window.addEventListener('click', (e) => {
  if (!suppressUnlockClick || e.detail === 0) return;
  suppressUnlockClick = false;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
screen.addEventListener('pointerdown', (e) => {
  unlockTap = null;
  if (!focusLocked || e.button !== 0 || !e.isPrimary || engine?.getState().activePointers) return;
  if (!engine?.hitObjectAtClient(e.clientX, e.clientY)) {
    unlockTap = { id:e.pointerId, x:e.clientX, y:e.clientY, start:performance.now() };
  }
}, true);
screen.addEventListener('pointermove', (e) => {
  if (unlockTap?.id === e.pointerId && Math.hypot(e.clientX-unlockTap.x, e.clientY-unlockTap.y) > 6) unlockTap = null;
}, true);
screen.addEventListener('pointerup', (e) => {
  const tap = unlockTap;
  unlockTap = null;
  if (tap?.id === e.pointerId && performance.now()-tap.start < 500 && Math.hypot(e.clientX-tap.x,e.clientY-tap.y) <= 6) {
    suppressUnlockClick = true;
    setFocus(false);
  }
}, true);
for (const event of ['pointercancel','lostpointercapture']) {
  screen.addEventListener(event, () => { unlockTap = null; }, true);
}
window.addEventListener('blur', () => { unlockTap = null; });
document.addEventListener('keydown', (e) => {
  if (!displayActive() || embedded && e.key === 'Escape') return;
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') {
    if (focusLocked) setFocus(false);
    else if (mode !== 'launcher') setMode('launcher');
    else if (pure) setPureMode(false);
    else setMode('wallpaper');
    return;
  }
  if (focusLocked || e.target.closest('#case-mount,input,textarea,select')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (mode !== 'wallpaper' && mode !== 'squish') return;
    e.preventDefault();
    cycleChoice(e.key === 'ArrowLeft' ? -1 : 1);
  } else if (e.key.toLowerCase() === 'r') resetMaterial();
});
function openDesktop() {
  if (focusLocked) setFocus(false);
  setPureMode(embedded || new URLSearchParams(location.search).get('screen') === '1');
  setMode(embedded ? component : 'wallpaper');
}
window.addEventListener('popstate', openDesktop);
window.addEventListener('pageshow', (event) => { if (event.persisted) openDesktop(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });
updateVolume();
openDesktop();
setInterval(() => { if (!document.hidden && mode === 'wallpaper') updateClock(); }, 1000);

window.squishApp = {
  get engine() { return engine; }, get caseExterior() { return caseExterior; },
  get gravityExperience() { return gravityExperience; },
  get foodSpinner() { return foodSpinner; },
  materials, wallpapers, selectMaterial, selectWallpaper, resetMaterial, setPureMode, setMode, setSound, setVolume, setInteractionMode,
  get mode() { return mode; }, get selectedMaterial() { return materials[selectedIndex]; },
  get selectedWallpaper() { return wallpapers[wallpaperIndex]; }, get focusLocked() { return focusLocked; },
  get soundEnabled() { return volume > 0; }, get volume() { return volume; }, get interactionMode() { return interactionMode; },
};

if (embedded) {
  window.martubeDeviceBridge?.('pingu:' + component, data => {
    if (data.command === 'pause' || data.command === 'resume') {
      embeddedPaused = data.command === 'pause';
      syncHardware();
    } else if (data.command === 'restart') {
      if (component === 'wallpaper') selectWallpaper(0);
      else if (component === 'sand') gravityExperience?.tilt(0, 1);
      else if (component === 'volume') setVolume(.65);
      else {
        foodSpinner?.destroy();
        foodSpinner = null;
        activateFood();
      }
    } else if (data.command === 'key' && data.down === true && displayActive()) {
      if (component === 'wallpaper' && ['left', 'right'].includes(data.control)) {
        cycleChoice(data.control === 'left' ? -1 : 1);
      } else if (component === 'sand') {
        const directions = {left:[-1,0], right:[1,0], up:[0,-1], down:[0,1]};
        if (Object.hasOwn(directions, data.control)) gravityExperience?.tilt(...directions[data.control]);
      } else if (component === 'volume') {
        if (data.control === 'action') setSound(volume === 0);
        if (data.control === 'left') setVolume(Math.max(0, volume - .1));
        if (data.control === 'right') setVolume(Math.min(1, volume + .1));
      } else if (component === 'food' && data.control === 'action') {
        $('.food-hub')?.click();
      }
    }
  });
}
