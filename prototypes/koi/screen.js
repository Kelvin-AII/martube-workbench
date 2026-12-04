import {drawMark,ensureMarkArt} from '../../materials/xiaomark.js?v=xiaomark1';
export {ensureMarkArt};

const ink='#24445c',paper='#fffdf4',gold='#ffcf75',coral='#ff9e83',blue='#81d6ee',mint='#8bdcc3';
const palettes=[
  ['#edfbff','#b9e8f4','#5bbada'],
  ['#e9f4ff','#bfcdf7','#8b9dde'],
  ['#fbf9e5','#ffe5ba','#ecb773'],
  ['#effcf2','#ccefdc','#7bcbb0']
];
const badgeColors=[coral,'#c9c4f3',blue,'#e5b8ff',gold,mint,'#ffbdaf','#d5eefb'];
const font='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
function rect(c,x,y,w,h,r,fill,stroke){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function ellipse(c,x,y,rx,ry,fill,stroke){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function line(c,points,color){
  c.beginPath();c.moveTo(...points[0]);
  for(const point of points.slice(1))c.lineTo(...point);
  c.strokeStyle=color;c.stroke();
}
function star(c,x,y,r,fill=gold){
  c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4-Math.PI/2,rad=i%2?r*.36:r;
    c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);
  }
  c.closePath();c.fillStyle=fill;c.fill();
}
function label(c,text,x,y,size=13,{color=ink,weight=700,max=220}={}){
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;
  c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,max);
}
function lines(c,text,maxWidth){
  c.font='600 12px '+font;
  const rows=[''];
  for(const char of text){
    const i=rows.length-1;
    if(rows[i]&&c.measureText(rows[i]+char).width>maxWidth)rows.push(char);
    else rows[i]+=char;
  }
  return rows;
}
function koi(c,x,y,color,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.beginPath();c.moveTo(-15,0);c.quadraticCurveTo(-37,-23,-35,-6);c.lineTo(-30,0);c.lineTo(-35,7);c.quadraticCurveTo(-37,22,-15,0);
  c.fillStyle=color;c.fill();c.strokeStyle=ink;c.stroke();
  ellipse(c,0,0,24,13,paper,ink);
  ellipse(c,0,-5,10,7,color);
  ellipse(c,17,-2,2,2,ink);
  ellipse(c,9,10,4,3,color);
  c.restore();
}
function mark(c,x,y,size,pose=0){
  if(!drawMark(c,x-size/2,y-size/2,size,size,pose)){
    ellipse(c,x,y+2,size*.29,size*.22,blue,ink);
    ellipse(c,x-4,y,1.5,2,ink);ellipse(c,x+4,y,1.5,2,ink);
  }
}
function shell(c,x,y,open){
  if(open){ellipse(c,x,y-10,7,7,paper,ink);}
  c.beginPath();c.moveTo(x-15,y+7);c.bezierCurveTo(x-28,y-19,x+28,y-19,x+15,y+7);
  c.quadraticCurveTo(x,y+13,x-15,y+7);c.fillStyle=open?coral:'#ffe3ba';c.fill();c.strokeStyle=ink;c.stroke();
  line(c,[[x-4,y+5],[x-7,y-6]],'#b57876');
  line(c,[[x+4,y+5],[x+7,y-6]],'#b57876');
}
const scenes={
  color(c,v){
    for(let i=2;i>=0;i--){
      c.save();c.rotate((i-1)*.24);
      rect(c,-24+i*11,-30+i*3,42,57,8,[v.color||blue,mint,coral][i],ink);
      ellipse(c,-3+i*11,15+i*3,3,3,paper);
      c.restore();
    }
    mark(c,-40,9,60,0);star(c,40,-24,8);
  },
  weather(c,v){
    const mood=v.mark??0;
    if(mood===1||mood===2){
      ellipse(c,15,-12,26,26,mood===1?gold:coral);
      if(mood===2)line(c,[[-53,9],[53,9]],'#f1ad7b');
    }
    mark(c,-3,0,84,mood===3?2:0);
    if(mood===3){for(let i=0;i<4;i++)line(c,[[i*15-20,21],[i*15-24,29]],'#508dd6');}
    else if(mood===0){for(let i=0;i<3;i++)rect(c,3-i*10,12+i*8,43,3,2,'#9cd3e3');}
    else star(c,47,-18,7);
  },
  quest(c,v){
    rect(c,-25,-29,50,58,8,paper,ink);rect(c,-12,-34,24,12,4,blue,ink);
    for(let i=0;i<3;i++){
      rect(c,-17,-12+i*13,7,7,2,v.mark===2?mint:'#deecf0',ink);
      line(c,[[-5,-8+i*13],[13,-8+i*13]],'#a1bdcc');
    }
    mark(c,36,10,56,0);if(v.result)star(c,-35,-18,10,coral);
  },
  capsule(c,v){
    rect(c,-31,-34,63,68,15,'#ffc18d',ink);rect(c,-23,-29,47,39,12,'#dcf6fc',ink);
    if(v.result)koi(c,3,-9,badgeColors[v.mark],.55);
    else{ellipse(c,-9,-12,11,11,blue,ink);ellipse(c,8,-6,11,11,mint,ink);ellipse(c,9,-17,8,8,gold,ink);}
    ellipse(c,0,21,8,8,paper,ink);
    c.save();c.rotate((v.mark||0)*.08);
    line(c,[[-3,22],[4,20]],ink);c.restore();
    mark(c,38,15,50,0);star(c,-43,-24,9);
    if(v.archive)for(let i=0;i<badgeColors.length;i++)ellipse(c,-35+i*10,46,3.6,3.6,v.archive.includes(i)?badgeColors[i]:'#c9dfec');
  },
  cards(c,v){
    for(let i=0;i<3;i++){
      const face=v.faces?.[i];
      c.save();c.translate((i-1)*34,0);c.rotate((i-1)*.12);
      rect(c,-17,-27,34,54,7,face===undefined?[blue,'#afc5f8',mint][i]:paper,ink);
      if(face===undefined)star(c,0,0,10,paper);
      else label(c,['星','浪','叶','月','花','风'][face],0,0,17);
      c.restore();
    }
  },
  shells(c,v){
    ellipse(c,0,15,62,16,'#c9e0f8');
    for(let i=0;i<3;i++)shell(c,(i-1)*39,5,v.reveal===i);
    if(v.reveal!==undefined)star(c,(v.reveal-1)*39,-22,7);
  },
  pearls(c,v){
    ellipse(c,0,25,60,7,'#cadcf8');
    const r=18+(v.number||4)*1.25;
    ellipse(c,-11,0,r,r,'#e0e5ff',ink);
    ellipse(c,-18,-9,6,5,'#fff');
    shell(c,29,14,false);star(c,38,-15,10);
  },
  flash(c,v){
    ellipse(c,0,0,43,36,v.lit?'#f5e0a7':'#cad7f9');
    star(c,0,0,v.lit?37:19,v.lit?gold:'#95a4e2');
    star(c,-39,13,7,paper);star(c,37,-15,9,paper);
  },
  comet(c,v){
    line(c,[[-60,3],[60,3]],'#a0aede');
    ellipse(c,0,3,13,13,'#e5f3ff','#6282c4');
    ellipse(c,0,3,5,5,'#abbbea');
    const x=-58+116*(v.comet??.12);
    line(c,[[x-15,3],[x-6,3]],'#f4ad79');
    star(c,x,3,11);star(c,34,-20,8,paper);
  },
  warmer(c,v){
    for(let i=0;i<9;i++){
      const x=(i%3-1)*25-10,y=(Math.floor(i/3)-1)*18;
      rect(c,x-10,y-8,21,16,4,v.dug?.includes(i)?'#cbb79c':'#ffe0a6',v.pick===i?ink:null);
      if(i===v.target)star(c,x,y,8,coral);
      else ellipse(c,x,y,2,2,'#ba9779');
    }
    mark(c,43,18,43,0);
  },
  lunch(c,v){
    ellipse(c,-19,5,37,24,paper,ink);
    ellipse(c,-19,4,27,17,'#ffe9bd','#e7b166');
    for(let i=0;i<4;i++)rect(c,-38+i*9,-4+i%2*7,11,6,3,[gold,coral,mint,blue][(i+(v.mark||0))%4]);
    mark(c,35,8,62,0);star(c,38,-24,8);
  },
  path(c,v){
    line(c,[[0,31],[0,10],[-39,-21]],'#8fbda8');
    line(c,[[0,10],[0,-28]],'#8fbda8');
    line(c,[[0,10],[39,-21]],'#8fbda8');
    for(let i=0;i<3;i++)ellipse(c,(i-1)*38,i===1?-28:-21,10,10,[coral,gold,blue][i],ink);
    mark(c,0,16,50,0);
  },
  quiz(c,v){
    for(let i=0;i<3;i++)ellipse(c,-36+i*36,0,17,23,['#ffedb9','#bee9e4','#f9d5d3'][i]);
    if(v.result)koi(c,5,0,badgeColors[v.mark],1.25);
    else{koi(c,-23,2,coral,.76);koi(c,29,-7,blue,.60);}
    star(c,37,-18,7);
  },
  match(c,v){
    mark(c,-31,0,60,0);mark(c,31,0,60,1);
    star(c,0,-8,11,coral);star(c,0,13,6,gold);
  },
  pond(c,v){
    ellipse(c,0,6,65,26,'#b2edf2','#7ebacc');
    ellipse(c,0,6,51,18,'#97dae9');
    if(v.fish){koi(c,-14,8,coral,.9);koi(c,28,0,gold,.6);}
    else{
      mark(c,29,0,52,0);
      const tokens=Array.isArray(v.target)?v.target:[0,1,2];
      tokens.forEach((n,i)=>star(c,-39+i*15,12-i*7,7,[coral,blue,mint][n]));
    }
  },
  lantern(c,v){
    const y=v.flight?-22:0;
    ellipse(c,0,y,27+(v.light||0)*15,27+(v.light||0)*12,'#ffefa6');
    rect(c,-15,y-21,30,40,12,coral,ink);
    rect(c,-9,y-24,18,5,2,ink);rect(c,-9,y+17,18,5,2,ink);
    line(c,[[0,y-15],[0,y+13]],'#ffe9ad');
    mark(c,36,14,51,0);star(c,-36,y-12,8);
  },
  seal(c,v){
    rect(c,-39,-23,78,46,7,paper,ink);
    const shown=v.seals?.length?v.seals:[0,1,2];
    shown.forEach((n,i)=>{
      ellipse(c,-22+i*22,0,8,8,badgeColors[n],ink);
      star(c,-22+i*22,0,5,paper);
    });
    mark(c,43,15,47,0);
  },
  bottle(c,v){
    c.save();c.rotate(-.16);
    rect(c,-10,-30,20,15,5,'#b2e0e7',ink);
    if(!v.open)rect(c,-9,-34,18,8,3,'#daaf80',ink);
    rect(c,-21,-19,42,47,12,'#c3edf0',ink);
    rect(c,-13,-7,26,19,4,paper);
    line(c,[[-7,-1],[7,-1]],'#9db9bc');line(c,[[-7,4],[4,4]],'#9db9bc');
    c.restore();
    if(v.open)star(c,29,-22,10);
    mark(c,-37,13,56,0);
  }
};

export function drawKoi(c,item,view,{paused=false,cover=false,effect=1}={}){
  const {width:w,height:h}=c.canvas,[light,dark,accent]=palettes[item.category];
  c.setTransform(w/256,0,0,h/256,0,0);
  const gradient=c.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,light);gradient.addColorStop(1,dark);
  c.fillStyle=gradient;c.fillRect(0,0,256,256);
  c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round';
  const offset=item.typeId.length%7;
  for(let i=0;i<12;i++){
    const x=((i*37+offset*5)%233)+10,y=((i*43+11)%223)+15;
    ellipse(c,x,y,i%3===0?3:1.5,i%3===0?3:1.5,i%2?'#ffffffb9':accent);
  }
  const centerY=cover?133:(view.options?105:119);
  ellipse(c,128,centerY+7,cover?88:65,cover?74:43,'#ffffff44');
  c.save();
  c.translate(128,centerY);
  if(cover)c.scale(1.44,1.68);
  if(item.scene!=='warmer'||cover||!view.options)scenes[item.scene](c,view);
  c.restore();
  if(cover)return [];
  if(effect<1){
    c.save();c.globalAlpha=1-effect;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      star(c,128+Math.cos(angle)*(45+30*effect),centerY+Math.sin(angle)*(23+21*effect),4+i%3,i%2?gold:accent);
    }
    c.restore();
  }
  label(c,view.title,128,46,view.title.length>10?16:19,{max:178});
  const hits=[];
  if(view.options){
    for(let i=0;i<view.options.length;){
      const count=view.options.length===9?3:Math.min(3,view.options.length-i);
      const grid=view.options.length===9;
      const spacing=grid?38:55,ry=grid?34:24;
      const row=Math.floor(i/3);
      for(let j=0;j<count;j++,i++){
        const width=spacing-4,x=128+(j-(count-1)/2)*spacing-width/2,y=(grid?77:148)+row*ry;
        const active=i===view.pick;
        const fill=view.reveal===i?gold:active?'#347499':view.dug?.includes(i)?'#d0c2b2':grid?'#ffe6b7':paper;
        rect(c,x,y,width,ry-3,7,fill,active?ink:null);
        label(c,view.dug?.includes(i)?'×':view.options[i],x+width/2,y+(ry-3)/2,grid?14:11,{color:active&&view.reveal!==i?'#fff':ink,max:width-4});
        hits.push({x,y,w:width,h:ry-3,index:i});
      }
    }
  }
  if(view.meter!==undefined){
    rect(c,80,172,96,6,3,'#fff9');
    if(view.meter>0)rect(c,80,172,96*view.meter,6,3,'#398baa');
  }
  const noteY=(view.options?.length>3&&view.options?.length!==9)?207:197;
  lines(c,view.note,view.result?166:155).forEach((row,i)=>label(c,row,128,noteY+i*15,12,{color:'#32576d',weight:600,max:160}));
  if(paused){
    c.fillStyle='#23446045';c.fillRect(0,0,256,256);
    rect(c,83,108,90,40,15,paper,ink);label(c,'已暂停',128,128,17);
  }
  return hits;
}
