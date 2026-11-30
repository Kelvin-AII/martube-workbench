(() => {
  const P = Pixel;
  const { rect, poly, octagon, ring, label, crystal, rock, clamp, distance, turn, vector } = P;
  const center = { x: 120, y: 123 };
  const shotsNeeded = 8;
  const incoming = [
    [120, 23], [216, 123], [120, 218], [24, 123], [120, 23],
    [24, 123], [216, 123], [120, 218], [216, 123], [120, 23],
  ];

  P.register({
    id: 'pulse', title: '冰矿脉冲', category: '瞄准', theme: 'ice', icon: 'turret',
    description: '旋转能源站的脉冲炮，击碎靠近的冰矿。',
    goal: '瞄准来袭冰矿，击碎 8 块。能源站承受不了第三次撞击。',
    help: '方向键瞄准，按住空格或「脉冲」持续发射。冰矿会从四个方向逼近。',
    keys: ['left', 'right', 'up', 'down', 'action'], action: '脉冲',
    create: () => ({ heading: -Math.PI / 2, destroyed: 0, hp: 3, next: 0, charge: 0, targets: [], shots: [], sparks: [] }),
    update(s, input, dt, t) {
      const v = vector(input);
      if (v.x || v.y) s.heading = turn(s.heading, Math.atan2(v.y, v.x), dt * 15);
      s.charge = Math.max(0, s.charge - dt);
      if (!s.charge && (input.down('action') || input.pressed('action'))) {
        const dx = Math.cos(s.heading);
        const dy = Math.sin(s.heading);
        s.charge = .25;
        s.shots.push({ x: center.x + dx * 13, y: center.y + dy * 13, dx, dy });
      }
      if (s.next < incoming.length && t >= .45 + s.next * .92) {
        const [x, y] = incoming[s.next++];
        s.targets.push({ x, y, heading: Math.atan2(center.y - y, center.x - x), id: s.next });
      }
      for (const target of s.targets) {
        target.x += Math.cos(target.heading) * 33 * dt;
        target.y += Math.sin(target.heading) * 33 * dt;
      }
      for (const shot of s.shots) {
        shot.x += shot.dx * 158 * dt;
        shot.y += shot.dy * 158 * dt;
        const hit = s.targets.findIndex((target) => distance(shot, target) < 10);
        if (hit !== -1) {
          const [target] = s.targets.splice(hit, 1);
          s.sparks.push({ x: target.x, y: target.y, life: .4 });
          shot.x = -20;
          s.destroyed++;
        }
      }
      s.shots = s.shots.filter(({ x, y }) => x >= 0 && x < 240 && y >= 0 && y < 240);
      s.targets = s.targets.filter((target) => {
        if (distance(target, center) > 15) return true;
        s.hp--;
        s.sparks.push({ ...center, life: .4 });
        return false;
      });
      for (const spark of s.sparks) spark.life -= dt;
      s.sparks = s.sparks.filter(({ life }) => life > 0);
      if (s.destroyed >= shotsNeeded) input.win('冰矿已清理，能源站安全。');
      else if (s.hp <= 0) input.lose('能源站被撞坏了。优先瞄准最靠近的冰矿。');
    },
    draw(s, { c, stack, time }) {
      for (const radius of [28, 63, 92]) ring(c, center.x, center.y, radius, '#b2d2d24c');
      rect(c, center.x - 1, 20, 2, 196, '#b3d8dc3d');
      rect(c, 17, center.y - 1, 206, 2, '#b3d8dc3d');
      octagon(c, center.x, center.y + 1, 23, 16, '#313b55');
      octagon(c, center.x, center.y, 19, 13, '#8db5bb');
      octagon(c, center.x, center.y, 17, 11, '#365a68');
      for (const target of s.targets) crystal(c, target.x, target.y, time, '#85b8e1', 1.23);
      for (const shot of s.shots) {
        rect(c, shot.x - 1, shot.y - 1, 3, 3, '#e5fff4');
        rect(c, shot.x - shot.dx * 5 - 1, shot.y - shot.dy * 5 - 1, 2, 2, '#9aefcb');
      }
      stack('turret', center.x, center.y, s.heading, 1.16);
      for (const spark of s.sparks) {
        ring(c, spark.x, spark.y, 4 + (.4 - spark.life) * 27, '#e1e9b9');
        rect(c, spark.x - 1, spark.y - 1, 2, 2, '#fff1be');
      }
    },
    hud: (s) => [`清理 ${Math.min(s.destroyed, shotsNeeded)} / ${shotsNeeded}`, `能源站 ${Math.max(0, s.hp)} / 3`],
  });

  const rain = [
    [2, false], [1, false], [3, false], [2, true], [4, false], [1, false], [3, true],
    [0, false], [2, false], [4, false], [1, true], [2, false], [0, false], [3, false],
  ];
  const columns = [38, 79, 120, 161, 202];
  const bucketY = 194;
  P.register({
    id: 'rain', title: '雨滴收集', category: '反应', theme: 'rain', icon: 'bucket',
    description: '挪动水桶接住雨滴，避开橙色火星。',
    goal: '接住 8 颗青色雨滴。火星落进桶里会扣耐久。',
    help: '长按 ← / → 或 A / D 移动水桶。水滴是青色，火星是橙色。',
    keys: ['left', 'right'],
    create: () => ({ x: 120, caught: 0, life: 2, next: 0, drops: [], splash: 0 }),
    update(s, input, dt, t) {
      s.x = clamp(s.x + vector(input).x * 150 * dt, 21, 219);
      s.splash = Math.max(0, s.splash - dt);
      if (s.next < rain.length && t >= .4 + s.next * .63) {
        const [column, hot] = rain[s.next++];
        s.drops.push({ x: columns[column], y: 18, hot, checked: false });
      }
      for (const item of s.drops) {
        item.y += dt * 102;
        if (!item.checked && item.y >= bucketY - 9) {
          item.checked = true;
          if (Math.abs(item.x - s.x) < 17) {
            if (item.hot) s.life--;
            else s.caught++;
            s.splash = .28;
            item.y = 261;
          }
        }
      }
      s.drops = s.drops.filter(({ y }) => y < 249);
      if (s.life <= 0) input.lose('水桶被火星烫坏了。优先躲开橙色火星。');
      else if (s.caught >= 8) input.win('雨水足够灌溉绿洲了。');
      else if (s.next === rain.length && !s.drops.length) input.lose('这一阵雨结束了。再接几滴就能装满。');
    },
    draw(s, { c, stack, time }) {
      poly(c, 0, 0, [[5, 28], [39, 16], [72, 23], [112, 12], [146, 24], [185, 17], [235, 32], [235, 48], [191, 52], [129, 40], [76, 58], [36, 48], [5, 50]], '#79a1a2');
      for (const x of columns) {
        for (let y = 49; y < 183; y += 14) rect(c, x, y, 1, 7, '#afcecb5c');
      }
      for (let n = 0; n < 31; n++) {
        const x = (n * 37 + 5) % 233;
        const y = (n * 19 + time * 32) % 153 + 34;
        rect(c, x, y, 1, 4, '#90c8c055');
      }
      rect(c, 8, 204, 224, 10, '#67908b');
      rect(c, 8, 204, 224, 1, '#8ab4ac');
      for (const drop of s.drops) {
        const color = drop.hot ? '#e89c70' : '#82ece0';
        poly(c, drop.x, drop.y, [[0, -8], [4, -1], [4, 3], [1, 5], [-3, 4], [-4, 0]], color);
        rect(c, drop.x - 2, drop.y - 1, 2, 2, '#fff1ce');
      }
      stack('bucket', s.x, bucketY + 5, 1.55, 1.17);
      if (s.splash) {
        const radius = 6 + (.28 - s.splash) * 58;
        ring(c, s.x, bucketY - 12, radius, '#c2f8d3');
      }
      for (let j = 0; j < 8; j++) rect(c, 89 + j * 8, 224, 5, 4, j < s.caught ? '#9be9ca' : '#365961');
    },
    hud: (s) => [`雨滴 ${s.caught} / 8`, `水桶耐久 ${s.life} / 2`],
  });

  const gaps = [[93, 121], [175, 206], [260, 295], [345, 378], [430, 466]];
  const finishAt = 523;
  const overGap = (x) => gaps.some(([left, right]) => x > left && x < right);
  P.register({
    id: 'jump', title: '断桥跳跃', category: '跑酷', theme: 'sunset', icon: 'bot',
    description: '机器人自动前进，在桥面边缘起跳。',
    goal: '跳过 5 处断桥，跑到终点信标。',
    help: '按空格、↑ 或「跳跃」。接近断桥边缘再起跳，每次落地后可以再次起跳。',
    keys: ['up', 'action'], action: '跳跃',
    create: () => ({ x: 32, height: 0, speedY: 0, passed: 0 }),
    update(s, input, dt) {
      if (!s.height && (input.pressed('up') || input.pressed('action'))) s.speedY = 164;
      s.x += 68 * dt;
      if (s.speedY || s.height) {
        s.height = Math.max(0, s.height + s.speedY * dt);
        s.speedY = s.height > 0 ? s.speedY - 419 * dt : 0;
      }
      s.passed = gaps.filter(([, right]) => s.x >= right).length;
      if (!s.height && overGap(s.x)) input.lose('掉进断桥了。下次靠近边缘再跳。');
      else if (s.x >= finishAt && !s.height) input.win('5 处断桥已通过，抵达信标。');
    },
    draw(s, { c, stack, time }) {
      const viewX = s.x - 63;
      rect(c, 0, 0, 240, 137, '#635071');
      for (let i = 0; i < 35; i++) {
        const x = ((i * 117 - viewX * .22) % 246 + 246) % 246;
        const y = 9 + (i * 3 + i * i) % 86;
        rect(c, x, y, 2, 1, '#b48caa');
      }
      octagon(c, 164, 55, 23, 21, '#e4ab8e');
      poly(c, 0, 0, [[0, 114], [22, 95], [39, 104], [58, 93], [83, 108], [101, 97], [119, 103], [143, 85], [165, 105], [180, 93], [208, 105], [230, 87], [240, 99], [240, 210], [0, 210]], '#4a3e61');
      rect(c, 0, 149, 240, 91, '#382b54');
      for (let y = 166; y < 240; y += 12) {
        for (let x = -(viewX % 22); x < 240; x += 22) rect(c, x, y, 9, 1, '#654d74');
      }
      const segments = [[-80, gaps[0][0]], ...gaps.map(([, end], index) => [end, gaps[index + 1]?.[0] ?? 710])];
      for (const [start, end] of segments) {
        const left = Math.max(-2, start - viewX);
        const right = Math.min(242, end - viewX);
        if (right <= left) continue;
        rect(c, left, 148, right - left, 7, '#e5aa88');
        rect(c, left, 155, right - left, 18, '#826286');
        rect(c, left, 169, right - left, 10, '#554466');
        for (let x = Math.ceil((left + viewX) / 12) * 12 - viewX; x < right - 2; x += 12) rect(c, x, 158, 3, 4, '#b7819a');
      }
      const next = gaps.find(([left]) => left >= s.x);
      if (next) {
        const warning = next[0] - viewX - 9;
        if (warning < 233) label(c, '!', warning, 139, '#ffd1a0', 11);
      }
      const finish = finishAt - viewX;
      if (finish < 260) {
        rect(c, finish - 10, 144, 20, 4, '#a8e8bc');
        stack('beacon', finish, 146, time * .7, 1.12);
      }
      if (!overGap(s.x)) octagon(c, 63, 151, 12, 4, '#4332519c');
      stack('bot', 63, 148 - s.height, 0.2 + s.height * .012, 1.1, false);
    },
    hud: (s) => [`断桥 ${s.passed} / 5`, `终点 ${Math.min(100, Math.floor(100 * s.x / finishAt))}%`],
  });
})();
