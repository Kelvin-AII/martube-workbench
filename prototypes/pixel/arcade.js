(() => {
  const { games, SIZE, octagon, makeTerrain, names } = Pixel;
  const byId = (id) => document.getElementById(id);
  const canvas = byId('screen');
  const c = canvas.getContext('2d');
  const cabinet = byId('cabinet');
  const overlay = byId('overlay');
  const promptAction = byId('prompt-action');
  const action = byId('action');
  const pauseButton = byId('pause');
  const restartButton = byId('restart');
  const buttons = [...document.querySelectorAll('[data-input]')];
  const inputs = new Map();
  const taps = new Set();
  const stepLength = 1 / 60;
  const stacks = new Map();
  const backgrounds = new Map();
  const keyBindings = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'action',
  };
  let game;
  let model;
  let mode = 'loading';
  let time = 0;
  let accumulator = 0;
  let previous;
  let virtual = false;
  let resultText = '';
  let lastHud;

  function stack(name, x, y, heading = Math.PI / 2, scale = 1, shadow = true) {
    const asset = stacks.get(name);
    if (!asset) return;
    const { image, count, w, h } = asset;
    x = Math.round(x);
    y = Math.round(y);
    if (shadow) octagon(c, x + 2, y + 2, w * scale * .54, h * scale * .34, '#24203c82');
    for (let z = 0; z < count; z++) {
      c.save();
      c.translate(x, Math.round(y - z * scale));
      c.scale(scale, .75 * scale);
      c.rotate(heading - Math.PI / 2);
      c.drawImage(image, z * w, 0, w, h, -w / 2, -h / 2, w, h);
      c.restore();
    }
  }

  function readState() {
    return {
      game: game?.id,
      mode,
      time: Math.round(time * 1000) / 1000,
      field: [SIZE, SIZE],
      units: 'pixels; origin top-left; x right, y down',
      state: game?.inspect && model ? game.inspect(model) : model,
    };
  }

  function held(key) {
    return [...inputs.values()].includes(key);
  }
  function setInput(id, key) {
    if (mode !== 'playing' || !game.keys.includes(key)) return;
    if (!held(key)) taps.add(key);
    inputs.set(id, key);
    updateButtons();
  }
  function clearInput() {
    inputs.clear();
    taps.clear();
    updateButtons();
  }
  function updateButtons() {
    for (const button of buttons) {
      const key = button.dataset.input;
      button.disabled = !game?.keys.includes(key) || mode !== 'playing';
      button.classList.toggle('active', held(key));
    }
  }

  function showPrompt(title, text, buttonLabel) {
    overlay.hidden = false;
    overlay.dataset.mode = mode;
    byId('prompt-title').hidden = !title;
    byId('prompt-title').textContent = title;
    byId('prompt-text').textContent = text;
    promptAction.hidden = !buttonLabel;
    promptAction.textContent = buttonLabel ?? '';
  }

  function setMode(next) {
    mode = next;
    clearInput();
    pauseButton.disabled = !['playing', 'paused'].includes(next);
    restartButton.disabled = !game;
    pauseButton.setAttribute('aria-label', next === 'paused' ? '继续' : '暂停');
    pauseButton.title = next === 'paused' ? '继续 (P)' : '暂停 (P)';
    switch (next) {
      case 'ready':
        showPrompt('', game.goal, '开始游戏');
        break;
      case 'playing':
        overlay.hidden = true;
        break;
      case 'paused':
        showPrompt('已暂停', '进度保留在当前关卡。', '继续游戏');
        promptAction.focus({ preventScroll: true });
        break;
      case 'won':
      case 'lost':
        showPrompt(next === 'won' ? '任务完成' : '这局结束', resultText, '再玩一次');
        byId('announce').textContent = byId('prompt-title').textContent + '，' + resultText;
        promptAction.focus({ preventScroll: true });
        break;
    }
    lastHud = undefined;
  }

  function finish(next, message) {
    if (mode !== 'playing') return;
    resultText = message;
    setMode(next);
  }
  const input = {
    down: held,
    pressed: (key) => taps.has(key),
    win: (text) => finish('won', text),
    lose: (text) => finish('lost', text),
  };
  function step() {
    if (mode !== 'playing') return;
    time += stepLength;
    game.update(model, input, stepLength, time);
    taps.clear();
  }

  function render() {
    if (!game) return;
    c.imageSmoothingEnabled = false;
    c.drawImage(backgrounds.get(game.id), 0, 0);
    game.draw(model, { c, stack, time });
    const hud = game.hud(model, time);
    if (!lastHud || lastHud[0] !== hud[0] || lastHud[1] !== hud[1]) {
      byId('hud-left').textContent = hud[0];
      byId('hud-right').textContent = hud[1] ?? '';
      lastHud = hud;
    }
  }
  function advance(seconds) {
    accumulator += seconds;
    while (accumulator + 1e-8 >= stepLength) {
      step();
      accumulator = Math.max(0, accumulator - stepLength);
    }
    render();
  }
  function animate(now) {
    if (previous !== undefined && !virtual && mode === 'playing') advance(Math.min(0.05, (now - previous) / 1000));
    previous = now;
    requestAnimationFrame(animate);
  }
  function start() {
    if (!game) return;
    model = game.create();
    time = 0;
    accumulator = 0;
    setMode('playing');
    if (document.activeElement === promptAction) promptAction.blur();
    render();
  }
  function togglePause() {
    if (mode === 'playing') setMode('paused');
    else if (mode === 'paused') {
      setMode('playing');
      if (document.activeElement === promptAction) promptAction.blur();
    }
    render();
  }

  function select(next, scroll) {
    if (!stacks.size) return;
    game = next;
    model = game.create();
    time = 0;
    accumulator = 0;
    byId('game-title').textContent = next.title;
    byId('description').textContent = next.description;
    byId('help').textContent = next.help;
    action.hidden = !next.action;
    action.textContent = next.action ?? '';
    document.title = next.title + ' · 像素游戏厅';
    for (const link of byId('games').children) {
      if (link.dataset.game === next.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (!backgrounds.has(next.id)) backgrounds.set(next.id, makeTerrain(names[next.theme], games.indexOf(next) * 29 + 148));
    byId('announce').textContent = next.title + '，' + next.goal;
    setMode('ready');
    render();
    if (scroll && matchMedia('(max-width: 660px)').matches) {
      byId('game-title').scrollIntoView({ block: 'start' });
      promptAction.focus({ preventScroll: true });
    }
  }
  const fromHash = () => games.find((entry) => '#' + entry.id === location.hash);
  for (const entry of games) {
    const link = document.createElement('a');
    link.className = 'game-link';
    link.href = '#' + entry.id;
    link.dataset.game = entry.id;
    const icon = new Image();
    icon.src = 'assets/icon-' + entry.icon + '.png';
    icon.alt = '';
    const title = document.createElement('strong');
    title.textContent = entry.title;
    const summary = document.createElement('small');
    summary.textContent = entry.category;
    link.append(icon, title, summary);
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, '', '#' + entry.id);
      select(entry, true);
    });
    byId('games').append(link);
  }
  window.addEventListener('hashchange', () => {
    const target = fromHash();
    if (target) select(target, true);
  });

  async function toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (cabinet.requestFullscreen) await cabinet.requestFullscreen();
  }
  const requestFullscreen = () => {
    toggleFullscreen().catch(() => {
      byId('announce').textContent = '浏览器无法进入全屏';
    });
  };

  promptAction.addEventListener('click', () => {
    if (mode === 'paused') togglePause();
    else if (['ready', 'won', 'lost'].includes(mode)) start();
  });
  pauseButton.addEventListener('click', togglePause);
  restartButton.addEventListener('click', start);
  byId('fullscreen').addEventListener('click', requestFullscreen);
  for (const button of buttons) {
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || button.disabled) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      setInput(event.pointerId, button.dataset.input);
    });
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(kind, (event) => {
        inputs.delete(event.pointerId);
        updateButtons();
      });
    }
    button.addEventListener('click', (event) => {
      if (event.detail === 0 && mode === 'playing') taps.add(button.dataset.input);
    });
  }
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = keyBindings[event.code];
    if (key && mode === 'playing') {
      event.preventDefault();
      if (!event.repeat) setInput(event.code, key);
    }
    if (event.repeat) return;
    if (event.code === 'KeyP') togglePause();
    if (event.code === 'KeyR') start();
    if (event.code === 'KeyF') requestFullscreen();
    if (event.code === 'Enter' && ['ready', 'won', 'lost', 'paused'].includes(mode) &&
      !event.target.closest('a, button')) {
      event.preventDefault();
      promptAction.click();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (inputs.delete(event.code)) updateButtons();
  });
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'playing') togglePause();
  });

  window.render_game_to_text = () => JSON.stringify(readState());
  window.advanceTime = (ms) => {
    if (!virtual) accumulator = 0;
    virtual = true;
    advance(ms / 1000);
  };
  Promise.all(Object.entries(STACKS).map(([name, [count, w, h]]) => new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => {
      if (image.naturalWidth !== w * count || image.naturalHeight !== h) {
        reject(new Error('切片尺寸不正确 ' + name));
        return;
      }
      resolve([name, { image, count, w, h }]);
    }, { once: true });
    image.addEventListener('error', () => reject(new Error('找不到切片 ' + name)), { once: true });
    image.src = 'assets/' + name + '.png';
  }))).then((loaded) => {
    for (const [name, sprite] of loaded) stacks.set(name, sprite);
    select(fromHash() ?? games[0], false);
    requestAnimationFrame(animate);
    window.martubeDeviceBridge?.('pixel:' + game.id, data => {
      switch (data.command) {
        case 'key':
          if (!game.keys.includes(data.control)) return;
          if (data.down === true) {
            if (mode === 'paused') togglePause();
            else if (mode === 'ready' || mode === 'won' || mode === 'lost') start();
            setInput('device:' + data.control, data.control);
          } else if (data.down === false) {
            inputs.delete('device:' + data.control);
            updateButtons();
          }
          break;
        case 'release-all': clearInput(); break;
        case 'pause':
          if (mode === 'playing') togglePause();
          break;
        case 'resume':
          if (mode === 'paused') togglePause();
          break;
        case 'restart': select(game, false); break;
      }
    });
  }).catch((error) => {
    mode = 'error';
    byId('hud-left').textContent = '素材加载失败';
    showPrompt('素材加载失败', error.message);
    console.error(error);
  });
})();
