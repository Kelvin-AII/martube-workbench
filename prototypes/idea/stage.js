import {drawMark,ensureMarkArt} from '../../materials/xiaomark.js?v=xiaomark1';
import {rect,dot,arc,line,text,clamp} from '../web/draw.js';
export {ensureMarkArt};
const blue='#153f65',gold='#ffe17c',pink='#ff99af';
const palettes={
  idle:['#c3f0fc','#f5fbff'],palm:['#8edaf4','#f8fbff'],fist:['#b6cbf9','#eff6ff'],
  victory:['#708be8','#d7d4fb'],thumb:['#f8bccf','#fff0e9'],point:['#9adcee','#e9f9fc']
};
function star(c,x,y,r,color,turn=0){
  c.beginPath();
  for(let n=0;n<10;n++){
    const a=n*Math.PI/5+turn-Math.PI/2,rad=n%2?r*.38:r;
    const px=x+rad*Math.cos(a),py=y+rad*Math.sin(a);
    if(n===0)c.moveTo(px,py);else c.lineTo(px,py);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function heart(c,x,y,size,color){
  c.save();c.translate(x,y);c.scale(size,size);c.beginPath();
  c.moveTo(0,.9);c.bezierCurveTo(-.28,.65,-1,.16,-1,-.28);
  c.bezierCurveTo(-1,-.89,-.24,-1.,0,-.42);
  c.bezierCurveTo(.24,-1.,1,-.89,1,-.28);c.bezierCurveTo(1,.16,.28,.65,0,.9);
  c.fillStyle=color;c.fill();c.restore();
}
function cloud(c,x,y,scale,color){
  c.save();c.translate(x,y);c.scale(scale,scale);
  rect(c,-37,-2,74,21,color,10);dot(c,-16,-3,15,color);dot(c,3,-11,20,color);dot(c,22,-3,15,color);c.restore();
}
function fallbackMark(c,x,y,size){
  c.save();c.translate(x+size/2,y+size/2);c.scale(size/155,size/155);
  cloud(c,0,7,1.8,'#183d63');cloud(c,0,5,1.72,'#67c9e8');
  dot(c,-11,4,3,'#143958');dot(c,10,2,3,'#143958');
  arc(c,-1,8,6,.15,Math.PI-.15,'#143958',2);c.restore();
}
function skyline(c,palette,t){
  const gradient=c.createLinearGradient(0,0,75,320);
  gradient.addColorStop(0,palette[0]);gradient.addColorStop(1,palette[1]);
  c.fillStyle=gradient;c.fillRect(0,0,320,320);
  dot(c,237,86,42,'#fffffd4d');
  dot(c,237,86,31,'#fffef86d');
  c.beginPath();c.ellipse(160,331,202,82,0,0,Math.PI*2);c.fillStyle='#ffffff56';c.fill();
  c.beginPath();c.ellipse(160,347,190,87,0,0,Math.PI*2);c.fillStyle='#eefbff';c.fill();
  cloud(c,10+Math.sin(t*.7)*4,226,1.1,'#ffffffab');
  cloud(c,304+Math.sin(t*.75)*4,206,1.02,'#ffffffb0');
  cloud(c,253,289,1.3,'#ffffffac');
  cloud(c,55,293,1.34,'#ffffffb0');
}
const ease=t=>1-(1-clamp(t,0,1))**3;
export function drawStage(c,{gesture=null,elapsed=0,tip=null,selection='',cameraText='',pause=false,reduced=false}={}){
  const id=gesture?.id||'idle',t=reduced ? .85 : elapsed;
  c.save();
  c.setTransform(c.canvas.width/320,0,0,c.canvas.height/320,0,0);
  skyline(c,palettes[id],t);
  const orbit=t*1.6;
  if(id==='palm'){
    const span=ease(t/1.15);
    ['#fa93a9','#ffd078','#fff3aa','#98e4b7','#80cbf9','#b3a6ea'].forEach((color,i)=>
      arc(c,160,207,93-i*9,Math.PI,Math.PI+span*Math.PI,color,9));
    cloud(c,74,209,1.05,'#f8feff');cloud(c,251,209,.99,'#fff');
    for(let i=0;i<7;i++){
      const angle=i*.58+orbit*.35;
      star(c,160+Math.cos(angle)*116,161+Math.sin(angle)*95,4+i%3,'#fffdf0',angle);
    }
  }
  if(id==='victory'){
    for(const [n,x,y,color] of [[0,94,126,gold],[1,225,106,'#f9c6fc'],[2,170,67,'#fcf8c5']]){
      const progress=reduced ? .6 : clamp((t-n*.21)/1.3,0,1),radius=11+progress*78;
      if(progress<=0)continue;
      c.globalAlpha=1-progress*.75;
      for(let i=0;i<9;i++){
        const angle=i*Math.PI*2/9+n*.37;
        const px=x+Math.cos(angle)*radius,py=y+Math.sin(angle)*radius+progress*8;
        line(c,x+Math.cos(angle)*radius*.8,y+Math.sin(angle)*radius*.8,px,py,color,2.4);
        star(c,px,py,4+(i%3)*2,color,angle);
      }
      c.globalAlpha=1;
    }
  }
  if(id==='thumb'){
    for(let i=0;i<12;i++){
      const drift=reduced?(i*.084)%1:(t*.39+i*.086)%1;
      const x=49+(i*67)%225+Math.sin(drift*6+i)*10;
      c.globalAlpha=Math.sin(drift*Math.PI)*.87;
      heart(c,x,252-drift*211,7+i%4*2,i%3===0?'#ea79a1':'#fda7b7');
    }
    c.globalAlpha=1;
  }
  if(id==='fist'){
    const radius=65-ease(t/.8)*26;
    dot(c,160,163,radius+15,'#e6eeff9c');dot(c,160,163,radius,'#92b5ed95');
    for(let i=0;i<9;i++){
      const a=orbit+i*Math.PI*2/9;
      star(c,160+radius*1.2*Math.cos(a),163+radius*.9*Math.sin(a),i%3?4:7,i%2?'#effaff':gold,a);
    }
  }
  if(id==='point'){
    const [x,y]=tip||[160+Math.sin(orbit)*73,106+Math.cos(orbit)*24];
    for(let i=0;i<8;i++){
      c.globalAlpha=(1-i/8)*.52;
      dot(c,x-(i+1)*5,y+(i+1)*4,(9-i)*.72,'#fff6bc');
    }
    c.globalAlpha=1;
    dot(c,x,y,26,'#fff7be77');star(c,x,y,22,blue,orbit*.22);
    star(c,x,y,19,gold,orbit*.22);
  }
  const size=id==='fist'?125-ease(t/.85)*66:id==='point'?126:144;
  const centerY=id==='fist'?163:186+(reduced?0:Math.sin(t*4)*3);
  const markY=centerY-size/2;
  c.beginPath();c.ellipse(160,236,size*.36,7,0,0,Math.PI*2);c.fillStyle='#427ba32d';c.fill();
  if(!drawMark(c,160-size/2,markY,size,size,id==='fist'?1:id==='victory'?2:0))fallbackMark(c,160-size/2,markY,size);
  if(id==='idle'){
    star(c,79,116,9,'#fffaf0',.21);star(c,232,132,8,'#fffdf7',.4);
    star(c,224,165,4,'#fff6cb',.2);
  }
  if(selection){
    rect(c,49,266,222,31,'#ffffffd9',15);
    text(c,selection,160,281,15,blue);
  }
  if(cameraText&&!pause){
    rect(c,29,18,225,28,'#ffffffea',13);
    text(c,cameraText,141,32,13,blue);
  }
  if(pause){
    rect(c,75,130,170,55,'#183b5bea',15);
    text(c,'预览暂停',160,157,19,'#f6fbff');
  }
  c.restore();
}
