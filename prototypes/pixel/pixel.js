(() => {
  const SIZE = 240;
  const TAU = Math.PI * 2;
  const names = {
    violet: ['#5d4c78', '#4b3c65', '#6a577f', '#362947', '#b880a8'],
    dust: ['#68516b', '#493d5c', '#7f5d76', '#3c2c48', '#d2989b'],
    night: ['#43486d', '#2c3459', '#515c80', '#242844', '#929bc1'],
    sand: ['#75606b', '#4d3e56', '#856c73', '#3c304a', '#c19580'],
    ice: ['#415d76', '#354963', '#526e85', '#26384f', '#83a7bc'],
    rain: ['#3f676e', '#31525e', '#507982', '#254550', '#9cc3ac'],
    echo: ['#514b75', '#3d395e', '#656084', '#2e2946', '#9a8cbd'],
    sunset: ['#66526f', '#4b3b61', '#896180', '#3d2f4b', '#bf8a9f'],
    orbit: ['#404b77', '#303a66', '#4d5d88', '#263251', '#8f9ed5'],
    forest: ['#48776b', '#3b605f', '#5c8875', '#28494d', '#a0c393'],
  };
  const dirs = {
    up: { x: 0, y: -1, angle: -Math.PI / 2 },
    down: { x: 0, y: 1, angle: Math.PI / 2 },
    left: { x: -1, y: 0, angle: Math.PI },
    right: { x: 1, y: 0, angle: 0 },
  };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  function turn(from, to, step) {
    return from + clamp(wrapAngle(to - from), -step, step);
  }
  function vector(input) {
    return {
      x: Number(input.down('right')) - Number(input.down('left')),
      y: Number(input.down('down')) - Number(input.down('up')),
    };
  }
  const justDirection = (input) => Object.keys(dirs).find((key) => input.pressed(key));

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function poly(c, x, y, vertices, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [dx, dy] of vertices) c.lineTo(Math.round(x + dx), Math.round(y + dy));
    c.closePath();
    c.fill();
  }
  function octagon(c, x, y, rx, ry, color) {
    const corner = 0.58;
    poly(c, x, y, [
      [-rx, -ry * corner], [-rx * corner, -ry], [rx * corner, -ry], [rx, -ry * corner],
      [rx, ry * corner], [rx * corner, ry], [-rx * corner, ry], [-rx, ry * corner],
    ], color);
  }
  function ring(c, x, y, radius, color, thickness = 1) {
    c.beginPath();
    c.arc(Math.round(x), Math.round(y), radius, 0, TAU);
    c.lineWidth = thickness;
    c.strokeStyle = color;
    c.stroke();
  }
  function label(c, text, x, y, color = '#faf1da', size = 9) {
    c.font = `bold ${size}px ui-monospace, monospace`;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, Math.round(x), Math.round(y));
  }

  function makeTerrain(colors, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const c = canvas.getContext('2d');
    const [surface, shade, ridge, deep, rim] = colors;
    rect(c, 0, 0, SIZE, SIZE, surface);
    poly(c, 0, 0, [[0, 0], [240, 0], [240, 25], [214, 38], [172, 30], [142, 38], [106, 23], [56, 30], [0, 17]], shade);
    poly(c, 0, 0, [[0, 92], [48, 82], [87, 88], [132, 77], [175, 96], [214, 86], [240, 94], [240, 106], [208, 110], [170, 104], [145, 108], [97, 96], [46, 98], [0, 109]], ridge);
    poly(c, 0, 0, [[0, 189], [30, 200], [66, 195], [102, 213], [153, 210], [183, 194], [222, 198], [240, 190], [240, 240], [0, 240]], shade);
    c.globalAlpha = 0.36;
    for (let i = 0; i < 420; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      rect(c, seed % 238, (seed >>> 16) % 238, i % 8 ? 1 : 3, 1, i % 5 ? rim : deep);
    }
    c.globalAlpha = 0.63;
    for (const [x, y, r] of [[20, 44, 14], [226, 79, 17], [19, 170, 15], [209, 210, 17], [80, 218, 11], [139, 19, 11]]) {
      octagon(c, x, y, r, r * 0.66, rim);
      octagon(c, x, y - 2, r - 1, r * 0.54, shade);
    }
    c.globalAlpha = 0.09;
    for (let i = 12; i < SIZE; i += 12) {
      rect(c, i, 0, 1, SIZE, '#f5dced');
      rect(c, 0, i, SIZE, 1, '#f5dced');
    }
    c.globalAlpha = 1;
    rect(c, 0, 0, SIZE, 2, deep);
    rect(c, 0, 238, SIZE, 2, deep);
    rect(c, 0, 0, 2, SIZE, deep);
    rect(c, 238, 0, 2, SIZE, deep);
    return canvas;
  }

  function crystal(c, x, y, time = 0, color = '#60d1c9', size = 1) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(size, size);
    octagon(c, 0, 4, 7, 2.5, '#292c4e');
    const top = -5 + Math.round(Math.sin(time * 4 + x) * 2);
    poly(c, 0, top, [[0, -9], [5, -6], [7, 1], [2, 8], [-4, 6], [-7, 1], [-4, -5]], '#273d57');
    poly(c, 0, top, [[0, -8], [4, -5], [6, 1], [2, 6], [-3, 5], [-5, 1], [-3, -5]], color);
    poly(c, 0, top, [[0, -8], [3, -5], [0, 1], [-4, 0], [-3, -5]], '#deffed');
    if ((time * 12 + x) % 12 < 3) {
      rect(c, 6, top - 10, 1, 5, '#ddfff1');
      rect(c, 4, top - 8, 5, 1, '#ddfff1');
    }
    c.restore();
  }

  function rock(c, x, y, radius, tone = '#ad8ba7') {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(radius / 12, radius / 12);
    octagon(c, 2, 3, 13, 6, '#332a47');
    poly(c, 0, 0, [[-12, 1], [-8, -8], [-2, -12], [6, -10], [11, -5], [11, 2], [6, 6], [-7, 6]], '#4b3c5c');
    poly(c, 0, 0, [[-11, 0], [-8, -7], [-2, -11], [5, -9], [9, -5], [6, -1], [0, 2]], tone);
    poly(c, 0, 0, [[-4, -6], [-2, -9], [2, -9], [5, -6], [-2, -4]], '#e0b7b8');
    c.restore();
  }

  function dock(c, x, y, angle, lit = false, letter = 'H') {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle + Math.PI / 2);
    const tone = lit ? '#aef6d4' : '#8d96b4';
    octagon(c, 0, 4, 20, 15, '#2e2944');
    octagon(c, 0, 0, 20, 15, tone);
    octagon(c, 0, 0, 18, 13, '#474260');
    rect(c, -13, -11, 26, 1, tone);
    rect(c, -13, 10, 26, 1, tone);
    rect(c, -17, -1, 3, 3, tone);
    rect(c, 14, -1, 3, 3, tone);
    label(c, letter, 0, 0, tone, 12);
    c.restore();
  }

  const arrows = [[-6, 0], [1, 0], [1, -3], [7, 1], [1, 5], [1, 2], [-6, 2]];
  function arrow(c, x, y, angle, color) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle);
    poly(c, 0, 0, arrows, color);
    c.restore();
  }

  const games = [];
  function register(game) {
    games.push(game);
  }
  window.Pixel = {
    SIZE, TAU, dirs, clamp, distance, wrapAngle, turn, vector, justDirection,
    rect, poly, octagon, ring, label, crystal, rock, dock, arrow, names, makeTerrain, games, register,
  };
})();
