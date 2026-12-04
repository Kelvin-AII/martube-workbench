import {drawMark} from '../../materials/xiaomark.js?v=xiaomark1';
import {rect,dot,line,text,clamp,random,mod} from './draw.js';

export const ink='#22465e',white='#fffdf3',aqua='#74cee9',coral='#f5987c',gold='#ffc869',mint='#79d5ae',violet='#b2a5ea';
export const hues=[aqua,gold,mint,coral,violet];
export function ground(c,item){
  const schemes=[['#edfaff','#a6dbed'],['#e8f3ff','#bdcbed'],['#f6fbef','#bfebd9'],['#fff6e1','#f2d5ab']];
  const [top,bottom]=schemes[item.index%schemes.length],fill=c.createLinearGradient(0,0,0,160);
  fill.addColorStop(0,top);fill.addColorStop(1,bottom);
  c.fillStyle=fill;c.fillRect(0,0,160,160);
  const rng=random(item.seed);
  for(let i=0;i<17;i++)dot(c,12+rng()*136,20+rng()*118,i%4===0?1.3:.7,i%2?'#ffffffcb':'#7395bd52');
  return ink;
}
export function mark(c,x,y,r=13,pose=0){
  if(drawMark(c,x-r*1.3,y-r*1.3,r*2.6,r*2.6,pose))return;
  c.save();c.translate(x,y);c.scale(r/11,r/11);
  c.beginPath();c.moveTo(-15,2);c.bezierCurveTo(-18,-8,-6,-11,-2,-5);c.bezierCurveTo(3,-13,16,-10,16,0);
  c.bezierCurveTo(19,9,4,12,-1,7);c.bezierCurveTo(-7,10,-15,9,-15,2);c.closePath();
  c.fillStyle=aqua;c.fill();c.strokeStyle=ink;c.lineWidth=1.35;c.stroke();
  dot(c,-4,0,1,ink);dot(c,5,-1,1,ink);line(c,0,4,4,4,ink,1.3);c.restore();
}
export function track(c,x,y,w,h,value,color=aqua){
  rect(c,x,y,w,h,'#ffffffb8',h/2);
  if(value>0)rect(c,x,y,w*clamp(value,0,1),h,color,h/2);
}
export function dialPoint(angle,r=38,cx=80,cy=82){
  return [cx+Math.cos(angle)*r,cy+Math.sin(angle)*r];
}
export function bubble(c,x,y,r,color=white){
  dot(c,x,y,r+1,ink);dot(c,x,y,r,color);dot(c,x-r*.25,y-r*.32,Math.max(1,r*.22),white);
}
export function spark(c,x,y,r,color=gold){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,radius=i%2?r*.29:r;
    c.lineTo(x+Math.cos(a)*radius,y+Math.sin(a)*radius);
  }
  c.closePath();c.fill();
}
export function stepDots(c,current,total,y=122){
  for(let i=0;i<total;i++)dot(c,80+(i-(total-1)/2)*10,y,i===current?3:2.2,i<=current?ink:'#a9c4d4');
}
export function chips(c,options,selected,y=102){
  const width=Math.min(53,Math.floor(118/options.length));
  for(const [i,option]of options.entries()){
    const x=80+(i-(options.length-1)/2)*(width+4);
    rect(c,x-width/2,y-10,width,20,i===selected?ink:white,6);
    text(c,option,x,y,10,i===selected?white:ink);
  }
}
export const zigzag=(time,min,max,speed)=>min+(max-min)*(1-Math.abs(mod(time*speed,2)-1));
