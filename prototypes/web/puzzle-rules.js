import {clamp,mod,random,pick,shuffle,colors,rect,dot,line,text,gem,cursor,gridPosition,moveCursor,board} from './draw.js';
const steps={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const green='#76efba';
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function neighbour(index,dx,dy,cols,rows){
  const x=index%cols+dx,y=Math.floor(index/cols)+dy;
  return x<0||x>=cols||y<0||y>=rows?-1:x+y*cols;
}
function win(s,sound){s.result='win';sound(820);}
function flower(c,x,y,a){for(let i=0;i<5;i++){const angle=i*Math.PI*.4;dot(c,x+Math.sin(angle)*4,y+Math.cos(angle)*4,3,a);}dot(c,x,y,2.1,'#fff4b9');}
const water={
  toggle(s,index){
    const branch=s.pipes[index] ? [[0,-1],[0,1]] : [[-1,0],[1,0]];
    for(const [dx,dy] of [[0,0],...branch]){
      const next=neighbour(index,dx,dy,s.cols,s.rows);
      if(next>=0)s.tiles[next]=!s.tiles[next];
    }
  },
  create(i){
    const cols=3+Math.floor(i.index/7),rng=random(i.seed);
    const s={...board(cols),tiles:Array(cols*cols).fill(true),turn:0,pipes:sequence(cols*cols,()=>pick(rng,2))};
    s.scramble=shuffle(sequence(s.tiles.length,n=>n),rng).slice(0,2+Math.floor(i.index*.53));
    s.scramble.forEach(n=>this.toggle(s,n));
    if(s.tiles.every(Boolean)){this.toggle(s,0);s.scramble.push(0);}
    return s;
  },
  down(s,id,sound){
    if(id!=='action'){moveCursor(s,id);return;}
    this.toggle(s,s.selected);s.turn++;sound(500+s.tiles.filter(Boolean).length*13);
    if(s.tiles.every(Boolean))win(s,sound);
  },
  touch(s,x,y){return selectCell(s,x,y);},
  draw(c,s,a){
    s.tiles.forEach((bloom,n)=>{
      const [x,y]=gridPosition(s,n),d=s.cell-3;
      rect(c,x-d/2,y-d/2,d,d,bloom?'#287665':'#121e38',4);
      if(bloom)flower(c,x,y,a);else dot(c,x,y,2.5,'#637384');
      const horizontal=!s.pipes[n];
      line(c,x-(horizontal?7:0),y+(horizontal?d/2-4:-5),x+(horizontal?7:0),y+(horizontal?d/2-4:5),'#f3ffdc',1);
    });cursor(c,...gridPosition(s,s.selected),s.cell-1);
  },hud:s=>'开花 '+s.tiles.filter(Boolean).length+' / '+s.tiles.length+'   ·   '+s.turn+' 步'
};
function selectCell(s,x,y){
  const col=Math.round((x-s.x)/s.cell),row=Math.round((y-s.y)/s.cell);
  if(col<0||col>=s.cols||row<0||row>=s.rows)return null;
  s.selected=col+row*s.cols;return 'action';
}

const fog={
  create(i){
    const cols=4+Math.floor(i.index/6),rng=random(i.seed),s={...board(cols),edges:sequence(cols*cols,()=>[]),found:0,seen:new Set([0])};
    const stack=[0],visited=new Set(stack);
    while(stack.length){
      const from=stack.at(-1);
      const choices=Object.values(steps).map(([dx,dy])=>neighbour(from,dx,dy,cols,cols)).filter(next=>next>=0&&!visited.has(next));
      if(!choices.length){stack.pop();continue;}
      const to=choices[pick(rng,choices.length)];s.edges[from].push(to);s.edges[to].push(from);visited.add(to);stack.push(to);
    }
    s.exit=cols*cols-1;s.mail=new Set(shuffle(sequence(s.exit-1,n=>n+1),rng).slice(0,3));s.range=i.index<7?3:i.index<14?2:1;
    return s;
  },
  down(s,id,sound){
    const [dx,dy]=steps[id],next=neighbour(s.selected,dx,dy,s.cols,s.rows);
    if(!s.edges[s.selected].includes(next)){sound(160);return;}
    s.selected=next;s.seen.add(next);
    if(s.mail.delete(next)){s.found++;sound(650);}
    if(next===s.exit&&s.found===3)win(s,sound);
  },
  draw(c,s,a){
    const [px,py]=gridPosition(s,s.selected);
    s.edges.forEach((links,n)=>{
      const [x,y]=gridPosition(s,n),near=Math.abs(px-x)+Math.abs(py-y)<=s.cell*s.range+.1;
      if(!s.seen.has(n)&&!near)return;
      links.forEach(next=>{const [tx,ty]=gridPosition(s,next);line(c,x,y,tx,ty,near?'#668398':'#ffffff45',4);});
      if(s.mail.has(n))gem(c,x,y,4,colors[1]);
      if(n===s.exit)rect(c,x-4,y-4,8,8,s.found===3?green:'#ff8a9a',1);
    });
    dot(c,px,py,5,a);dot(c,px,py,2,'#fff');
  },hud:s=>'信件 '+s.found+' / 3'
};

const weave={
  create(i){
    const rng=random(i.seed),count=5+Math.floor(i.index/4),tones=3+Number(i.index>=9);
    return {tones,pattern:sequence(count,()=>pick(rng,tones)),woven:[],thread:0,mistakes:0,goal:count,feedback:''};
  },
  down(s,id,sound){
    if(id==='alt'){s.thread=mod(s.thread+1,s.tones);sound(320+s.thread*110);return;}
    const hit=s.pattern[s.woven.length]===s.thread;
    if(hit){s.woven.push(s.thread);s.feedback='';sound(530+s.thread*110);}
    else{s.mistakes++;s.feedback='颜色不符';sound(190);}
    if(s.woven.length===s.goal)win(s,sound);
  },
  draw(c,s){
    const width=120/s.goal;
    s.pattern.forEach((hue,n)=>{
      const x=20+n*width;rect(c,x,58,width-3,13,colors[hue],2);
      rect(c,x,83,width-3,22,s.woven[n]===undefined?'#ffffff20':colors[s.woven[n]],2);
      if(n===s.woven.length)cursor(c,x+(width-3)/2,94,Math.min(20,width));
      for(let j=0;j<3;j++)line(c,x+1,87+j*5,x+width-4,87+j*5,'#15293a44');
    });
    for(let n=0;n<s.tones;n++){const x=80+(n-(s.tones-1)/2)*22;dot(c,x,124,6,colors[n]);if(n===s.thread)cursor(c,x,124,16);}
    if(s.feedback)text(c,s.feedback,80,38,9,colors[2]);
  },hud:s=>'织成 '+s.woven.length+' / '+s.goal+'   ·   误 '+s.mistakes
};

const sum={
  create(i){
    const rng=random(i.seed),length=5+Math.floor(i.index/4),values=sequence(length,()=>1+pick(rng,5+Math.floor(i.index/4)));
    const solution=sequence(length,()=>rng()<.56?1:-1);
    return {values,solution,target:values.reduce((acc,value,n)=>acc+value*solution[n],0),total:0,turn:0,signs:[]};
  },
  down(s,id,sound){
    const sign=id==='right'?1:-1;
    s.total+=s.values[s.turn]*sign;s.turn++;s.signs.push(sign);
    sound(sign>0?470:290);
    if(s.turn===s.values.length){if(s.total===s.target)win(s,sound);else{s.result='lose';sound(165);}}
  },
  draw(c,s,a){
    text(c,'目标 '+s.target,80,56,17,a);text(c,'当前 '+s.total,80,79,14);
    const width=120/s.values.length;
    s.values.forEach((v,n)=>{
      const x=20+n*width+width/2;
      rect(c,x-width*.42,101,width*.84,20,n===s.turn?a:'#ffffff31',3);
      text(c,(s.signs[n]===1?'+':s.signs[n]===-1?'−':'')+v,x,111,9,n===s.turn?'#102837':'#fff');
    });
  },hud:s=>'能量块 '+s.turn+' / '+s.values.length
};

const bits={up:1,right:2,down:4,left:8};
const directionBits=[1,2,4,8];
const rotate=mask=>((mask<<1)|(mask>>3))&15;
const circuit={
  create(i){
    const rng=random(i.seed),cols=3+Math.floor(i.index/7),s={...board(cols),turn:0};
    const track=Array(cols*cols).fill(0),plan=shuffle([...Array(cols-1).fill('right'),...Array(cols-1).fill('down')],rng);
    let cell=0;track[0]=8;
    for(const dir of plan){
      track[cell]|=bits[dir];const [dx,dy]=steps[dir];cell=neighbour(cell,dx,dy,cols,cols);
      track[cell]|=dir==='right'?8:1;
    }
    track[cell]|=2;
    s.track=track;
    s.tiles=track.map((mask,n)=>{
      const base=mask||[3,5,6,9,10,12][pick(rng,6)];
      if(n!==0&&rng()>(.62+i.index*.012))return base;
      const amount=1+pick(rng,3);let rotated=base;
      for(let turn=0;turn<amount;turn++)rotated=rotate(rotated);
      return rotated;
    });
    if(this.connected(s).win)s.tiles[0]=rotate(s.tiles[0]);
    return s;
  },
  connected(s){
    const connected=new Set(),stack=s.tiles[0]&8?[0]:[],directions=['up','right','down','left'];
    while(stack.length){
      const n=stack.pop();if(connected.has(n))continue;connected.add(n);
      for(let d=0;d<4;d++){
        const [dx,dy]=steps[directions[d]],next=neighbour(n,dx,dy,s.cols,s.rows);
        if(next>=0&&s.tiles[n]&directionBits[d]&&s.tiles[next]&directionBits[(d+2)%4])stack.push(next);
      }
    }
    const end=s.tiles.length-1;
    return {connected,win:connected.has(end)&&Boolean(s.tiles[end]&2)};
  },
  down(s,id,sound){
    if(id!=='action'){moveCursor(s,id);return;}
    s.tiles[s.selected]=rotate(s.tiles[s.selected]);s.turn++;sound(420);
    if(this.connected(s).win)win(s,sound);
  },
  touch(s,x,y){return selectCell(s,x,y);},
  draw(c,s,a){
    const {connected}=this.connected(s);
    for(let n=0;n<s.tiles.length;n++){
      const [x,y]=gridPosition(s,n),d=s.cell/2;
      rect(c,x-d+1,y-d+1,s.cell-2,s.cell-2,'#0d213a',3);
      const color=connected.has(n)?a:'#7289a7';
      const ports=[[x,y-d],[x+d,y],[x,y+d],[x-d,y]];
      ports.forEach(([tx,ty],p)=>{if(s.tiles[n]&directionBits[p])line(c,x,y,tx,ty,color,3.2);});
      dot(c,x,y,3.2,color);
      if(n===0)dot(c,x-d-4,y,3,green);
      if(n===s.tiles.length-1)dot(c,x+d+4,y,3,s.tiles[n]&2&&connected.has(n)?green:colors[1]);
    }
    cursor(c,...gridPosition(s,s.selected),s.cell-1);
  },hud:s=>'旋转 '+s.turn+' 次'
};

const cargo={
  create(i){
    const rng=random(i.seed),count=4+Math.floor(i.index/5),tiles=shuffle(sequence(count,n=>n+1),rng);
    if(tiles.every((v,n)=>v===n+1))[tiles[0],tiles[1]]=[tiles[1],tiles[0]];
    return {tiles,selected:0,swaps:0};
  },
  down(s,id,sound){
    if(id!=='action'){s.selected=clamp(s.selected+(id==='left'?-1:1),0,s.tiles.length-2);return;}
    const n=s.selected;[s.tiles[n],s.tiles[n+1]]=[s.tiles[n+1],s.tiles[n]];s.swaps++;sound(450);
    if(s.tiles.every((v,i)=>v===i+1))win(s,sound);
  },
  draw(c,s,a){
    const w=120/s.tiles.length;
    line(c,19,102,141,102,'#ffffff8a',2);
    s.tiles.forEach((n,i)=>{
      const x=20+i*w;
      rect(c,x+1,68,w-3,28,colors[(n-1)%colors.length],3);text(c,n,x+w/2,82,11,'#193346');
      dot(c,x+w/2,102,2,a);
    });
    const x=20+s.selected*w;line(c,x+2,113,x+2*w-3,113,'#fff',3);
    text(c,'把行李按 1 → '+s.tiles.length+' 排好',80,48,10);
  },hud:s=>'交换 '+s.swaps+' 次'
};
export const puzzleRules={water,fog,weave,sum,circuit,cargo};
