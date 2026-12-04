import {drawMark,drawMarkStage,arcadeStage} from '../materials/xiaomark.js?v=xiaomark1';
export const W=640,H=440;
export const P={bg:'#eaf7ff',paper:'#fffdf5',ink:'#243746',forest:'#315f81',sage:'#78c9e4',light:'#ccebf7',peach:'#f8dfca',coral:'#eda78d',gold:'#e9bd54',red:'#d77d70',blue:'#7ba6b7',purple:'#b3a0ca',lilac:'#c7b5e6',muted:'#788573',line:'#b5ddeb',white:'#fffdf8'};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const rand=(a=0,b=1)=>a+Math.random()*(b-a);
export const irand=(a,b)=>Math.floor(rand(a,b+1));
export const choice=a=>a[Math.floor(Math.random()*a.length)];
export const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=irand(0,i);[b[i],b[j]]=[b[j],b[i]];}return b;};
export const dist=(x1,y1,x2,y2)=>Math.hypot(x1-x2,y1-y2);
export const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function roundRect(ctx,x,y,w,h,r=10,fill=P.light,stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke||w>9&&h>9){ctx.strokeStyle=stroke||'#31546a';ctx.lineWidth=1.6;ctx.stroke();}}
export function rect(ctx,x,y,w,h,color=P.sage,r=0){if(r)return roundRect(ctx,x,y,w,h,r,color);ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
export function circle(ctx,x,y,r,fill=P.sage,stroke=null){ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
export function line(ctx,x1,y1,x2,y2,color=P.ink,width=2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
export function text(ctx,str,x,y,size=18,color=P.ink,align='left',weight=600){ctx.font=`${weight} ${size}px ui-rounded, 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(String(str),x,y);}
export function background(ctx,color=P.bg){ctx.clearRect(0,0,W,H);drawMarkStage(ctx,arcadeStage(color),W,H);}
export function grid(ctx,cols,rows,x,y,cw,ch=cw,color=P.line){for(let i=0;i<=cols;i++)line(ctx,x+i*cw,y,x+i*cw,y+rows*ch,color,1);for(let i=0;i<=rows;i++)line(ctx,x,y+i*ch,x+cols*cw,y+i*ch,color,1);}
export function cursor(ctx,x,y,w,h){ctx.save();ctx.lineWidth=3;roundRect(ctx,x-3,y-3,w+6,h+6,7,null,P.ink);ctx.restore();}
export function badge(ctx,label,x,y,color=P.sage){roundRect(ctx,x,y,Math.max(50,label.length*14+24),28,14,color);text(ctx,label,x+12,y+14,13,P.white);}
export const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export const ARROWS=[{id:'up',label:'向上',key:'ArrowUp'},{id:'down',label:'向下',key:'ArrowDown'},{id:'left',label:'向左',key:'ArrowLeft'},{id:'right',label:'向右',key:'ArrowRight'}];
export const ACTION={id:'action',label:'确认',key:'Space',repeat:false};
