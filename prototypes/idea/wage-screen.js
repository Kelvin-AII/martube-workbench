import {drawMark,ensureMarkArt} from '../../materials/xiaomark.js?v=xiaomark1';
export {ensureMarkArt};

const ink='#244d64',sea='#4cb8d0',mint='#8dddc3',gold='#ffd17b';
const sky='#d8f4fc';
function round(c,x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function circle(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function line(c,x,y,toX,toY,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
  c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
}
function text(c,value,x,y,size,color=ink,max=224){
  c.textAlign='center';c.textBaseline='middle';
  c.font='700 '+size+'px system-ui,sans-serif';c.fillStyle=color;c.fillText(value,x,y,max);
}
function spark(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,reach=i%2?r*.27:r;
    c.lineTo(x+Math.cos(a)*reach,y+Math.sin(a)*reach);
  }
  c.closePath();c.fill();
}
function coin(c,x,y,r){
  circle(c,x,y+2,r,'#d49d53');circle(c,x,y,r,gold);circle(c,x,y,r*.72,'#ffeda8');
  text(c,'¥',x,y+.5,r*1.12,'#98602d',r*1.3);
}
function mascot(c,x,y,size,view){
  if(drawMark(c,x-size/2,y-size/2,size,size,view.phase==='after'?4:0))return;
  circle(c,x-size*.16,y,size*.17,sea);circle(c,x+size*.12,y,size*.2,sea);
  circle(c,x-size*.05,y,size*.04,ink);circle(c,x+size*.13,y,size*.04,ink);
}
function scenery(c,view,compact){
  const w=compact?256:448,h=compact?82:180;
  const a=compact?56:66,b=w-a,x=a+(b-a)*view.progress,y=h*(compact ? .69 : .68);
  const backdrop=c.createLinearGradient(0,0,0,h);
  backdrop.addColorStop(0,'#e6faff');backdrop.addColorStop(1,sky);
  c.fillStyle=backdrop;c.fillRect(0,0,w,h);
  circle(c,w*.79,h*.25,compact?13:26,'#fff1ba');
  for(const [rx,ry,r]of [[.13,.28,9],[.31,.23,6],[.57,.35,4],[.90,.36,5]]){
    spark(c,w*rx,h*ry,compact?r*.42:r,'#fffefa');
  }
  c.fillStyle='#ffffff96';c.beginPath();
  c.ellipse(w*.46,h*.81,w*.51,h*.32,0,0,Math.PI*2);c.fill();
  const trackY=y+(compact?7:15);
  line(c,a,trackY,b,trackY,'#badce8',compact?5:7);
  if(x>a)line(c,a,trackY,x,trackY,sea,compact?5:7);
  for(let i=0;i<=4;i++)circle(c,a+i*(b-a)/4,trackY,compact?2:3,x>=a+i*(b-a)/4?'#398aa3':'#91b9ca');
  line(c,b,trackY-2,b,trackY-(compact?20:40),'#6898a7',compact?1.5:3);
  coin(c,b,trackY-(compact?23:48),compact?8:18);
  const bounce=view.phase==='working'?view.elapsed%2*(compact?1.5:4):0;
  mascot(c,x,y-(compact?9:16)-bounce,compact?40:80,view);
  if(view.phase==='working'&&view.elapsed%4===0)spark(c,x-16,y-(compact?20:36),compact?4:9,gold);
}

export function drawWageScene(canvas,view){
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/448,0,0,canvas.height/180,0,0);
  scenery(c,view,false);
}

export function drawWageScreen(canvas,view,detail=false,paused=false){
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/256,0,0,canvas.height/256,0,0);
  c.fillStyle=sky;c.fillRect(0,0,256,256);
  round(c,22,26,212,204,41,'#eefbff');
  text(c,paused?'已暂停':view.label,128,51,15,view.phase==='after'?'#367560':ink);
  text(c,detail?'每小时进账':'今日进账',128,80,12,'#426c81');
  text(c,detail?view.hourlyText:view.earnedText,128,106,29,ink,174);
  text(c,detail?view.clock:view.rateText+' / 秒',128,132,12,'#38748c',154);
  c.save();c.beginPath();c.roundRect(49,142,158,62,15);c.clip();c.translate(49,142);c.scale(158/256,62/82);
  scenery(c,view,true);c.restore();
  text(c,(view.progress*100).toFixed(1)+'% · '+(detail?'按键看总额':'按键看时薪'),128,213,11,ink,148);
}
