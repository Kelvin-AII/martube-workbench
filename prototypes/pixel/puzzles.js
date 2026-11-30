(() => {
  const P = Pixel;
  const { rect, poly, octagon, label, rock, arrow, dirs, clamp, justDirection } = P;
  const moves = Object.keys(dirs);
  const same = (a, b) => a.x === b.x && a.y === b.y;
  const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

  const warehouse = [
    '#######',
    '# . . #',
    '# $ $ #',
    '#  #  #',
    '#  @  #',
    '#  $. #',
    '#######',
  ];
  const marked = (marker) => warehouse.flatMap((row, y) =>
    [...row].flatMap((cell, x) => cell === marker ? [{ x, y }] : []));
  const goals = marked('.');
  const base = (n) => 29 + n * 26;
  const wall = (p) => warehouse[p.y]?.[p.x] !== undefined && warehouse[p.y][p.x] === '#';
  P.register({
    id: 'warehouse', title: '仓库推箱', category: '推理', theme: 'sand', icon: 'crate',
    description: '在窄小仓库里，把三只货箱推到发光格。',
    goal: '将 3 只货箱推入目标格。卡住时可以撤销上一步。',
    help: '每按一次方向键走一格，只能推不能拉。空格或「撤销」回退一步。',
    keys: [...moves, 'action'], action: '撤销',
    create: () => ({ player: marked('@')[0], crates: marked('$'), heading: -Math.PI / 2, undo: [], count: 0 }),
    inspect: ({ undo, ...s }) => ({ ...s, canUndo: !!undo.length }),
    update(s, input) {
      if (input.pressed('action')) {
        const previous = s.undo.pop();
        if (previous) {
          Object.assign(s, previous);
          s.count--;
        }
        return;
      }
      const key = justDirection(input);
      if (!key) return;
      const { x, y, angle } = dirs[key];
      const next = { x: s.player.x + x, y: s.player.y + y };
      const crate = s.crates.findIndex((p) => same(p, next));
      const after = { x: next.x + x, y: next.y + y };
      if (wall(next) || (crate !== -1 && (wall(after) || s.crates.some((p) => same(p, after))))) {
        s.heading = angle;
        return;
      }
      s.undo.push({ player: s.player, crates: s.crates, heading: s.heading });
      if (s.undo.length > 180) s.undo.shift();
      s.player = next;
      s.heading = angle;
      s.count++;
      if (crate !== -1) s.crates = s.crates.map((p, index) => index === crate ? after : p);
      if (s.crates.every((p) => goals.some((target) => same(p, target)))) input.win('三只货箱均已归位。');
    },
    draw(s, { c, stack, time }) {
      rect(c, 21, 23, 198, 197, '#484054');
      for (let y = 0; y < warehouse.length; y++) {
        for (let x = 0; x < warehouse[y].length; x++) {
          const left = base(x);
          const top = base(y);
          if (wall({ x, y })) {
            rect(c, left, top, 25, 25, '#605262');
            rect(c, left, top, 25, 5, '#a0827d');
            rect(c, left + 3, top + 9, 18, 2, '#776274');
            rect(c, left, top + 22, 25, 3, '#413649');
          } else {
            rect(c, left, top, 25, 25, (x + y) % 2 ? '#806d77' : '#786473');
          }
        }
      }
      for (const goal of goals) {
        const x = base(goal.x) + 12;
        const y = base(goal.y) + 13;
        octagon(c, x, y, 10, 10, '#a5ddbb');
        octagon(c, x, y, 8, 8, '#536d69');
        rect(c, x - 1, y - 1, 3, 3, Math.sin(time * 4) > 0 ? '#b6ecd0' : '#8ac7b0');
      }
      const figures = [
        ...s.crates.map((p) => [p.y, () => stack('crate', base(p.x) + 12, base(p.y) + 19, 1.8, .91)]),
        [s.player.y, () => stack('bot', base(s.player.x) + 12, base(s.player.y) + 18, s.heading, .92)],
      ];
      figures.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
    },
    hud: (s) => [`归位 ${s.crates.filter((p) => goals.some((goal) => same(p, goal))).length} / 3`, `步数 ${s.count}`],
  });

  const lamps = {
    up: { x: 120, y: 58, glow: '#81d2ef', dim: '#517ea7' },
    left: { x: 61, y: 115, glow: '#eb9eaa', dim: '#9e597e' },
    right: { x: 179, y: 115, glow: '#f7c982', dim: '#b6836f' },
    down: { x: 120, y: 172, glow: '#a0e4b5', dim: '#5a9a8a' },
  };
  const lengths = [2, 3, 5];
  const tick = .72;
  const wait = .42;
  function createPattern() {
    const pattern = [];
    for (let i = 0; i < lengths.at(-1); i++) {
      const possible = moves.filter((direction) => direction !== pattern.at(-1));
      pattern.push(possible[Math.floor(Math.random() * possible.length)]);
    }
    return pattern;
  }
  P.register({
    id: 'echo', title: '回声灯塔', category: '记忆', theme: 'echo', icon: 'beacon',
    description: '观察四座灯塔，再复现它们亮起的顺序。',
    goal: '记住灯塔的闪烁顺序，连续答对 3 轮。',
    help: '看到「轮到你」后，按方向键复现刚才的顺序。每一轮都会更长。',
    keys: moves,
    create: () => ({ pattern: createPattern(), round: 0, phase: 'show', clock: 0, cursor: 0, lit: null, glow: 0 }),
    update(s, input, dt) {
      s.clock += dt;
      if (s.phase === 'show') {
        const index = Math.floor((s.clock - wait) / tick);
        if (index >= lengths[s.round]) {
          s.phase = 'copy';
          s.lit = null;
        } else {
          s.lit = index >= 0 && (s.clock - wait) % tick < .42 ? s.pattern[index] : null;
        }
        return;
      }
      s.glow = Math.max(0, s.glow - dt);
      if (!s.glow) s.lit = null;
      const key = justDirection(input);
      if (!key) return;
      s.lit = key;
      s.glow = .22;
      if (s.pattern[s.cursor] !== key) {
        input.lose('次序错了。再观察灯塔闪烁一次。');
        return;
      }
      s.cursor++;
      if (s.cursor === lengths[s.round]) {
        if (s.round === lengths.length - 1) input.win('三轮信号均已复现。');
        else {
          s.round++;
          s.cursor = 0;
          s.lit = null;
          s.clock = 0;
          s.phase = 'show';
        }
      }
    },
    draw(s, { c, stack, time }) {
      octagon(c, 120, 120, 99, 100, '#353050');
      octagon(c, 120, 117, 93, 92, '#5a527b');
      for (const [key, lamp] of Object.entries(lamps)) {
        const on = s.lit === key;
        const color = on ? lamp.glow : lamp.dim;
        octagon(c, lamp.x, lamp.y + 6, 28, 24, '#353050');
        octagon(c, lamp.x, lamp.y, 25, 22, color);
        octagon(c, lamp.x, lamp.y, 21, 17, on ? lamp.dim : '#4b456b');
        c.globalAlpha = on ? 1 : .79;
        stack('beacon', lamp.x, lamp.y + 3, time * (on ? 3 : .1), 1.12);
        c.globalAlpha = 1;
        arrow(c, lamp.x, lamp.y + 13, dirs[key].angle, on ? '#fff5dd' : lamp.glow);
      }
      octagon(c, 120, 114, 20, 17, '#393353');
      label(c, '♪', 120, 113, '#e8caab', 15);
      for (let i = 0; i < lengths[s.round]; i++) {
        rect(c, 120 - lengths[s.round] * 4 + i * 8, 201, 5, 4, i < s.cursor ? '#a5ecca' : '#8b7da8');
      }
    },
    hud: (s) => [s.phase === 'show' ? '观察灯塔' : '轮到你', `第 ${s.round + 1} / 3 轮`],
  });

  const pool = [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 1 }, { x: 1, y: 0 }];
  const path = [{ x: 2, y: 4 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 5, y: 4 }, { x: 5, y: 5 }];
  const shrubs = [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 0, y: 4 }, { x: 4, y: 1 }];
  const props = [{ name: '小屋', id: 'cabin' }, { name: '松树', id: 'pine' }, { name: '路灯', id: 'beacon' }];
  const gridX = (x) => 37 + x * 32;
  const gridY = (y) => 41 + y * 30;
  const is = (masks, point) => masks.some((tile) => same(tile, point));
  function conditions(s) {
    const cabin = s.items.cabin;
    const tree = s.items.pine;
    const lamp = s.items.beacon;
    return [
      Boolean(cabin && pool.some((tile) => near(cabin, tile))),
      Boolean(tree && cabin && near(tree, cabin)),
      Boolean(lamp && cabin && near(lamp, cabin) && path.some((tile) => near(lamp, tile))),
    ];
  }
  P.register({
    id: 'garden', title: '林间营地', category: '布置', theme: 'forest', icon: 'cabin',
    description: '在池塘和小路之间，摆出一座合格的营地。',
    goal: '小屋挨着池塘，松树挨着小屋，路灯同时挨着小屋和小路。',
    help: '方向键选格，空格或「摆放」放下 / 拿起。只计算上下左右相邻。',
    keys: [...moves, 'action'], action: '摆放',
    create: () => ({ cursor: { x: 2, y: 2 }, items: {}, blocked: false }),
    update(s, input) {
      const key = justDirection(input);
      if (key) {
        s.cursor.x = clamp(s.cursor.x + dirs[key].x, 0, 5);
        s.cursor.y = clamp(s.cursor.y + dirs[key].y, 0, 5);
        s.blocked = false;
      }
      if (!input.pressed('action')) return;
      const seated = Object.keys(s.items).find((id) => same(s.items[id], s.cursor));
      const next = props.find((prop) => !s.items[prop.id]);
      if (seated) {
        delete s.items[seated];
        s.blocked = false;
      } else if (is(pool, s.cursor) || is(path, s.cursor) || is(shrubs, s.cursor) || !next) {
        s.blocked = true;
      } else {
        s.items[next.id] = { ...s.cursor };
        s.blocked = false;
      }
      if (conditions(s).every(Boolean)) input.win('营地点亮了。三项位置条件全部满足。');
    },
    draw(s, { c, stack, time }) {
      octagon(c, 120, 120, 112, 97, '#325c58');
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          const p = { x: col, y: row };
          const x = gridX(col);
          const y = gridY(row);
          rect(c, x - 15, y - 13, 31, 29, (col + row) % 2 ? '#598578' : '#608f7e');
          if (is(pool, p)) {
            rect(c, x - 15, y - 13, 31, 29, '#46848c');
            rect(c, x - 13, y - 11, 27, 25, '#519a9c');
            rect(c, x - 7 + Math.sin(row + time) * 4, y - 3, 9, 1, '#9accbb');
            rect(c, x + 2, y + 6, 6, 1, '#8fcbba');
          }
          if (is(path, p)) {
            rect(c, x - 15, y - 13, 31, 29, '#897d6c');
            for (let i = 0; i < 3; i++) rect(c, x - 11 + i * 9, y - 7 + (i % 2) * 13, 7, 4, '#b7a389');
          }
          if (is(shrubs, p)) rock(c, x, y + 3, 7, '#92aa8d');
        }
      }
      for (const [name, point] of Object.entries(s.items).sort(([, a], [, b]) => a.y - b.y)) {
        stack(name, gridX(point.x), gridY(point.y) + 10, 2.18, .92);
      }
      const x = gridX(s.cursor.x);
      const y = gridY(s.cursor.y);
      const color = s.blocked ? '#ffc0a5' : '#eaf6b7';
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          rect(c, x + sx * 14 - (sx === 1 ? 5 : 0), y + sy * 13, 6, 1, color);
          rect(c, x + sx * 14, y + sy * 13 - (sy === 1 ? 5 : 0), 1, 6, color);
        }
      }
    },
    hud(s) {
      const next = props.find((prop) => !s.items[prop.id]);
      const hint = next ? '待放 ' + next.name : '检查相邻关系';
      return [s.blocked ? '此处无法摆放' : hint, `满足 ${conditions(s).filter(Boolean).length} / 3`];
    },
  });
})();
