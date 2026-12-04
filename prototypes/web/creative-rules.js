import {mod,clamp,random,pick,colors,rect,dot,text,line,cursor,gridPosition,moveCursor,board} from './draw.js';
const mint='#77efbe';
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function win(s,sound){s.result='win';sound(840);}

const rhythm={
  create(i){
    const rng=random(i.seed),length=5+Math.floor(i.index/6);
    const pattern=sequence(length,()=>pick(rng,4));pattern[0]=1+(i.index%3);
    return {pattern,notes:Array(length).fill(0),selected:0,beat:0,time:0,interval:.61-i.index*.015};
  },
  step(s,dt,keys,sound){
    s.time+=dt;if(s.time<s.interval)return;
    s.time-=s.interval;s.beat=mod(s.beat+1,s.pattern.length);
    if(s.notes[s.beat])sound(280+s.notes[s.beat]*130,.12);
  },
  down(s,id,sound){
    if(id!=='action'){s.selected=mod(s.selected+(id==='left'?-1:1),s.notes.length);return;}
    s.notes[s.selected]=mod(s.notes[s.selected]+1,4);
    if(s.notes[s.selected])sound(280+s.notes[s.selected]*130,.14);
    if(s.notes.every((note,i)=>note===s.pattern[i]))win(s,sound);
  },
  draw(c,s,a){
    const w=120/s.pattern.length;
    s.pattern.forEach((note,i)=>{
      const x=20+i*w,y=75;
      rect(c,x+1,51,w-3,12,note?colors[note-1]:'#7791a250',2);
      rect(c,x+1,y,w-3,39,'#10203c',3);
      for(let n=1;n<=3;n++){
        const color=s.notes[i]===n?colors[n-1]:'#354960',ty=104-(n-1)*10;
        line(c,x+4,ty,x+w-6,ty,color,4);
      }
      if(i===s.selected)line(c,x+3,119,x+w-6,119,'#fff',2);
      if(i===s.beat)dot(c,x+w/2,131,3,a);
    });
  },hud:s=>'匹配 '+s.notes.filter((note,n)=>note===s.pattern[n]).length+' / '+s.pattern.length
};

const paint={
  create(i){
    const cols=3+Number(i.index>=10),rows=3+Math.floor(i.index/7),rng=random(i.seed),s={...board(cols,rows),turn:0};
    s.cell=Math.min(17,100/rows);s.x=85+s.cell/2;s.y=80-(rows-1)*s.cell/2;
    s.pattern=sequence(cols*rows,()=>rng()<(.32+i.index*.013));s.pattern[0]=true;s.tiles=Array(cols*rows).fill(false);
    return s;
  },
  down(s,id,sound){
    if(id!=='action'){moveCursor(s,id);return;}
    s.tiles[s.selected]=!s.tiles[s.selected];s.turn++;sound(s.tiles[s.selected]?540:350);
    if(s.tiles.every((tile,i)=>tile===s.pattern[i]))win(s,sound);
  },
  touch(s,x,y){
    const row=Math.round((y-s.y)/s.cell),col=Math.round((x-s.x)/s.cell);
    if(row<0||row>=s.rows||col<0||col>=s.cols)return null;
    s.selected=row*s.cols+col;return 'action';
  },
  draw(c,s,a){
    line(c,80,s.y-10,80,s.y+(s.rows-1)*s.cell+10,'#ffffff70',1);
    s.pattern.forEach((pattern,i)=>{
      const [x,y]=gridPosition(s,i),d=s.cell-2;
      rect(c,160-x-d/2,y-d/2,d,d,pattern?a:'#10263e',3);
      rect(c,x-d/2,y-d/2,d,d,s.tiles[i]?colors[1]:'#10263e',3);
      if(pattern)dot(c,160-x,y,2,'#eff9ff');
      if(s.tiles[i])dot(c,x,y,2,'#eff9ff');
    });
    cursor(c,...gridPosition(s,s.selected),s.cell);
  },hud:s=>'盖章 '+s.turn+' 次'
};

const changes={left:[2,-1,0],action:[0,2,-1],right:[-1,0,2]};
const adjust=(values,id)=>values.map((v,n)=>clamp(v+changes[id][n],0,8));
const pet={
  create(i){
    const rng=random(i.seed),values=sequence(3,()=>2+pick(rng,4));
    const solution=sequence(3+Math.floor(i.index/4),()=>['left','action','right'][pick(rng,3)]);
    let target=solution.reduce(adjust,values);
    if(target.every((v,n)=>v===values[n])){solution.push('left');target=adjust(target,'left');}
    return {values,target,solution,turn:0,max:solution.length+3,react:0,selected:-1};
  },
  step(s,dt){s.react=Math.max(0,s.react-dt);},
  down(s,id,sound){
    s.values=adjust(s.values,id);s.turn++;s.selected=['left','action','right'].indexOf(id);
    s.react=.32;sound(345+s.selected*135);
    if(s.values.every((v,n)=>v===s.target[n]))win(s,sound);
    else if(s.turn>=s.max){s.result='lose';sound(175);}
  },
  draw(c,s,a){
    c.save();c.translate(80,62);c.scale(1+s.react*.2,1-s.react*.25);
    dot(c,-15,0,12,'#74c99c');dot(c,15,0,12,'#74c99c');rect(c,-24,-12,48,27,mint,12);
    dot(c,-7,-1,2.2,'#1e505b');dot(c,7,-1,2.2,'#1e505b');line(c,-3,7,3,7,'#1e505b',1.5);c.restore();
    ['水','光','土'].forEach((label,n)=>{
      const x=43+n*37;
      text(c,label,x,92,10);
      rect(c,x-14,102,28,17,s.selected===n&&s.react?a:'#1c3950',3);
      text(c,s.values[n]+' / '+s.target[n],x,110,9,s.selected===n&&s.react?'#173d42':s.values[n]===s.target[n]?mint:'#fff');
      for(let v=0;v<8;v++)dot(c,x+(v-3.5)*3.2,125,1.15,v<s.values[n]?colors[n]:'#ffffff22');
    });
  },hud:s=>'剩余 '+(s.max-s.turn)+' 步'
};

function rgb(levels){return 'rgb('+levels.map(v=>30+v*73).join(',')+')';}
const mix={
  create(i){
    const code=mod(17+i.index*13,63)+1;
    return {target:[code%4,Math.floor(code/4)%4,Math.floor(code/16)],levels:[0,0,0],turn:0};
  },
  down(s,id,sound){
    const channel=['left','action','right'].indexOf(id);
    s.levels[channel]=mod(s.levels[channel]+1,4);s.turn++;sound(250+70*channel+s.levels[channel]*85);
    if(s.levels.every((v,n)=>v===s.target[n]))win(s,sound);
  },
  draw(c,s){
    for(const [x,value,label] of [[53,s.target,'样本'],[107,s.levels,'你的灯']]){
      text(c,label,x,47,9);dot(c,x,78,23,'#eaf9ff');dot(c,x,78,20,rgb(value));
      value.forEach((v,n)=>{
        text(c,['R','G','B'][n],x-17,108+n*9,7);
        for(let d=0;d<3;d++)rect(c,x-8+d*8,105+n*9,6,5,d<v?['#ff8999','#8bf8b4','#87bfff'][n]:'#fff3',1);
      });
    }
  },hud:s=>'已调 '+s.turn+' 档'
};
export const creativeRules={rhythm,paint,pet,mix};
