(() => {
  const P = Pixel;
  const { rect, poly, octagon, label, crystal, rock, dock, arrow, clamp, distance, turn, wrapAngle, vector, TAU } = P;
  const north = -Math.PI / 2;
  const south = Math.PI / 2;
  const fourWay = ['left', 'right', 'up', 'down'];

  const delivery = { x: 120, y: 197, angle: south };
  const stones = [{ x: 119, y: 118, r: 14 }, { x: 166, y: 150, r: 11 }, { x: 130, y: 47, r: 9 }, { x: 51, y: 102, r: 7 }];
  const sites = [
    { x: 63, y: 146, angle: Math.PI },
    { x: 78, y: 66, angle: north },
    { x: 176, y: 88, angle: 0 },
  ];
  function drive(s, input, dt) {
    const v = vector(input);
    if (!v.x && !v.y) return;
    s.heading = turn(s.heading, Math.atan2(v.y, v.x), dt * 12);
    const stride = dt * 65 / Math.hypot(v.x, v.y);
    const canPass = (x, y) => x >= 24 && x <= 216 && y >= 30 && y <= 218 &&
      stones.every((o) => Math.hypot(x - o.x, y - o.y) > o.r + 7);
    const x = s.x + v.x * stride;
    const y = s.y + v.y * stride;
    if (canPass(x, s.y)) s.x = x;
    if (canPass(s.x, y)) s.y = y;
  }
  const faces = (s, target) => Math.abs(wrapAngle(s.heading - target.angle)) < 0.56;
  P.register({
    id: 'cargo', title: '晶体货运', category: '驾驶', theme: 'violet', icon: 'rover',
    description: '在岩石之间驾驶月球车，采集并运回晶体。',
    goal: '沿着箭头方向接近晶体，取齐 3 枚后对准着陆台返航。',
    help: '方向键 / WASD 或屏幕方向键驾驶。晶体旁的小箭头指示车头应朝向哪里。',
    keys: fourWay,
    create: () => ({ x: delivery.x, y: delivery.y, heading: north, remaining: [...sites], tip: '' }),
    update(s, input, dt) {
      drive(s, input, dt);
      s.tip = '';
      s.remaining = s.remaining.filter((site) => {
        if (distance(s, site) > 13) return true;
        if (faces(s, site)) return false;
        s.tip = '车头对准采集箭头';
        return true;
      });
      if (!s.remaining.length && distance(s, delivery) < 14) {
        if (faces(s, delivery)) input.win('3 枚晶体已送回着陆台。');
        else s.tip = '车头朝着着陆台箭头';
      }
    },
    draw(s, { c, stack, time }) {
      dock(c, delivery.x, delivery.y, north, !s.remaining.length);
      arrow(c, delivery.x, delivery.y - 20, delivery.angle, s.remaining.length ? '#9991ad' : '#a7f2cc');
      const drawables = [
        ...stones.map((stone) => [stone.y, () => rock(c, stone.x, stone.y, stone.r)]),
        ...s.remaining.map((site) => [site.y, () => {
          const x = site.x - Math.cos(site.angle) * 11;
          const y = site.y - Math.sin(site.angle) * 11;
          octagon(c, site.x, site.y + 1, 11, 7, '#415d77');
          crystal(c, site.x, site.y, time);
          arrow(c, x, y + 3, site.angle, '#bdf6da');
        }]),
        [s.y, () => stack('rover', s.x, s.y, s.heading, .85)],
      ];
      drawables.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
    },
    hud: (s) => [s.tip || (s.remaining.length ? '采集晶体' : '返回着陆台'), `晶体 ${3 - s.remaining.length} / 3`],
  });

  const lanes = [62, 120, 178];
  const waves = [[0, 2], [1], [0, 1], [2], [1, 2], [0, 2], [1], [0, 1], [2], [1, 2], [0, 2]];
  P.register({
    id: 'drift', title: '陨石漂移', category: '闪避', theme: 'dust', icon: 'rover',
    description: '切换车道，在不断落下的陨石之间找空位。',
    goal: '左右换道，保住护盾并穿过 15 秒陨石区。',
    help: '按一次 ← / → 或 A / D 换一条车道。红色标记提示下一波陨石。',
    keys: ['left', 'right'],
    create: () => ({ lane: 1, x: lanes[1], heading: north, hp: 3, next: 0, rocks: [], hit: 0 }),
    update(s, input, dt, t) {
      const shift = Number(input.pressed('right')) - Number(input.pressed('left'));
      s.lane = clamp(s.lane + shift, 0, 2);
      const delta = lanes[s.lane] - s.x;
      s.x += clamp(delta, -190 * dt, 190 * dt);
      s.heading = turn(s.heading, north + clamp(delta / 50, -.53, .53), dt * 11);
      s.hit = Math.max(0, s.hit - dt);
      if (s.next < waves.length && t >= .75 + s.next * 1.05) {
        const wave = s.next++;
        for (const lane of waves[wave]) s.rocks.push({ lane, y: 5, speed: 91 + wave * 3.1 });
      }
      for (const o of s.rocks) {
        o.y += o.speed * dt;
        if (Math.abs(o.y - 184) < 15 && Math.abs(lanes[o.lane] - s.x) < 19 && s.hit === 0) {
          s.hp--;
          s.hit = .8;
          o.y = 250;
        }
      }
      s.rocks = s.rocks.filter((o) => o.y < 256);
      if (s.hp === 0) input.lose('护盾耗尽。看准红色标记，提前换道。');
      else if (t >= 15) input.win('成功穿过陨石区。');
    },
    draw(s, { c, stack, time }) {
      rect(c, 31, 2, 178, 236, '#5e465f');
      rect(c, 29, 2, 3, 236, '#bd8d9f');
      rect(c, 209, 2, 3, 236, '#bd8d9f');
      for (const x of [91, 149]) {
        for (let y = -24; y < 240; y += 24) rect(c, x, y + (time * 94) % 24, 1, 11, '#c096a3');
      }
      const next = waves[s.next];
      if (next && time > s.next * 1.05 + .32) {
        for (const i of next) {
          rect(c, lanes[i] - 13, 8, 26, 13, '#754459');
          label(c, '!', lanes[i], 15, '#ffc19c', 12);
        }
      }
      for (const o of s.rocks) {
        poly(c, lanes[o.lane], o.y, [[-6, -4], [-3, -21], [5, -25], [7, -4]], '#e191826d');
        rock(c, lanes[o.lane], o.y, 13, '#c98a92');
      }
      if (s.hit === 0 || Math.floor(s.hit * 20) % 2 === 0) stack('rover', s.x, 188, s.heading, .94);
      rect(c, s.x - 4, 205 + Math.sin(time * 20) * 3, 2, 6, '#f6c992');
      rect(c, s.x + 4, 205 + Math.sin(time * 20) * 3, 2, 6, '#f6c992');
    },
    hud: (s, t) => [`护盾 ${s.hp} / 3`, `剩余 ${Math.max(0, Math.ceil(15 - t))} 秒`],
  });

  const pad = { x: 153, y: 196 };
  P.register({
    id: 'landing', title: '软着陆', category: '飞行', theme: 'night', icon: 'shuttle',
    description: '控制横移和推力，把飞船稳稳放在着陆台上。',
    goal: '飞到着陆台上方。显示「速度安全」时可以落地。',
    help: '← / → 调整横移，↑ 或空格点火减缓下落。保持足够的燃料。',
    keys: ['left', 'right', 'up', 'action'], action: '点火',
    create: () => ({ x: 76, y: 49, vx: 0, vy: 0, fuel: 100, firing: false }),
    update(s, input, dt) {
      const side = Number(input.down('right')) - Number(input.down('left'));
      s.firing = (input.down('up') || input.down('action')) && s.fuel > 0;
      const burnSide = s.fuel > 0 ? side : 0;
      s.fuel = Math.max(0, s.fuel - dt * (Number(s.firing) * 17 + Math.abs(burnSide) * 6));
      s.vx = clamp((s.vx + burnSide * 55 * dt) * (1 - .28 * dt), -70, 70);
      s.vy = clamp(s.vy + (s.firing ? -42 : 30) * dt, -55, 95);
      s.x = clamp(s.x + s.vx * dt, 18, 222);
      s.y = Math.max(26, s.y + s.vy * dt);
      if (s.y >= pad.y) {
        s.y = pad.y;
        const centered = Math.abs(s.x - pad.x) <= 19;
        const slow = s.vy <= 39 && Math.abs(s.vx) <= 26;
        if (centered && slow) input.win('已在着陆台安全降落。');
        else input.lose(centered ? '接地速度过快。落地前再点火减速。' : '偏离着陆台。试着先对齐再下降。');
      }
    },
    draw(s, { c, stack, time }) {
      rect(c, 0, 0, 240, 186, '#313a65');
      for (let i = 1; i < 48; i++) {
        const x = (i * 131) % 238;
        const y = (i * 17 + i * i * 7) % 174;
        rect(c, x, y, i % 12 ? 1 : 2, 1, i % 5 ? '#656e9b' : '#c1c5d1');
      }
      poly(c, 0, 0, [[0, 178], [19, 170], [35, 177], [59, 181], [80, 168], [105, 172], [127, 185], [171, 182], [187, 174], [219, 180], [240, 168], [240, 240], [0, 240]], '#4f4a71');
      poly(c, 0, 0, [[0, 198], [26, 196], [63, 205], [92, 201], [127, 203], [174, 204], [204, 196], [240, 200], [240, 240], [0, 240]], '#3b3754');
      rock(c, 37, 209, 15); rock(c, 214, 219, 12); rock(c, 90, 224, 9);
      const aligned = Math.abs(s.x - pad.x) <= 19;
      const light = aligned ? '#aaf1c5' : '#f6c890';
      rect(c, pad.x - 25, pad.y + 1, 50, 7, '#2b273f');
      rect(c, pad.x - 25, pad.y, 50, 3, light);
      rect(c, pad.x - 21, pad.y - 5, 3, 5, light);
      rect(c, pad.x + 18, pad.y - 5, 3, 5, light);
      for (let y = 104; y < 190; y += 12) rect(c, pad.x, y, 1, 4, '#bdbbd469');
      octagon(c, s.x, 199, 10, 4, '#27284283');
      if (s.firing) {
        const flicker = Math.round(3 * Math.sin(30 * time));
        poly(c, s.x, s.y, [[-4, 0], [5, 0], [2, 14 + flicker], [0, 19 + flicker], [-3, 12]], '#e89c6a');
        rect(c, s.x - 2, s.y, 4, 8, '#fff2a8');
      }
      stack('shuttle', s.x, s.y - 6, south + s.vx / 75, 1.05, false);
      rect(c, 10, 223, 36, 4, '#645971');
      rect(c, 10, 223, Math.ceil(s.fuel / 3), 4, '#eabd92');
    },
    hud: (s) => [s.vy <= 39 && Math.abs(s.vx) <= 26 ? '速度安全' : '速度偏快', `燃料 ${Math.ceil(s.fuel)}% · 下落 ${Math.max(0, Math.round(s.vy))}`],
  });

  const radius = 66;
  const route = [-.895, .93, 2.78];
  const spot = (angle, r = radius) => ({ x: 120 + Math.cos(angle) * r, y: 121 + Math.sin(angle) * r });
  P.register({
    id: 'orbit', title: '环线快递', category: '时机', theme: 'orbit', icon: 'shuttle',
    description: '飞船绕轨道巡航，在正确站点放下包裹。',
    goal: '进入亮起的站点圆圈时投递。依次完成 3 站。',
    help: '看到飞船进入高亮站点，就按空格或「投递」。按错三次会结束本局。',
    keys: ['action'], action: '投递',
    create: () => ({ angle: -Math.PI / 2, delivered: 0, errors: 0, flash: 0 }),
    update(s, input, dt) {
      s.angle = wrapAngle(s.angle + dt * 1.57);
      s.flash = Math.max(0, s.flash - dt);
      if (!input.pressed('action')) return;
      if (Math.abs(wrapAngle(s.angle - route[s.delivered])) <= .24) {
        s.delivered++;
        if (s.delivered === route.length) input.win('3 个站点均已收到包裹。');
      } else {
        s.errors++;
        s.flash = .34;
        if (s.errors === 3) input.lose('投递失误三次。等飞船真正进圈再按。');
      }
    },
    draw(s, { c, stack, time }) {
      octagon(c, 120, 124, 44, 41, '#2e3055');
      octagon(c, 120, 117, 38, 35, '#6e79a3');
      octagon(c, 120, 118, 32, 30, '#596891');
      rock(c, 128, 110, 8, '#8fa2b9');
      rock(c, 104, 127, 7, '#8998b1');
      for (let i = 0; i < 64; i++) {
        const p = spot(TAU * i / 64);
        rect(c, p.x, p.y, 2, 2, i % 4 ? '#929fc3' : '#dfd6db');
      }
      for (let index = 0; index < route.length; index++) {
        const p = spot(route[index]);
        const active = index === s.delivered;
        const completed = index < s.delivered;
        const color = active ? '#ffe1a1' : completed ? '#91dfc3' : '#9299bd';
        const pulse = active ? Math.round(2 * Math.sin(time * 8)) : 0;
        octagon(c, p.x, p.y, 16 + pulse, 15 + pulse, color);
        octagon(c, p.x, p.y, 14 + pulse, 13 + pulse, '#46466b');
        label(c, completed ? '+' : `${index + 1}`, p.x, p.y, color, 12);
      }
      const p = spot(s.angle);
      stack('shuttle', p.x, p.y, s.angle + south, .78);
      if (s.flash) label(c, '!', p.x + 15, p.y - 12, '#ffc89e', 14);
    },
    hud: (s) => [`包裹 ${s.delivered} / 3`, `失误 ${s.errors} / 3`],
  });
})();
