// Positions are measured in radii of the round display. Down on the screen is +Y.
const GRAIN_COUNT = 620;
const STEP = 1 / 90;
const ARENA = .994;
const MIN_RADIUS = .018;
const MAX_RADIUS = .028;
const GRID_SIZE = 34;
const CELL_WIDTH = 2 / GRID_SIZE; // Larger than two touching grains.

const BEADS = [
  ['#10165a', '#253ab5', '#789aff'],
  ['#172675', '#304ac9', '#9caaff'],
  ['#142f99', '#305ef2', '#9dbaff'],
  ['#16449f', '#3889f7', '#a6d5ff'],
  ['#1966b0', '#4daefa', '#bdecff'],
  ['#2588ba', '#58ceff', '#dbf6ff'],
  ['#3f95b6', '#83dcff', '#f6ffff'],
  ['#769cc2', '#bcddf6', '#ffffff'],
  ['#9caacb', '#e0e6fa', '#ffffff']
];

function seededNoise(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createSandSimulation(seed = 0x91cfe) {
  const count = GRAIN_COUNT;
  const x = new Float32Array(count), y = new Float32Array(count);
  const vx = new Float32Array(count), vy = new Float32Array(count);
  const prevX = new Float32Array(count), prevY = new Float32Array(count);
  const radius = new Float32Array(count), mass = new Float32Array(count);
  const shade = new Uint8Array(count);
  const grid = new Int16Array(GRID_SIZE * GRID_SIZE);
  const next = new Int16Array(count);
  const noise = seededNoise(seed);
  let gx = 0, gy = 1, energy = 0, calmSteps = 0, sleeping = false, tick = 0;

  // Start with a poured bed. A staggered seed is relaxed by the collision solver
  // and every bead keeps its own color as the bands subsequently mix and spill.
  const starts = [];
  for (let row = 0; row < 48; row++) {
    for (let col = 0; col < 47; col++) {
      const px = -.995 + (col + .5 * (row % 2)) * .046 + (noise() - .5) * .009;
      const py = .969 - row * .040 + (noise() - .5) * .009;
      if (px * px + py * py < .966 ** 2) starts.push({x:px, y:py, depth:py - .23 * px + .022 * noise()});
    }
  }
  starts.sort((a,b) => b.depth - a.depth);
  const seeds = starts.slice(0,count);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(noise() * (i + 1));
    [seeds[i],seeds[j]] = [seeds[j],seeds[i]];
  }
  for (let i = 0; i < count; i++) {
    const p = seeds[i];
    x[i] = p.x; y[i] = p.y;
    radius[i] = MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * noise();
    mass[i] = radius[i] * radius[i];
    const strata = .665 - .28*p.y + .66*p.x + .18*Math.sin(p.x*6 + p.y*8) + (noise()-.5)*.18;
    shade[i] = Math.round(Math.min(1, Math.max(0, strata)) * (BEADS.length-1));
  }

  function setGravity(ax, ay) {
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) return false;
    const length = Math.max(1, Math.hypot(ax, ay));
    ax /= length; ay /= length;
    if (Math.abs(ax-gx) + Math.abs(ay-gy) < .002) return false;
    gx = ax; gy = ay; sleeping = false; calmSteps = 0;
    return true;
  }

  function shake(dx, dy, dz) {
    if (![dx, dy, dz].every(Number.isFinite) || Math.hypot(dx,dy,dz) < .008) return false;
    // Motion normal to the glass scatters the bed; in-plane motion translates it.
    for (let i=0; i<count; i++) {
      const spread = radius[i] / MAX_RADIUS;
      vx[i] = Math.max(-3, Math.min(3, vx[i] + dx + dz * x[i] * spread));
      vy[i] = Math.max(-3, Math.min(3, vy[i] + dy + dz * (y[i] - .5) * spread));
    }
    sleeping = false; calmSteps = 0;
    return true;
  }

  function projectWall(i) {
    const px = x[i], py = y[i], d2 = px*px + py*py, limit = ARENA - radius[i];
    if (d2 <= limit*limit) return;
    const distance = Math.sqrt(d2), nx = px/distance, ny = py/distance;
    const slip = (px-prevX[i]) * -ny + (py-prevY[i]) * nx;
    const friction = Math.min(Math.abs(slip), (distance-limit)*.30) * Math.sign(slip);
    x[i] = nx*limit + ny*friction;
    y[i] = ny*limit - nx*friction;
  }

  function solveContacts() {
    grid.fill(-1);
    for (let i=0; i<count; i++) {
      projectWall(i);
      const cx=Math.floor((x[i]+1)/CELL_WIDTH), cy=Math.floor((y[i]+1)/CELL_WIDTH);
      const cell=cx + cy*GRID_SIZE;
      // Only older entries in this pass are present, so each pair resolves once.
      for (let oy=Math.max(0,cy-1); oy<=Math.min(GRID_SIZE-1,cy+1); oy++) {
        for (let ox=Math.max(0,cx-1); ox<=Math.min(GRID_SIZE-1,cx+1); ox++) {
          for (let j=grid[ox+oy*GRID_SIZE]; j!==-1; j=next[j]) {
            const dx=x[i]-x[j], dy=y[i]-y[j], d2=dx*dx+dy*dy, reach=radius[i]+radius[j];
            if (d2>=reach*reach) continue;
            const distance=Math.sqrt(Math.max(d2,1e-12)), nx=dx/distance, ny=dy/distance;
            const depth=reach-distance;
            const slip = (dx-prevX[i]+prevX[j]) * -ny + (dy-prevY[i]+prevY[j]) * nx;
            const tangential = Math.min(Math.abs(slip), depth*.22)*Math.sign(slip);
            const mx=nx*depth+ny*tangential, my=ny*depth-nx*tangential;
            const share=mass[j]/(mass[i]+mass[j]);
            x[i]+=mx*share; y[i]+=my*share;
            x[j]-=mx*(1-share); y[j]-=my*(1-share);
          }
        }
      }
      next[i]=grid[cell]; grid[cell]=i;
    }
  }

  function step() {
    if (sleeping) return;
    const accel = 6.8 * STEP, drag = .986;
    for (let i=0; i<count; i++) {
      prevX[i]=x[i]; prevY[i]=y[i];
      x[i]+= (vx[i]*drag + gx*accel)*STEP;
      y[i]+= (vy[i]*drag + gy*accel)*STEP;
    }
    for (let pass=0; pass<7; pass++) solveContacts();
    let sum=0, fastest=0;
    for (let i=0; i<count; i++) {
      projectWall(i);
      vx[i]=(x[i]-prevX[i])/STEP; vy[i]=(y[i]-prevY[i])/STEP;
      const speed2=vx[i]**2+vy[i]**2;
      sum+=speed2; fastest=Math.max(fastest,speed2);
    }
    energy=sum/count;
    calmSteps=energy<.00014 && fastest<.012 ? calmSteps+1 : 0;
    if (calmSteps>42) {
      sleeping=true; energy=0; vx.fill(0); vy.fill(0);
    }
    tick++;
  }

  function getState() {
    let sx=0, sy=0;
    for (let i=0; i<count; i++) {sx+=x[i];sy+=y[i];}
    return {count, tick, sleeping, energy, gravity:{x:gx,y:gy},center:{x:sx/count,y:sy/count}};
  }

  return {x,y,radius,shade,count,step,setGravity,shake,getState,get sleeping(){return sleeping;}};
}

function createBeadAtlas() {
  const tile=32;
  const atlas=document.createElement('canvas');
  atlas.width=tile*BEADS.length; atlas.height=tile*2;
  const ctx=atlas.getContext('2d');
  BEADS.forEach(([shadow,body,glint],i)=>{
    const cx=(i+.5)*tile,cy=tile/2,r=14;
    const color=ctx.createRadialGradient(cx-r*.32,cy-r*.44,.3,cx,cy,r);
    color.addColorStop(0,glint); color.addColorStop(.32,body); color.addColorStop(.71,body); color.addColorStop(1,shadow);
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.50)';
    ctx.beginPath();ctx.ellipse(cx-r*.34,cy-r*.43,r*.19,r*.105,-.4,0,Math.PI*2);ctx.fill();

    // The second atlas row carries low-intensity spill light for the OLED bed.
    const halo=ctx.createRadialGradient(cx,cy+tile,0,cx,cy+tile,tile/2);
    halo.addColorStop(0,body+'75'); halo.addColorStop(.48,body+'33'); halo.addColorStop(1,body+'00');
    ctx.fillStyle=halo;ctx.fillRect(i*tile,tile,tile,tile);
  });
  return {atlas,tile};
}

export function createGravitySand(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const {atlas,tile}=createBeadAtlas();
  const sand=createSandSimulation();
  let active=false,disposed=false,raf=0,previous=0,balance=0,background;
  let scaledWidth=0,scaledHeight=0;
  function draw() {
    const w=canvas.width,h=canvas.height,unit=Math.min(w,h)/2;
    if (!w || !h || !ctx) return;
    if (w!==scaledWidth || h!==scaledHeight) {
      scaledWidth=w;scaledHeight=h;
      background=ctx.createRadialGradient(w*.55,h*.72,unit*.03,w*.5,h*.5,unit*1.2);
      background.addColorStop(0,'#091237'); background.addColorStop(.67,'#050b22'); background.addColorStop(1,'#020411');
    }
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
    // One diffuse sample lights the gaps between several adjacent glass beads.
    for (let i=0;i<sand.count;i+=4) {
      const d=sand.radius[i]*unit*7;
      ctx.drawImage(atlas,tile*sand.shade[i],tile,tile,tile,
        w/2+sand.x[i]*unit-d/2,h/2+sand.y[i]*unit-d/2,d,d);
    }
    for (let i=0;i<sand.count;i++) {
      const d=sand.radius[i]*unit*tile/14;
      ctx.drawImage(atlas,tile*sand.shade[i],0,tile,tile,
        w/2+sand.x[i]*unit-d/2,h/2+sand.y[i]*unit-d/2,d,d);
    }
  }
  function frame(now) {
    raf=0;
    if (!active || disposed || document.hidden) return;
    balance+=previous ? Math.min(.045,Math.max(0,(now-previous)/1000)) : STEP;
    previous=now;
    while(balance>=STEP) {sand.step();balance-=STEP;}
    draw();
    if (!sand.sleeping) raf=requestAnimationFrame(frame);
    else {previous=0;balance=0;}
  }
  function schedule() {
    if (active && !disposed && !document.hidden && !raf) raf=requestAnimationFrame(frame);
  }
  function pauseLoop() {cancelAnimationFrame(raf);raf=0;previous=0;balance=0;}
  function resize() {
    if (!active || disposed) return;
    const dpr=Math.min(2,window.devicePixelRatio || 1);
    const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
    if (!w || !h) return;
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
    draw();
  }
  function visibility(){if (document.hidden) pauseLoop();else schedule();}
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange',visibility);
  return {
    setGravity(x,y){if(sand.setGravity(x,y))schedule();},
    shake(x,y,z){if(sand.shake(x,y,z))schedule();},
    setActive(enabled){
      if (active===Boolean(enabled) || disposed) return;
      active=Boolean(enabled);
      if(active){resize();schedule();} else pauseLoop();
    },
    getState(){return {...sand.getState(),active};},
    destroy(){disposed=true;active=false;pauseLoop();observer.disconnect();document.removeEventListener('visibilitychange',visibility);}
  };
}
