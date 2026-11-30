import { createFoodShake } from './food-shake.js';

// The first wedge is centred at twelve o'clock. All bearings are clockwise.
const dishes = [
  {name:'牛肉面', draw:noodles}, {name:'披萨', draw:pizza},
  {name:'煎饺', draw:dumplings}, {name:'寿司', draw:sushi},
  {name:'汉堡', draw:burger}, {name:'咖喱饭', draw:curry},
  {name:'鸡肉卷', draw:wrap}, {name:'三明治', draw:sandwich}
];
const sectorSize = 360 / dishes.length;
const normalize = degrees => ((degrees % 360) + 360) % 360;
export function foodSectorAt(degrees) {
  return Math.floor(normalize(-degrees + sectorSize / 2) / sectorSize);
}

// Hand-painted food miniatures in a 48 × 48 design space. Outlines and cut
// edges use the ingredient's colour so they remain distinct on small screens.
function path(c, shape, fill, edge, width=1.6) {
  const p = new Path2D(shape);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(p); }
}
function oval(c, x,y,rx,ry,fill,edge,rotation=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);
  c.fillStyle=fill; c.fill();
  if (edge) { c.lineWidth=1.5; c.strokeStyle=edge; c.stroke(); }
}
function noodles(c) {
  path(c,'M4 20 Q5 37 21 39 Q35 41 42 22 Z','#fb7265','#985052');
  path(c,'M8 27 Q23 35 39 26',null,'#ffe1ae',2);
  oval(c,23.5,20.5,19,7.5,'#fff0bf','#985052');
  oval(c,24,21,16,4.7,'#bd723f');
  path(c,'M10 22 Q13 16 19 20 T28 19 M12 24 Q18 18 23 22 T34 20 M19 24 Q24 21 29 23','#ffd884','#ffe7a8',1.7);
  oval(c,16.5,17.7,5.7,3.8,'#a25e45','#7c4f41',-.28);
  path(c,'M23 18 q1-8 6-7 q4 2-2 8 M27 19 q5-8 9-5 q1 3-6 6','#68b86a','#3e8f59',1.25);
  path(c,'M29 19 L40 4 M32 20 L45 6',null,'#815741',1.8);
}
function pizza(c) {
  path(c,'M7 13 Q17 6 37 9 L21 41 Q20 43 19 40 Z','#ffc763','#a96737',2);
  path(c,'M8 14 Q20 8 35 11 L33 15 Q18 13 10 18 Z','#efa451','#a76739');
  path(c,'M8 13 Q17 6 36 9',null,'#ffe3a2',2.4);
  oval(c,18,20,3.2,2.8,'#f25845','#c34c39');
  oval(c,27,18,2.7,2.2,'#f25845','#c34c39');
  oval(c,21,29.5,2.7,2.5,'#f25845','#c34c39');
  path(c,'M23 22 q5-4 5-1 q0 3-5 3 M15 25 q-2 4 1 4 l2-2','#449d66');
}
function dumplings(c) {
  oval(c,23,29,20,9,'#e9faff','#86aab7');
  oval(c,23,28,16,5,'#c5e7ef');
  function one(x,y,r) {
    c.save(); c.translate(x,y); c.rotate(r);
    path(c,'M-11 2 Q-9-3-5-6 Q-2-10 0-7 Q4-10 5-6 Q9-6 9-2 Q14 1 11 3 Q-1 8-11 2Z','#fff1d3','#bd8858');
    path(c,'M-7-3 l3 3 M-2-5 l2 4 M3-5 l1 4 M7-3 l-1 3',null,'#d6aa71',1.4);
    path(c,'M-8 3 Q1 7 9 2',null,'#ce9657',2); c.restore();
  }
  one(16,25,-.50); one(28,20,.23); one(28,30,-.14);
}
function sushi(c) {
  function nigiri(x,y) {
    c.save(); c.translate(x,y); c.rotate(-.17);
    path(c,'M-11 0 Q-10-6 -3-6 L7-5 Q13-5 13 1 L12 6 Q9 9-3 8 L-10 6 Q-12 4-11 0Z','#fff5db','#b9a081');
    path(c,'M-13 0 Q-10-7-3-8 L7-7 Q13-5 14-1 L11 3 L-6 4 Q-12 4-13 0Z','#ff806e','#d25b58');
    path(c,'M-7-5 q3 1 4 5 M-1-6 q4 1 6 6 M6-4 q3 1 4 3',null,'#ffd2ae',1.7);
    c.restore();
  }
  nigiri(17,26);nigiri(29,17);
  path(c,'M25 31 q-1-6 5-9 q7 2 6 7 q-3 5-11 2Z','#61b57a','#3f9763');
}
function burger(c) {
  path(c,'M6 21 Q7 7 23 7 Q38 6 42 21 Q27 25 6 21Z','#efa148','#ab6c35');
  path(c,'M8 22 q6 3 12 1 q8 3 20-1 l2 4 q-4 2-8 0 q-4 6-9 1 q-5 4-10 0 q-7 3-10-1Z','#6abb57','#478948');
  path(c,'M8 29 q16 2 32-1 q3 4-2 6 q-15 5-30 0 q-4-3 0-5Z','#97694a','#79533f');
  path(c,'M11 28 l15 1 l-5 6 Z','#ffcc64','#d79a51',1);
  path(c,'M7 35 q15 3 34-1 q-1 8-18 8 q-15 0-16-7Z','#ffc979','#a97651');
  path(c,'M13 24 l7 1 m10 0 l8-1',null,'#fc5d4b',2.4);
  for (const [x,y,r] of [[15,15,-.7],[20,11,.4],[25,16,-.3],[30,12,.7],[34,17,-.3]]) oval(c,x,y,1.7,.8,'#ffeac1',null,r);
}
function curry(c) {
  oval(c,24,25,19.9,13.4,'#f5fcff','#8fa8b1',-.18);
  oval(c,24,25,16.6,10.4,'#e49a37',null,-.18);
  path(c,'M9 28 q-5-4 0-8 q-1-4 5-5 q2-4 7-1 q7 0 5 5 q3 3-1 6 q1 3-6 4 q-6 4-10-1Z','#fff5da','#decfab',1);
  path(c,'M27 17 l5-1 l3 4 l-5 2 Z M24 26 l5-3 l4 4 l-5 3 Z','#e9af6c','#ac7844',1.3);
  oval(c,35,24,2,1.5,'#67b76a');oval(c,30,30,1.6,1.3,'#67b76a');
  path(c,'M11 21 l2-1 m1 4 l2-1 m1-5 l3-1',null,'#e6d8b6',1.2);
}
function wrap(c) {
  c.save(); c.translate(24,25); c.rotate(.52);
  path(c,'M-11-9 Q-12-17 0-17 Q12-17 12-9 L7 14 Q4 18-2 18 Q-7 17-8 13Z','#e5b26c','#a5794b');
  oval(c,0,-10,10.6,5.2,'#dd874c','#b27a49');
  path(c,'M-9-10 q-4-7 2-7 q3-5 6 2 q5-7 8-3 q2 4-4 7Z','#71bd54','#468750');
  oval(c,4,-12,3,2,'#ee614c');
  path(c,'M-10-6 Q-4-3 10-8 L7 10 l-13 2Z','#fffaee','#efb67c',1.2);
  path(c,'M-8-1 l14 8',null,'#e8bd87',1.5);c.restore();
}
function sandwich(c) {
  path(c,'M5 22 L34 8 Q36 7 37 10 L43 31 L10 39 Z','#d89f66','#986d4f');
  path(c,'M7 24 L36 13 L40 26 l-30 11Z','#6abc70','#488a64');
  path(c,'M9 24 L37 14 L40 24 L10 34Z','#fa7662','#d9614d');
  path(c,'M5 20 L33 6 Q35 5 36 8 L42 23 L10 32 Z','#ffe2a7','#a5734c',1.8);
  path(c,'M9 20 L33 9 L37 21 L12 28Z','#fff0c4');
  path(c,'M15 21 l3-2 m4 2 l2-1 m4-6 l2 1',null,'#d8b779',1.5);
}
function drawWheel(canvas) {
  const c=canvas.getContext('2d');
  const size=canvas.width, r=size/2;
  const colours=['#99ddff','#baf2ca','#ffde80','#ffbfb7','#c9bcff','#aceafa','#ffcade','#c9ed91'];
  c.translate(r,r);
  for(let i=0;i<dishes.length;i++){
    const mid=(i*sectorSize-90)*Math.PI/180;
    const half=sectorSize*Math.PI/360;
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,mid-half,mid+half);c.closePath();
    c.fillStyle=colours[i];c.fill();
    c.lineWidth=size*.007;c.strokeStyle='#ffffff';c.stroke();
    c.beginPath();c.arc(Math.cos(mid)*r*.94,Math.sin(mid)*r*.94,r*.016,0,Math.PI*2);
    c.fillStyle='#ffffff';c.fill();
  }
}

export function createFoodSpinner(container) {
  container.classList.add('food-spinner');
  container.innerHTML = `<div class="food-dial"><div class="food-wheel"></div><div class="food-pointer" aria-hidden="true"></div>
    <button type="button" class="food-hub" aria-label="转动今天吃什么转盘"><img class="food-face" src="./assets/pingu-spinner.webp" alt="" draggable="false"></button></div>
    <div class="food-caption" role="status" aria-live="polite"></div>`;
  const wheel=container.querySelector('.food-wheel'),hub=container.querySelector('.food-hub');
  const caption=container.querySelector('.food-caption');
  const fields=document.createElement('canvas'); fields.width=fields.height=420;
  fields.className='food-sectors';fields.setAttribute('aria-hidden','true');drawWheel(fields);wheel.append(fields);
  dishes.forEach((dish,i)=>{
    const art=document.createElement('canvas');
    const theta=i*sectorSize*Math.PI/180;
    art.className='food-art';art.width=art.height=108;art.setAttribute('aria-hidden','true');
    art.style.left=(50+34.8*Math.sin(theta))+'%';art.style.top=(50-34.8*Math.cos(theta))+'%';
    const c=art.getContext('2d');c.scale(108/48,108/48);c.lineCap='round';c.lineJoin='round';
    dish.draw(c);wheel.append(art);
  });

  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=false, destroyed=false, angle=0, spin=null, result=null, frame=0, last=null;
  function paint(degrees) {
    angle=degrees;
    wheel.style.setProperty('--bearing',normalize(angle)+'deg');
  }
  function complete() {
    paint(normalize(spin.to));spin=null;
    const index=foodSectorAt(angle);
    result=dishes[index].name;
    container.dataset.phase='result';container.dataset.result=result;container.dataset.sector=String(index);
    caption.textContent=result;
    hub.setAttribute('aria-label','再转一次，今天吃什么');
    hub.removeAttribute('aria-disabled');
  }
  function pause() { cancelAnimationFrame(frame);frame=0;last=null; }
  function run(now) {
    frame=0;
    if(!active||!spin||document.hidden||destroyed)return;
    if(last!==null)spin.elapsed+=Math.max(0,now-last);
    last=now;
    const t=Math.min(1,spin.elapsed/spin.duration);
    if(t===1){complete();last=null;return;}
    const ease=t*t*(3-2*t);
    paint(spin.from+(spin.to-spin.from)*ease);
    frame=requestAnimationFrame(run);
  }
  function resume() {
    if(active && spin && !frame && !destroyed && !document.hidden){
      if(preference.matches)complete();
      else frame=requestAnimationFrame(run);
    }
  }
  function start() {
    if(!active||destroyed||spin)return;
    const sector=Math.floor(Math.random()*dishes.length);
    const offset=(Math.random()-.5)*sectorSize*.5;
    const target=normalize(-sector*sectorSize+offset);
    spin={from:angle,to:angle+720+normalize(target-angle),elapsed:0,duration:2350+Math.random()*250};
    result=null;delete container.dataset.result;delete container.dataset.sector;
    container.dataset.phase='spinning';caption.textContent='转动中…';
    hub.setAttribute('aria-disabled','true');
    resume();
  }
  function visibility(){if(document.hidden)pause();else resume();}
  function motionChanged(){if(preference.matches && active && spin){pause();complete();}}
  const shake = createFoodShake(start);
  function tapHub() { shake.requestFromGesture(); start(); }
  hub.addEventListener('click',tapHub);
  document.addEventListener('visibilitychange',visibility);
  preference.addEventListener('change',motionChanged);
  container.dataset.phase='idle';
  paint(0);
  return {
    setActive(value, fromGesture = false) {
      active = Boolean(value);
      shake.setActive(active);
      if (active && fromGesture) shake.requestFromGesture();
      if (active) resume(); else pause();
    },
    getState(){return {active,spinning:!!spin,result,sector:foodSectorAt(angle),angle:normalize(angle)};},
    destroy(){destroyed=true;active=false;pause();spin=null;shake.destroy();hub.removeEventListener('click',tapHub);
      document.removeEventListener('visibilitychange',visibility);preference.removeEventListener('change',motionChanged);
      container.replaceChildren();container.classList.remove('food-spinner');delete container.dataset.phase;delete container.dataset.result;delete container.dataset.sector;}
  };
}
