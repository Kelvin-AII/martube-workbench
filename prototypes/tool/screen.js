import {drawMark,ensureMarkArt} from '../../materials/xiaomark.js?v=xiaomark1';
import {rect,dot,arc} from '../web/draw.js';

export {ensureMarkArt};
const ink='#183c55',muted='#466b81',lineColor='#bedeea';
const palettes=[
  ['#bdebf9','#eaf8ff','#43b5de','#caeffb'],
  ['#c9f2e1','#edf9f4','#46bda9','#d8f3e9'],
  ['#ffe6bb','#fff7e7','#e5a640','#f9ebca'],
  ['#e0d9fa','#f4efff','#9988df','#eae4fa']
];
function label(c,value,x,y,{size=20,color=ink,weight=650,align='center',max=232,mono=false}={}){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  c.font=weight+' '+size+'px '+(mono?'ui-monospace, monospace':'system-ui, sans-serif');
  c.fillText(String(value),x,y,max);
}
function header(c,item,accent){
  const width=Math.min(199,70+item.name.length*18);
  rect(c,18,17,width,34,'#ffffffc9',17);
  dot(c,35,34,5,accent);
  label(c,item.name,49,35,{align:'left',size:17,max:180});
}
function button(c,hit,text,accent,active=false){
  const {x,y,w,h}=hit;
  rect(c,x,y,w,h,active?accent:'#ffffffdc',9);
  label(c,text,x+w/2,y+h/2,{size:text.length>6?12:14,max:w-6});
}
export function drawTool(c,item,view,{poster=false,editing=null,paused=false,externalControls=false}={}){
  const [sky,paper,accent,tint]=palettes[item.category],hits=[];
  const hit=(x,y,w,h,action)=>{const target={x,y,w,h,action};hits.push(target);return target;};
  c.save();
  c.setTransform(c.canvas.width/256,0,0,c.canvas.height/256,0,0);
  const wash=c.createLinearGradient(0,0,256,256);wash.addColorStop(0,sky);wash.addColorStop(1,paper);
  c.fillStyle=wash;c.fillRect(0,0,256,256);
  dot(c,238,49,66,'#ffffff40');dot(c,15,211,41,'#ffffff42');
  header(c,item,accent);
  drawMark(c,192,13,48,41,item.category===1?1:0);

  if(view.lamp&&!editing&&!paused){
    c.fillStyle=view.lamp;c.fillRect(0,0,256,256);
    rect(c,67,206,122,30,'#152d4f',15);
    label(c,'点按关灯',128,221,{color:'white',size:15});
    hit(0,0,256,256,'action');
    c.restore();return hits;
  }

  if(editing){
    rect(c,17,66,222,111,'#ffffffed',21);
    label(c,editing.label,128,91,{size:16,color:muted});
    label(c,editing.value,128,131,{size:38,mono:true});
    if(editing.count>1)label(c,(editing.index+1)+' / '+editing.count,128,159,{size:13,color:muted});
  }else if(view.grid){
    rect(c,16,58,224,52,'#ffffffec',14);
    if(view.note)label(c,view.note,222,69,{align:'right',size:10,color:muted,max:204});
    label(c,view.value,222,view.note?90:83,{align:'right',size:24,mono:true,max:204});
    view.grid.keys.forEach((key,index)=>{
      const x=17+index%4*57,y=118+Math.floor(index/4)*25;
      button(c,hit(x,y,52,23,index),key,accent,index===view.grid.index);
    });
  }else if(view.calendar){
    const data=view.calendar;
    rect(c,14,61,228,151,'#ffffffec',18);
    label(c,data.label,128,77,{size:16});
    const labels=['一','二','三','四','五','六','日'];
    labels.forEach((day,n)=>label(c,day,35+n*31,98,{size:12,color:muted}));
    for(let day=1;day<=data.length;day++){
      const index=data.start+day-1,x=35+(index%7)*31,y=113+Math.floor(index/7)*16;
      if(day===data.today)dot(c,x,y,8,accent);
      label(c,day,x,y,{size:12});
    }
  }else if(view.list){
    rect(c,16,62,224,142,'#ffffffec',18);
    label(c,view.list.title,32,79,{align:'left',size:16});
    view.list.rows.forEach((row,index)=>{
      const y=96+index*20;
      hit(24,y,208,20,index);
      if(index===view.list.index)rect(c,24,y,208,19,tint,5);
      rect(c,32,y+3,13,13,row.checked?accent:'#e2eff5',4);
      if(row.checked)label(c,'✓',38,y+9,{size:12});
      label(c,row.label,52,y+9,{align:'left',size:14,color:row.checked?muted:ink});
    });
  }else{
    const isBreath=view.breath!==undefined;
    const height=view.fields?91:108;
    rect(c,16,66,224,height,'#ffffffed',20);
    if(view.swatch)dot(c,195,98,21,view.swatch);
    if(isBreath){
      dot(c,128,118,27+view.breath*19,tint);
      arc(c,128,118,22+view.breath*19,-Math.PI/2,-Math.PI/2+Math.PI*2*view.breath,accent,4);
    }
    const valueY=view.swatch?113:isBreath?117:108;
    const valueSize=view.fields?29:isBreath?22:String(view.value).length>11?27:39;
    label(c,view.value,view.swatch?100:128,valueY,{size:valueSize,max:view.swatch?147:200,mono:/^[A-Z0-9.#:+× −/]+$/i.test(view.value)});
    label(c,view.note||'',128,145,{size:15,color:muted,max:206});
    if(view.progress!==undefined){
      rect(c,40,158,176,6,'#e0eef6',3);
      const width=Math.max(0,Math.min(1,view.progress))*176;
      if(width)rect(c,40,158,width,6,accent,3);
    }
    if(view.fields){
      const w=218/view.fields.length;
      view.fields.forEach((row,i)=>{
        const x=19+i*w;
        hit(x,166,w-4,39,'field:'+i);
        rect(c,x,166,w-4,39,i===view.index?accent:'#ffffffad',8);
        label(c,row.label,x+(w-4)/2,177,{size:11,color:muted,max:w-7});
        label(c,row.value,x+(w-4)/2,192,{size:14,max:w-7});
      });
    }
    if(view.marks){
      const step=Math.min(25,181/view.marks.length);
      view.marks.forEach((checked,i)=>{
        const x=128+(i-(view.marks.length-1)/2)*step;
        dot(c,x,191,7,checked||i===view.index?accent:'#ffffff');
        if(i===view.index)arc(c,x,191,10,0,Math.PI*2,ink,1.5);
      });
    }
  }
  if(!poster&&!view.grid&&(!externalControls||editing)){
    const options=editing?['left','action','right','alt']:item.controls.map(control=>control.id);
    const width=Math.min(94,218/options.length);
    options.forEach((id,index)=>{
      const x=(256-width*options.length)/2+index*width;
      const name=editing?({left:'－',action:'下一项',right:'＋',alt:'完成'})[id]:item.controls.find(control=>control.id===id).label;
      button(c,hit(x+2,216,width-4,27,id),name,tint,false);
    });
  }
  if(paused){
    rect(c,44,96,168,60,'#193b55e8',15);
    label(c,'预览暂停',128,126,{color:'#fff',size:24});
  }
  c.restore();return hits;
}
