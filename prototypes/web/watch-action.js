import {clamp,dot,line,rect,text,arc,tau,mod,random,pick} from './draw.js';
import {ink,white,aqua,coral,gold,mint,violet,mark,track,dialPoint,bubble,spark,stepDots,zigzag} from './watch-draw.js?v=watch1';

const success=(s,sound)=>{s.result='win';sound(740,.16);};
const failure=(s,sound)=>{s.result='lose';sound(230,.15);};
const tone=(sound,n=0)=>sound(440+65*n,.07);

const cupTargets=[.57,.66,.48,.70,.54];
const cupWidths=[35,29,43,30,38];
const sip={
  create:()=>({cup:0,filled:0,foam:0,time:0,limit:3.9,lives:3,label:'按住开始倒'}),
  down(s){s.pouring=true;s.label='松手交杯';},
  cancel(s){s.pouring=false;},
  up(s,_id,sound){s.pouring=false;sipServe(s,sound);},
  step(s,dt,_held,sound){
    if(s.wait>0){
      s.wait=Math.max(0,s.wait-dt);
      if(s.wait===0){s.time=0;s.filled=0;s.foam=0;s.label='按住倒饮料';}
      return;
    }
    s.time+=dt;
    if(s.pouring){s.filled=Math.min(1.12,s.filled+dt*(.37+s.cup*.019));s.foam=Math.min(.10,s.foam+dt*.05);}
    else s.foam=Math.max(0,s.foam-dt*.16);
    if(s.time>=s.limit||s.filled>1.04){s.pouring=false;sipServe(s,sound,true);}
  },
  draw(c,s,_accent,poster){
    const width=cupWidths[s.cup%cupWidths.length],x=65-width/2,y=53,level=poster ? .24 : s.filled;
    rect(c,x-2,y-2,width+4,62,ink,7);rect(c,x,y,width,58,white,6);
    c.save();c.beginPath();c.roundRect(x,y,width,58,6);c.clip();
    const liquid=[coral,aqua,gold,mint,violet][s.cup%5];
    rect(c,x,y+58*(1-level),width,58*level,liquid,0);
    if(s.foam)rect(c,x,y+58*(1-level-s.foam),width,58*s.foam,'#fff3c5',1);
    for(let i=0;i<5;i++)if(level>.12){
      const bubbleY=y+58-mod(i*9+s.time*27,Math.max(5,58*level));
      dot(c,x+5+(i*13)%(width-10),bubbleY,i%2?2:1.2,'#ffffff9e');
    }
    c.restore();
    const target=y+58*(1-cupTargets[s.cup%5]);
    line(c,x-6,target,x+width+6,target,'#2f9b81',2.6);
    rect(c,53,33,24,6,ink,2);rect(c,62,36,6,12,ink,2);
    if(s.pouring)line(c,65,47,65,Math.max(53,y+58*(1-level-s.foam)),liquid,3);
    mark(c,109,87,20,s.wait>0?1:0);
    track(c,45,123,48,4,1-s.time/s.limit,coral);
    for(let i=0;i<3;i++)dot(c,102+i*7,125,2.2,i<s.lives?coral:'#88a8be');
  },
  hud:s=>s.label+' · '+Math.min(s.cup+1,5)+'/5',
};
function sipServe(s,sound,miss=false){
  if(s.wait>0)return;
  if(!miss&&Math.abs(s.filled+s.foam*.25-cupTargets[s.cup])<=.094){
    s.cup++;s.limit=Math.max(2.05,s.limit-.38);s.label='刚刚好';tone(sound,s.cup);
    if(s.cup===5){success(s,sound);return;}
  }else{
    s.lives--;s.label=miss?s.filled>1?'满出来了':'时间到':s.filled<cupTargets[s.cup]?'还差一点':'倒多了';tone(sound,-3);
    if(!s.lives){failure(s,sound);return;}
  }
  s.wait=.52;
}
const kiteGates=[70,54,91,100,66,83];
const kite={
  create:()=>({t:0,y:87,gates:kiteGates,score:0,misses:0,next:1.35}),
  step(s,dt,held,sound){
    s.t+=dt;s.y=clamp(s.y+(held.has('action')?-39:39)*dt,36,119);
    if(s.t<s.next)return;
    if(Math.abs(s.y-s.gates[s.score+s.misses])<=19){s.score++;tone(sound,s.score);}
    else{s.misses++;tone(sound,-2);}
    if(s.misses===3)failure(s,sound);
    else if(s.score+s.misses===s.gates.length)success(s,sound);
    s.next+=1.45;
  },
  draw(c,s){
    for(let j=0;j<3;j++){
      const target=s.gates[s.score+s.misses+j];
      if(target===undefined)continue;
      const x=51+(s.next+j*1.45-s.t)*54;
      rect(c,x-7,27,14,target-48,'#a0b0d9',5);
      rect(c,x-7,target+20,14,105-target,'#a0b0d9',5);
      spark(c,x,target,5,gold);
    }
    line(c,50,s.y+3,36,s.y+16,ink,1.5);
    line(c,36,s.y+16,42,s.y+24,ink,1.5);
    bubble(c,50,s.y,8,coral);
    mark(c,27,121,11,0);
    stepDots(c,s.score+s.misses,6);
  },
  hud:s=>s.t?'穿过 '+s.score+' · 失误 '+s.misses:'按住上升 · 松手下降'
};
const gaps=[[33,48],[115,132],[198,220],[286,309],[369,389],[468,493]];
const jump={
  create:()=>({x:0,y:0,v:0,ground:true,passed:0}),
  down(s,_key,sound){if(s.ground){s.v=97;s.ground=false;tone(sound,1);}},
  step(s,dt,_held,sound){
    s.x+=49*dt;
    const gap=gaps.some(([from,to])=>s.x>from&&s.x<to);
    if(!s.ground||gap){s.v-=205*dt;s.y+=s.v*dt;s.ground=false;}
    if(s.y<=0&&!gap&&s.y>=-4){s.y=0;s.v=0;s.ground=true;}
    if(s.y< -14){failure(s,sound);return;}
    s.passed=gaps.filter(([,to])=>s.x>=to).length;
    if(s.x>502)success(s,sound);
  },
  draw(c,s){
    let start=-150;
    for(const [left,right]of [...gaps,[620,620]]){
      rect(c,48+start-s.x,107,left-start,14,white,4);
      line(c,48+start-s.x,121,48+left-s.x,121,'#76b4d3',2);
      start=right;
    }
    mark(c,48,96-s.y,16,0);spark(c,110,52,9,gold);
  },
  hud:s=>s.x?'越过 '+s.passed+'/6':'按一下起跳'
};

const pinSigns=[1,-1,-1,1,-1,1];
const pin={
  create:()=>({time:0,sign:-1,index:0,passes:0,misses:0,next:1.15}),
  down(s,_id,sound){s.sign*=-1;tone(sound,s.sign>0?2:0);},
  step(s,dt,_held,sound){
    s.time+=dt;
    if(s.time<s.next)return;
    if(s.sign===pinSigns[s.index]){s.passes++;tone(sound,3);}else{s.misses++;tone(sound,-2);}
    s.index++;s.next+=1.07;
    if(s.misses>=3)failure(s,sound);
    else if(s.index===pinSigns.length)success(s,sound);
  },
  draw(c,s){
    for(const [index,sign]of [-1,1].entries()){
      const y=67+31*index;line(c,27,y,137,y,'#a1bad2',3);
      line(c,30,y,30,y+4,ink,2);text(c,sign<0?'−':'+',23,y,13,ink);
    }
    for(let i=0;i<3;i++){
      const sign=pinSigns[s.index+i];if(!sign)break;
      const x=50+(s.next+i*1.07-s.time)*59,y=sign<0?67:98;
      rect(c,x-5,y-11,10,22,sign<0?aqua:coral,3);
      text(c,sign<0?'−':'+',x,y,11,ink);
    }
    bubble(c,50,s.sign<0?67:98,8,s.sign<0?aqua:coral);
    stepDots(c,s.index,6,123);
  },
  hud:s=>s.time?'穿过 '+s.passes+' · 失误 '+s.misses:'按一下翻转电荷'
};

const sweep=t=>zigzag(t,31,129,.94);
const pulse={
  create:()=>({time:0,current:0,points:0,misses:0,shot:0,marks:Array.from({length:7},(_,i)=>sweep(.89+i*.93))}),
  down(s,_key,sound){
    s.shot=.14;
    const arrival=.89+s.current*.93;
    if(Math.abs(s.time-arrival)<=.20&&Math.abs(sweep(s.time)-s.marks[s.current])<=18){
      s.points++;s.current++;tone(sound,s.points);
      if(s.current===s.marks.length)success(s,sound);
    }
  },
  step(s,dt,_held,sound){
    s.time+=dt;s.shot=Math.max(0,s.shot-dt);
    if(s.time<=.89+s.current*.93+.20)return;
    s.current++;s.misses++;tone(sound,-2);
    if(s.misses>=3)failure(s,sound);
    else if(s.current===s.marks.length)success(s,sound);
  },
  draw(c,s){
    const x=sweep(s.time);
    line(c,26,108,134,108,'#8fabc9',2);
    mark(c,x,102,12,0);
    if(s.shot)line(c,x,57,x,95,gold,4);
    for(let i=s.current;i<Math.min(s.current+3,s.marks.length);i++){
      const y=88+(s.time-(.89+i*.93))*53;
      if(y>=34)bubble(c,s.marks[i],y,6,coral);
    }
  },
  hud:s=>s.time?'拦截 '+s.points+' · 漏过 '+s.misses:'对齐光球时按下'
};

const ice=[.82,.63,1.02];
const curl={
  create:()=>({round:0,power:0,position:0,phase:'ready',speed:0,points:0}),
  cancel(s){if(s.phase==='hold'){s.phase='ready';s.power=0;}},
  down(s,_id,sound){
    if(s.phase==='next'){s.round++;s.position=0;s.power=0;s.phase='ready';}
    if(s.phase==='ready'){s.phase='hold';tone(sound);}
  },
  up(s){if(s.phase==='hold'){s.phase='slide';s.speed=s.power*1.55;}},
  step(s,dt,_held,sound){
    if(s.phase==='hold')s.power=Math.min(1,s.power+dt*.60);
    if(s.phase!=='slide')return;
    const drag=ice[s.round],elapsed=Math.min(dt,s.speed/drag);
    s.position+=s.speed*elapsed-.5*drag*elapsed**2;s.speed=Math.max(0,s.speed-dt*drag);
    if(s.speed>0&&s.position<1.1)return;
    if(Math.abs(s.position-.68)<.15){s.points++;tone(sound,3);}else tone(sound,-2);
    if(s.round===2){if(s.points>=2)success(s,sound);else failure(s,sound);}
    else s.phase='next';
  },
  draw(c,s){
    rect(c,30,42,100,72,'#ffffffa8',17);
    for(const [r,color]of [[18,'#a4daf1'],[12,white],[7,coral]])dot(c,80,101-.68*68,r,color);
    bubble(c,80,101-Math.min(1.1,s.position)*68,7,gold);
    track(c,45,120,70,5,s.power,coral);
  },
  hud:s=>s.phase==='next'?'已命中 '+s.points+' · 按键下一轮':s.phase==='slide'?'滑行中':(['普通冰','光滑冰','粗冰'][s.round]+' · '+(s.round+1)+'/3'),
};

const tiltTargets=[69,83,91,76,66,82,90,75];
const tilt={
  create:()=>({t:0,x:80,v:0,index:0,collected:0}),
  step(s,dt,held,sound){
    s.t+=dt;s.v+=(held.has('action')?64:-64)*dt;s.v*=Math.exp(-dt*2.6);
    s.x=clamp(s.x+s.v*dt,38,122);
    if(s.t<(s.index+1)*1.15)return;
    if(Math.abs(s.x-tiltTargets[s.index])<16){s.collected++;tone(sound,s.collected);}
    s.index++;
    if(s.index===8){if(s.collected>=6)success(s,sound);else failure(s,sound);}
  },
  draw(c,s){
    const target=tiltTargets[Math.min(s.index,7)],slope=clamp(s.v/3,-9,9);
    line(c,31,100-slope,129,100+slope,ink,5);
    spark(c,target,69,9,gold);bubble(c,s.x,89+(s.x-80)/49*slope,9,aqua);
    dot(c,80,116,9,'#829cc0');track(c,43,125,74,4,mod(s.t,1.15)/1.15,mint);
  },
  hud:s=>s.t?'采到 '+s.collected+' · 第 '+Math.min(s.index+1,8)+'/8':'按住向右 · 松开向左'
};

const fish={
  create:()=>({t:0,tension:.18,distance:1,hooked:false}),
  down(s,_key,sound){if(!s.hooked){s.hooked=true;tone(sound,1);}},
  step(s,dt,held,sound){
    if(!s.hooked)return;
    s.t+=dt;
    const reeling=held.has('action'),fight=.08+.19*(.5+.5*Math.sin(s.t*3.2));
    s.tension=clamp(s.tension+dt*(reeling?(.25+fight):-.55),0,1);
    s.distance=clamp(s.distance+dt*(reeling?-.24:.028),0,1);
    if(s.tension>=1||s.t>16)failure(s,sound);
    else if(s.distance<=0)success(s,sound);
  },
  draw(c,s){
    rect(c,23,68,114,47,'#98d5e4',7);
    for(let i=0;i<4;i++)line(c,32+i*25,84,44+i*25,84,'#caedf4',2);
    const x=42+s.distance*64,y=94+Math.sin(s.t*4)*3;
    line(c,41,51,x,y,ink,1.3);mark(c,35,67,13,0);
    bubble(c,x,y,8,coral);line(c,x+6,y,x+13,y-5,coral,3);line(c,x+6,y,x+13,y+5,coral,3);
    track(c,47,125,66,5,s.tension,s.tension>.77?coral:mint);
  },
  hud:s=>s.hooked?(s.tension>.78?'线太紧，松手！':'剩余鱼线 '+Math.ceil(s.distance*100)+'%'):'按住收线 · 松手缓一缓'
};

const passOrder=[2,4,2,5,7,5,1];
const hazards=[6,7,6,1,3,2,7];
const orbit={
  create:()=>({a:0,dir:1,last:0,index:0,misses:0,started:false}),
  down(s,_key,sound){if(s.started)s.dir*=-1;else s.started=true;tone(sound,1);},
  step(s,dt,_held,sound){
    s.a+=s.dir*dt*2.2;
    const station=Math.round(s.a*8/tau),node=mod(station,8),distance=Math.abs(s.a-station*tau/8);
    if(distance>.13||station===s.last)return;
    s.last=station;
    if(node===hazards[s.index]){s.misses++;tone(sound,-2);if(s.misses===3)failure(s,sound);}
    else if(node===passOrder[s.index]){
      s.index++;tone(sound,2+s.index);
      if(s.index===passOrder.length)success(s,sound);
    }
  },
  draw(c,s){
    arc(c,80,79,38,0,tau,'#8eaccc',2);
    for(let i=0;i<8;i++){
      const [x,y]=dialPoint(i*tau/8,38,80,79);
      if(i===passOrder[s.index])spark(c,x,y,9,gold);
      else dot(c,x,y,i===hazards[s.index]?6:3,i===hazards[s.index]?coral:'#809fbf');
    }
    bubble(c,...dialPoint(s.a,38,80,79),6,aqua);
    mark(c,80,79,15,0);
  },
  hud:s=>s.started?'收集 '+s.index+'/7 · 失误 '+s.misses:'按键启动 · 再按翻向'
};

export const watchActionRules={sip,kite,jump,pin,pulse,curl,tilt,fish,orbit};
