import {clamp,dot,line,rect,text,arc,tau,mod,random,shuffle,pick} from './draw.js';
import {ink,white,aqua,coral,gold,mint,violet,hues,mark,track,spark,stepDots,chips,zigzag} from './watch-draw.js?v=watch1';

const holdFor=.42;
const good=(s,sound)=>{s.result='win';sound(760,.16);};
const bad=(s,sound)=>{s.result='lose';sound(255,.15);};
const tickHold=(s,dt)=>{if(s.held!==null)s.held+=dt;};
const meter=(c,s)=>{if(s.held!==null&&s.held>0)track(c,55,119,50,3,s.held/holdFor,coral);};
function selector({count,confirm,step,active=()=>true,...rule}){
  return {
    ...rule,
    down(s){if(active(s))s.held=0;},
    up(s,_key,sound){
      if(s.held===null||!active(s))return;
      const waited=s.held;s.held=null;
      if(waited>=holdFor)confirm(s,sound);
      else{s.choice=(s.choice+1)%count(s);sound(410+s.choice*32,.06);}
    },
    cancel(s){s.held=null;},
    runs:rule.runs??(s=>Boolean(step)||s.held!==null),
    step(s,dt,keys,sound){tickHold(s,dt);step?.(s,dt,keys,sound);},
    draw(c,s){rule.draw(c,s);meter(c,s);}
  };
}

const lock=selector({
  create(item){
    const rng=random(item.seed);
    return {code:Array.from({length:3},()=>1+pick(rng,6)),index:0,choice:0,held:null,clue:'从 1 到 6',attempts:0};
  },
  count:()=>6,
  confirm(s,sound){
    const guess=s.choice+1,answer=s.code[s.index];
    s.attempts++;
    if(guess===answer){
      s.index++;s.clue='咔哒，开了一环';sound(655,.09);s.choice=0;
      if(s.index===3)good(s,sound);
    }else{
      s.clue=guess<answer?'往大一点':'往小一点';sound(305,.075);
      if(s.attempts===12)bad(s,sound);
    }
  },
  draw(c,s){
    rect(c,44,47,72,66,white,14);
    arc(c,80,52,20,Math.PI,tau,'#5c87a6',6);
    dot(c,80,79,21,'#c2e4f6');text(c,String(s.choice+1),80,80,26,ink);
    stepDots(c,s.index,3,105);
  },
  hud:s=>s.clue+' · '+Math.min(s.index+1,3)+'/3'
});

const mazeMap=[
  '...#.',
  '.#...',
  '...#.',
  '#....',
  '.....'
];
const size=5,exit=4,signals=[10,18,24],deltas=[[0,-1],[1,0],[0,1],[-1,0]];
function adjacent(cell,direction){
  const [dx,dy]=deltas[direction],x=cell%size+dx,y=Math.floor(cell/size)+dy;
  return x>=0&&x<size&&y>=0&&y<size&&mazeMap[y][x]!=='#' ? y*size+x : null;
}
function routeChoices(cell){return deltas.flatMap((_,i)=>adjacent(cell,i)===null?[]:[i]);}
const gridX=i=>48+i%5*16,gridY=i=>50+Math.floor(i/5)*16;
const maze={
  create:()=>({position:0,visited:new Set(),turn:0,directions:routeChoices(0),steps:0,started:false,note:'按键启动箭头'}),
  down(s,_key,sound){
    if(!s.started){s.started=true;s.note='看准箭头再走';return;}
    const direction=s.directions[Math.floor(s.turn/.57)%s.directions.length];
    const next=adjacent(s.position,direction);
    if(next===null)return;
    s.position=next;s.directions=routeChoices(next);s.turn=0;s.steps++;s.note='步数 '+s.steps;
    if(signals.includes(next)&&!s.visited.has(next)){s.visited.add(next);sound(660,.1);}
    if(next===exit){if(s.visited.size===signals.length)good(s,sound);else s.note='先收齐信号';}
  },
  step(s,dt){s.turn+=dt;},
  draw(c,s){
    for(let i=0;i<25;i++){
      const x=gridX(i),y=gridY(i);
      rect(c,x-7,y-7,14,14,mazeMap[Math.floor(i/5)][i%5]==='#'?'#83a6bb':white,3);
      if(i===exit)spark(c,x,y,6,mint);
      if(signals.includes(i)&&!s.visited.has(i))spark(c,x,y,5,gold);
    }
    const x=gridX(s.position),y=gridY(s.position);
    dot(c,x,y,7,ink);
    text(c,['↑','→','↓','←'][s.directions[Math.floor(s.turn/.57)%s.directions.length]],x,y,10,white);
  },
  hud:s=>s.note+' · '+s.visited.size+'/3'
};

const blocks={
  create:()=>({heights:[0,0,0,0],slide:0,misses:0,rows:0,landing:null}),
  down(s,_key,sound){
    if(s.landing!==null)return;
    const col=Math.round(zigzag(s.slide,0,3,1.04));
    if(s.heights[col]===2){s.misses++;sound(320,.1);if(s.misses>=3)bad(s,sound);return;}
    s.landing={col,t:0};
  },
  step(s,dt,_keys,sound){
    if(!s.landing){s.slide+=dt;return;}
    s.landing.t+=dt;
    if(s.landing.t<.23)return;
    s.heights[s.landing.col]++;
    s.landing=null;sound(470,.07);
    if(s.heights.every(h=>h>0)){
      s.rows++;s.heights=s.heights.map(h=>h-1);sound(650,.1);
      if(s.rows===2)good(s,sound);
    }
  },
  draw(c,s){
    for(let col=0;col<4;col++){
      const x=43+col*19;
      for(let row=0;row<2;row++)rect(c,x,99-row*18,17,16,s.heights[col]>row?hues[col]:white,4);
    }
    const col=s.landing?.col??zigzag(s.slide,0,3,1.04);
    const y=s.landing?52+clamp(s.landing.t/.23,0,1)*(47-s.heights[col]*18):52;
    rect(c,43+col*19,y,17,16,violet,4);spark(c,110,49,7,gold);
  },
  hud:s=>'配齐 '+s.rows+'/2 · 失误 '+s.misses
};

const storySteps=[
  {title:'码头灯灭了',choices:['修灯','找信号'],notes:['你换好灯芯','你捡到无线电'],flags:[1,0]},
  {title:'海面升起雾',choices:['放响铃','沿岸走'],notes:['雾里传来回声','沙地有新脚印'],flags:[1,0]},
  {title:'有人发来信号',choices:['回应','继续听'],notes:['一艘小船亮灯','听见失踪的船队'],flags:[0,1]},
  {title:'潮水开始退去',choices:['开栈门','守灯塔'],notes:['小船安全靠岸','船员循灯归来'],flags:[0,1]}
];
const storyEnd=['平安返航','雾里的守望','岛上新同伴'];
const story=selector({
  create:()=>({index:0,choice:0,held:null,note:'短按切换 · 长按决定',flags:0}),
  count:()=>2,
  confirm(s,sound){
    const step=storySteps[s.index];
    s.note=step.notes[s.choice];s.flags+=step.flags[s.choice];s.index++;s.choice=0;
    if(s.index===storySteps.length)good(s,sound);else sound(570,.1);
  },
  draw(c,s){
    rect(c,23,37,114,75,white,12);
    text(c,storySteps[s.index]?.title??storyEnd[Math.min(2,Math.floor(s.flags/1.6))],80,52,13,ink);
    text(c,s.note,80,73,10,ink);
    if(s.index<storySteps.length)chips(c,storySteps[s.index].choices,s.choice,96);
    else mark(c,80,95,15,1);
  },
  hud:s=>s.result?storyEnd[Math.min(2,Math.floor(s.flags/1.6))]+' · '+s.note:'夜班 '+(s.index+1)+'/4'
});

const math=selector({
  create(item){
    const rng=random(item.seed);
    const questions=Array.from({length:5},(_,i)=>{
      const a=5+pick(rng,7),b=2+pick(rng,4),subtract=i%2===1;
      const answer=subtract?a-b:a+b;
      const options=shuffle([answer,answer+1,answer-1],rng);
      return {label:a+(subtract?' − ':' + ')+b,answer,options};
    });
    return {questions,index:0,choice:0,held:null,score:0,time:0,note:'短按换答案'};
  },
  count:()=>3,
  step(s,dt,_keys,sound){s.time+=dt;if(s.time>35)bad(s,sound);},
  confirm(s,sound){
    const q=s.questions[s.index],right=q.options[s.choice]===q.answer;
    s.score+=Number(right);s.index++;s.choice=0;s.note=right?'算对了':'答案是 '+q.answer;
    if(s.index===5){if(s.score>=4)good(s,sound);else bad(s,sound);}
    else sound(right?650:370,.1);
  },
  draw(c,s){
    const q=s.questions[Math.min(s.index,4)];
    text(c,q.label,80,60,24,ink);chips(c,q.options,s.choice,93);
    text(c,s.note,80,110,9,ink);
  },
  hud:s=>'答对 '+s.score+'/5 · 剩 '+Math.max(0,Math.ceil(35-s.time))+' 秒'
});

const objects=['风铃','蓝碗','毛毯','纸灯','花盆','石头'];
const visitors=[
  {name:'小云雀',clue:'听见清脆叮当声',target:0},
  {name:'小水獭',clue:'想找点水喝',target:1},
  {name:'小橘猫',clue:'找软乎乎的窝',target:2},
  {name:'萤火虫',clue:'循着一盏暖光',target:3},
  {name:'小粉蝶',clue:'想闻一闻花香',target:4},
  {name:'小蜥蜴',clue:'喜欢趴在暖石上',target:5}
];
const yard=selector({
  create(item){return {visitors:shuffle(visitors,random(item.seed)).slice(0,3),index:0,choice:0,held:null,tries:0,note:'短按挑选物件'};},
  count:()=>objects.length,
  confirm(s,sound){
    const visitor=s.visitors[s.index];
    if(s.choice===visitor.target){
      s.note=visitor.name+' 来了';s.index++;s.choice=0;sound(640,.12);
      if(s.index===3)good(s,sound);
    }else{
      s.tries++;s.note='换样物件';sound(330,.09);
      if(s.tries===5)bad(s,sound);
    }
  },
  draw(c,s){
    const visitor=s.visitors[Math.min(s.index,2)];
    rect(c,31,45,98,56,white,13);
    text(c,visitor.clue,80,59,11,ink);mark(c,58,81,12,1);
    rect(c,75,72,40,18,hues[s.choice%hues.length],5);text(c,objects[s.choice],95,81,11,ink);
    text(c,s.note,80,112,10,ink);
  },
  hud:s=>'来访 '+s.index+'/3 · 剩 '+(5-s.tries)+' 次试错'
});

function lamps(c,s,visible){
  for(const [i,name]of ['蓝','黄','绿','橙'].entries()){
    const x=52+(i%2)*56,y=62+Math.floor(i/2)*42;
    const focused=s.phase==='answer'&&i===s.choice;
    if(focused)dot(c,x,y,17,ink);
    dot(c,x,y,14,visible===i||focused?hues[i]:'#a5bfd3');
    if(visible===i)spark(c,x,y,7,white);
    else text(c,name,x,y,10,ink);
  }
}
const memory=selector({
  create(item){
    const rng=random(item.seed);
    return {sequences:[3,4,5].map(n=>Array.from({length:n},()=>pick(rng,4))),index:0,entered:0,choice:0,held:null,phase:'watch',t:0,misses:0};
  },
  active:s=>s.phase==='answer',
  runs:s=>s.phase==='watch'||s.held!==null,
  count:()=>4,
  confirm(s,sound){
    if(s.choice===s.sequences[s.index][s.entered]){
      s.entered++;sound(510+s.choice*45,.095);
      if(s.entered!==s.sequences[s.index].length)return;
      s.index++;s.entered=0;s.choice=0;
      if(s.index===3){good(s,sound);return;}
    }else{
      s.misses++;s.entered=0;s.choice=0;sound(300,.09);
      if(s.misses===3){bad(s,sound);return;}
    }
    s.phase='watch';s.t=0;
  },
  step(s,dt){
    if(s.phase!=='watch')return;
    s.t+=dt;
    if(s.t>.35+s.sequences[s.index].length*.62){s.phase='answer';s.t=0;}
  },
  draw(c,s){
    const phase=(s.t-.35)/.62,sequence=s.sequences[s.index];
    const lit=s.phase==='watch'&&phase>0&&mod(phase,1)<.66?sequence?.[Math.floor(phase)]:null;
    lamps(c,s,lit);
  },
  hud:s=>s.phase==='watch'?(s.t?'看灯序':'按键开始 · 看灯序'):'复现第 '+(s.entered+1)+' 盏 · '+(s.index+1)+'/3'
});
export const watchPuzzleRules={lock,maze,blocks,story,math,yard,memory};
