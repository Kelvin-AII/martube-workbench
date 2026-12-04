import {tau,mod,clamp,random,pick,colors,rect,dot,line,arc,text,gem,bar} from './draw.js';
const green='#76f0be',red='#ff8797',white='#f4fbff';
const dialPoint=(angle,r)=>[80+Math.cos(angle)*r,80+Math.sin(angle)*r];
const angleDiff=(a,b)=>Math.abs(mod(a-b+Math.PI,tau)-Math.PI);
function score(s,hit,sound){
  if(hit){s.score++;sound(650+s.score*50);if(s.score>=s.goal)s.result='win';}
  else {s.misses++;sound(165);if(s.misses>=s.limit)s.result='lose';}
}
const progress=s=>s.score+' / '+s.goal+'   ·   '+(s.limit-s.misses)+'♥';
const turns=index=>({score:0,goal:4+Math.floor(index/4),misses:0,limit:3});

const beacon={
  create(i){
    const rng=random(i.seed),width=.23-i.index*.006;
    const lights=Array.from({length:14},()=>.23+rng()*.55);
    return {...turns(i.index),lights,width,phase:0,attempt:0,speed:.5+i.index*.028,feedback:0,cue:'',armed:false};
  },
  step(s,dt,keys,sound){
    if(s.feedback>0){s.feedback-=dt;return;}
    s.phase+=dt*s.speed;
    if(s.phase>=1){score(s,false,sound);s.phase=0;s.attempt++;s.cue='错过信号';s.feedback=.34;}
  },
  down(s,id,sound){
    if(!s.armed){s.armed=true;sound(415);return;}
    if(s.feedback>0)return;
    const hit=Math.abs(s.phase-s.lights[s.attempt])<s.width/2;
    score(s,hit,sound);s.cue=hit?'发送成功':'未对准';s.phase=0;s.attempt++;s.feedback=.48;
  },
  draw(c,s,a){
    rect(c,18,74,124,13,'#0a172e',6);
    rect(c,20+(s.lights[s.attempt]||.5)*120-s.width*60,75,s.width*120,11,green);
    dot(c,20+s.phase*120,80,5,white);dot(c,20+s.phase*120,80,2,a);
    for(let i=0;i<s.goal;i++)dot(c,80+(i-(s.goal-1)/2)*12,53,3,i<s.score?green:'#ffffff42');
    text(c,s.feedback>0?s.cue:s.armed?'对准亮区发送':'按发送键开始',80,113,10);
  },hud:progress
};

const charge={
  create(i){
    const rng=random(i.seed);
    return {...turns(i.index),bands:Array.from({length:14},()=>.25+rng()*.6),width:.22-i.index*.005,energy:0,held:false,attempt:0,animation:0,target:0,speed:.49+i.index*.02,hit:false};
  },
  step(s,dt){if(s.held)s.energy=clamp(s.energy+dt*s.speed,0,1);s.animation=Math.max(0,s.animation-dt);},
  down(s){if(!s.animation){s.held=true;s.energy=0;}},
  up(s,id,sound){
    if(!s.held)return;
    s.held=false;s.animation=.52;s.target=s.energy;
    s.hit=Math.abs(s.energy-s.bands[s.attempt])<s.width/2;
    score(s,s.hit,sound);s.energy=0;s.attempt++;
  },
  cancel(s){s.held=false;s.energy=0;},
  draw(c,s,a){
    const target=s.bands[s.attempt]||.5;
    line(c,20,100,141,100,'#ffffff56',2);
    rect(c,21+target*118-s.width*59,88,s.width*118,13,green,4);
    if(s.animation>0){const t=1-s.animation/.52;gem(c,25+s.target*113*t,97-48*Math.sin(t*Math.PI),5,s.hit?green:red);}
    else {rect(c,20,86,10,11,'#e7edff',3);gem(c,25,81,5,a);}
    bar(c,20,113,120,8,s.energy,a);
    if(!s.animation)line(c,20+(target-s.width/2)*120,122,20+(target+s.width/2)*120,122,green,2);
    text(c,s.held?'蓄力 '+Math.round(s.energy*100)+'%':'按住蓄力 · 松手投送',80,134,9);
  },hud:progress
};

const dial={
  create(i){
    const rng=random(i.seed);
    return {...turns(i.index),angle:0,targets:Array.from({length:14},()=>rng()*tau),width:.62-i.index*.019,speed:1.45+i.index*.045,attempt:0};
  },
  step(s,dt,keys){const direction=Number(keys.has('right'))-Number(keys.has('left'));s.angle=mod(s.angle+dt*s.speed*direction,tau);},
  down(s,id,sound){if(id==='action'){score(s,angleDiff(s.angle,s.targets[s.attempt])<s.width/2,sound);s.attempt++;}else s.angle=mod(s.angle+(id==='left'?-.08:.08),tau);},
  draw(c,s,a){
    arc(c,80,80,41,0,tau,'#ffffff30',5);arc(c,80,80,34,0,tau,'#0e1a39',2);
    const target=s.targets[s.attempt]||0;
    arc(c,80,80,41,target-s.width/2,target+s.width/2,green,7);
    const [x,y]=dialPoint(s.angle,45);line(c,80,80,x,y,a,4);dot(c,80,80,7,white);gem(c,x,y,5,white);
  },hud:progress
};

const orbit={
  create(i){
    const rng=random(i.seed),goal=5+Math.floor(i.index/4),objects=[];
    for(let n=0;n<goal+5;n++)objects.push({angle:(n+1)*.82,rail:pick(rng,2),hazard:n%4===2});
    return {angle:0,rail:0,objects,score:0,goal,misses:0,limit:3,speed:.67+i.index*.022};
  },
  step(s,dt,keys,sound){
    const previous=s.angle;s.angle+=dt*s.speed;
    for(const o of s.objects){
      if(o.angle<=previous||o.angle>s.angle)continue;
      if(!o.hazard){score(s,s.rail===o.rail,sound);if(s.result)break;}
      else if(s.rail===o.rail){score(s,false,sound);if(s.result)break;}
    }
    if(!s.result&&s.angle>s.objects.at(-1).angle+.5)s.result='lose';
  },
  down(s,id,sound){s.rail=1-s.rail;sound(s.rail?440:350);},
  draw(c,s,a){
    arc(c,80,80,24,0,tau,'#ffffff3b',2);arc(c,80,80,43,0,tau,'#ffffff3b',2);dot(c,80,80,9,'#ffffff28');
    for(const o of s.objects){
      if(o.angle<s.angle-.09||o.angle>s.angle+2.65)continue;
      const [x,y]=dialPoint(o.angle-Math.PI/2,o.rail?43:24);gem(c,x,y,5,o.hazard?red:green);
      if(o.hazard)text(c,'×',x,y,7,'#351d39');
    }
    const [x,y]=dialPoint(s.angle-Math.PI/2,s.rail?43:24);dot(c,x,y,5,a);dot(c,x,y,2,white);
  },hud:progress
};

const balance={
  create(i){
    const rng=random(i.seed);
    return {x:i.index%2?-.23:.23,v:0,tilt:0,time:0,stable:0,goal:4+i.index*.22,phase:rng()*tau,wind:.30+i.index*.024,width:.29-i.index*.004,offset:0};
  },
  step(s,dt,keys,sound){
    const drive=Number(keys.has('right'))-Number(keys.has('left'));s.time+=dt;
    s.tilt+=(drive*.36-s.tilt)*dt*5;
    s.v=(s.v+dt*(s.tilt*2.6+Math.sin(s.phase+s.time*1.8)*s.wind))*Math.pow(.38,dt);
    s.x+=s.v*dt;
    s.offset=Math.sin(s.phase+s.time*(.74+s.wind*.25))*(.48+s.wind*.2);
    if(Math.abs(s.x-s.offset)<=s.width)s.stable=Math.min(s.goal,s.stable+dt);
    else s.stable=Math.max(0,s.stable-dt*.6);
    if(Math.abs(s.x)>1){s.result='lose';sound(170);}
    else if(s.stable>=s.goal){s.result='win';sound(760);}
  },
  down(s,id){s.v+=id==='left'?-.08:.08;},
  draw(c,s,a){
    c.save();c.translate(80,91);c.rotate(s.tilt);
    line(c,-52,0,52,0,'#e5eafc',6);line(c,(s.offset-s.width)*52,0,(s.offset+s.width)*52,0,green,6);dot(c,clamp(s.x,-1,1)*52,-8,7,a);c.restore();
    gem(c,80,105,8,'#ffffff50');bar(c,30,124,100,6,s.stable/s.goal,a);
    text(c,'保持在亮段',80,51,11);
  },hud:s=>s.stable.toFixed(1)+' / '+s.goal.toFixed(1)+' 秒'
};

const catchGame={
  create(i){
    const rng=random(i.seed),goal=5+Math.floor(i.index/3),count=goal+4,wind=(i.index%3-1)*(.12+i.index*.028);
    const parcels=Array.from({length:count+Math.floor(count/3)},(_,id)=>({
      start:id*Math.max(.68,1.14-i.index*.021)+.35,x:.18+rng()*.64,hazard:id%4===3,seed:rng()
    }));
    return {x:.5,goal,wind,parcels,score:0,misses:0,limit:3,time:0,duration:1.35-i.index*.017};
  },
  step(s,dt,keys,sound){
    const movement=Number(keys.has('right'))-Number(keys.has('left'));s.x=clamp(s.x+dt*.76*movement,.12,.88);s.time+=dt;
    for(const p of s.parcels){
      const t=(s.time-p.start)/s.duration;if(t<1||p.done)continue;
      p.done=true;const near=Math.abs(s.x-this.x(s,p,1))<.15;
      if(p.hazard){if(near)score(s,false,sound);}
      else score(s,near,sound);
      if(s.result)break;
    }
    if(!s.result&&s.parcels.every(p=>p.done))s.result='lose';
  },
  x(s,p,t){return clamp(p.x+s.wind*t+Math.sin(t*4+p.seed*4)*.055,.13,.87);},
  down(s,id){s.x=clamp(s.x+(id==='left'?-.08:.08),.12,.88);},
  draw(c,s,a){
    for(const p of s.parcels){
      if(p.done)continue;const t=(s.time-p.start)/s.duration;
      if(t<-.22||t>1)continue;
      const x=this.x(s,p,clamp(t,0,1))*160,y=34+Math.max(0,t)*80;
      if(p.hazard){gem(c,x,y,6,red);text(c,'×',x,y,8,'#462033');}
      else {rect(c,x-5,y-5,10,10,colors[1],2);line(c,x-5,y,x+5,y,'#b57b48',1);}
    }
    rect(c,s.x*160-18,119,36,10,a,4);line(c,s.x*160-11,122,s.x*160+11,122,'#0d2d47',1);
    text(c,s.wind>0?'风向 →':s.wind<0?'← 风向':'微风',80,39,8,'#ffffff90');
  },hud:progress
};
export const actionRules={beacon,charge,dial,orbit,balance,catch:catchGame};
