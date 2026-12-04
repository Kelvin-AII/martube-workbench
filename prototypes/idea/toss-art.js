const tau=Math.PI*2;
const bright='#edfaff',navy='#234155',mint='#59e2da',apricot='#ffb282';
const pairColors=[mint,apricot];
const flats={flat:'#e2a366',round:'#ec9558',rim:'#8e492c'};
const aurora=['#172b39','#183b4a'];
const ear={shell:'#eaf3f7',stem:'#edf3f6',port:'#314752',vent:'#6a8592'};
const familyFont='system-ui, sans-serif';
const pixels=color=>[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16));

function meshFace(points,material){
  const [a,b,c]=points;
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const n=Math.hypot(...normal)||1;
  return {points,normal:normal.map(x=>x/n),material};
}

function cupMesh(mirror){
  const faces=[],flat=[],round=[],rows=24,columns=8;
  for(let i=0;i<=rows;i++){
    const angle=Math.PI*i/rows,y=-Math.cos(angle),breadth=Math.sin(angle);
    const low=[],high=[];
    for(let j=0;j<=columns;j++){
      const u=j/columns,x=(.17+.80*u)*breadth-.56;
      low.push([mirror*x,y,-.10]);
      high.push([mirror*x,y,-.05+.39*breadth*Math.sin(Math.PI*u)]);
    }
    flat.push(low);round.push(high);
  }
  function add(points,material,reverse=false){
    faces.push(meshFace(reverse!==(mirror<0)?[...points].reverse():points,pixels(material)));
  }
  for(let i=0;i<rows;i++){
    for(let j=0;j<columns;j++){
      add([round[i][j],round[i][j+1],round[i+1][j+1],round[i+1][j]],flats.round);
      // Alternate close shades across the flat face to suggest fine wood grain.
      const color=j%3===0?'#dfa16e':j%3===1?flats.flat:'#db9c61';
      add([flat[i][j],flat[i+1][j],flat[i+1][j+1],flat[i][j+1]],color);
    }
    add([flat[i][0],round[i][0],round[i+1][0],flat[i+1][0]],flats.rim);
    add([flat[i+1][columns],round[i+1][columns],round[i][columns],flat[i][columns]],'#ac663c');
  }
  return faces;
}

function ellipsoid(center,size,material,latitudes=8,longitudes=14){
  const faces=[],grid=[];
  for(let i=0;i<=latitudes;i++){
    const pitch=Math.PI*i/latitudes,row=[];
    for(let j=0;j<=longitudes;j++){
      const yaw=tau*j/longitudes;
      row.push([center[0]+size[0]*Math.sin(pitch)*Math.cos(yaw),center[1]-size[1]*Math.cos(pitch),
        center[2]+size[2]*Math.sin(pitch)*Math.sin(yaw)]);
    }
    grid.push(row);
  }
  const color=pixels(material);
  for(let i=0;i<latitudes;i++)for(let j=0;j<longitudes;j++){
    const quad=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
    const points=i===0?[quad[0],quad[2],quad[3]]:i===latitudes-1?[quad[0],quad[1],quad[2]]:quad;
    faces.push(meshFace(points.reverse(),color));
  }
  return faces;
}
const cups=[cupMesh(1),cupMesh(-1)];
const ears=[-1,1].map(side=>[
  ...ellipsoid([side*.08,.26,.03],[.145,.54,.135],ear.stem),
  ...ellipsoid([0,-.33,0],[.39,.325,.265],ear.shell,10,18),
  ...ellipsoid([side*.17,-.38,-.208],[.145,.107,.059],ear.port,6,12),
  ...ellipsoid([side*.08,.72,.032],[.113,.047,.11],ear.vent,5,10)
]);

function rotate([x,y,z],rotation){
  const {ct,st,cy,sy}=rotation,xr=x*ct+z*st,zr=z*ct-x*st;
  return [xr*cy-y*sy,xr*sy+y*cy,zr];
}

function drawMesh(c,mesh,x,y,size,pose){
  const rotation={ct:Math.cos(pose.roll),st:Math.sin(pose.roll),cy:Math.cos(pose.yaw),sy:Math.sin(pose.yaw)};
  const view=[];
  let bottom=-Infinity;
  for(const face of mesh){
    const [nx,ny,nz]=rotate(face.normal,rotation);
    if(nz*.90+ny*.40<=0)continue;
    const points=face.points.map(point=>rotate(point,rotation)).map(([px,py,pz])=>[px*size,(py*.90-pz*.42)*size,py*.42+pz*.90]);
    for(const point of points)bottom=Math.max(bottom,point[1]);
    const depth=points.reduce((sum,point)=>sum+point[2],0)/points.length;
    const shade=.72+.28*Math.max(0,-nx*.35-ny*.44+nz*.81);
    const color='rgb('+face.material.map(v=>Math.round(v*shade)).join(',')+')';
    view.push({points,depth,color});
  }
  view.sort((a,b)=>a.depth-b.depth);
  c.save();c.translate(x,y-bottom);
  c.lineWidth=.75;c.lineJoin='round';
  for(const face of view){
    c.beginPath();
    face.points.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));
    c.closePath();c.fillStyle=face.color;c.fill();
    c.strokeStyle=face.color;c.stroke();
  }
  c.restore();
}
function roundRect(c,x,y,w,h,r,fill,stroke){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}
}
function ellipse(c,x,y,rx,ry,color,stroke){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
  if(color){c.fillStyle=color;c.fill();}
  if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}
}
function line(c,x,y,toX,toY,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
}
function text(c,value,x,y,size,color=navy,{align='center',weight=650}={}){
  c.font=weight+' '+size+'px '+familyFont;
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y);
}
function glow(c,x,y,r,inner){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,inner);g.addColorStop(1,inner.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

function grid(c,w,h){
  const horizon=h*.42,base=h*.88;
  for(let i=-6;i<=6;i++)line(c,w*.5+i*w*.047,horizon,w*.5+i*w*.12,base,'#90cbd027');
  for(let i=0;i<7;i++){
    const y=horizon+(base-horizon)*(i/6)**1.7;
    line(c,w*.08,y,w*.92,y,'#90cbd027');
  }
}
function objects(c,view,w,h,{device,short}){
  const floorY=h*(short ? .74 : .76),size=Math.min(w*(device ? .123 : .161),h*(short ? .24 : .207)),rise=h*.29;
  const floorSpan=w*.59;
  for(const [i,pose]of view.poses.entries()){
    const color=pairColors[i],x=w/2+pose.x*floorSpan,y=floorY+pose.y*h*.21;
    if(device)glow(c,x,y-6,size*.87,i===0?'#49e8e92a':'#ffad6841');
    const shadow=1+pose.height*.15;
    ellipse(c,x,y,size*.64*shadow,size*.14*shadow,device?'#07131ca9':'#387c8a25');
    if(pose.impact>0){
      c.save();c.globalAlpha=pose.impact*.72;ellipse(c,x,y,size*(1.22-pose.impact*.53),size*.23,null,color);c.restore();
    }
    if(pose.height>.07)line(c,x,y,x,y-pose.height*rise,'#a2f1ec65',1);
    drawMesh(c,(device?cups:ears)[i],x,y-pose.height*rise,size,pose);
  }
}
function reading(c,outcome,w,h){
  const x=w*.065,y=h*.068,width=w*.87,padding=w*.027;
  const titleSize=16,bodySize=Math.max(16,Math.min(19,w*.042)),lineHeight=bodySize*1.35;
  const body=[];
  let row='';
  c.font='500 '+bodySize+'px '+familyFont;
  for(const character of outcome.interpretation){
    if(row&&c.measureText(row+character).width>width-padding*2){body.push(row);row='';}
    row+=character;
  }
  if(row)body.push(row);
  const top=y+padding+titleSize+7;
  roundRect(c,x,y,width,top-y+body.length*lineHeight+padding*.75,12,'#122e3d','#416e7a');
  text(c,'掷杯解读',x+padding,y+padding+titleSize/2,titleSize,mint,{align:'left'});
  body.forEach((line,i)=>text(c,line,x+padding,top+(i+.5)*lineHeight,bodySize,bright,{align:'left',weight:500}));
}
function screen(c,view,w,h,{mini=false,short=false}={}){
  const gradient=c.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,aurora[0]);gradient.addColorStop(1,aurora[1]);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  glow(c,w*.65,h*.51,w*.35,'#2b696f47');
  grid(c,w,h);
  if(mini)text(c,'赛博圣杯',w*.5,h*.18,w*.075,bright);
  else if(!view.outcome){
    text(c,'设备屏幕',w*.072,h*.095,Math.max(12,w*.029),bright,{align:'left'});
    ellipse(c,w*.918,h*.095,3,3,mint);
  }
  objects(c,view,w,h,{device:true,short});
  if(mini){
    text(c,view.outcome?.label||(view.phase==='tossing'?'同步翻转中':'按键掷杯'),w*.5,h*.87,w*.055,bright);
    if(view.outcome){
      text(c,view.outcome.meaning,w*.5,h*.31,w*.066,'#acdbe2');
      text(c,view.outcome.description,w*.5,h*.935,w*.040,'#acdbe2');
    }
  }else{
    channels(c,w,h,true,view);
    if(view.outcome)reading(c,view.outcome,w,h);
  }
}
function channels(c,w,h,digital,view){
  for(const [i,name]of (digital?['左杯','右杯']:['左耳','右耳']).entries()){
    const color=pairColors[i],x=w*(i===0 ? .29 : .71),y=h*.90,size=Math.min(15,Math.max(11,w*.042));
    const state=digital&&view.faces.length?(view.faces[i]==='flat'?'平面':'凸面'):'';
    const label=state?name+' · '+state:name;
    c.font='650 '+size+'px '+familyFont;
    ellipse(c,x-c.measureText(label).width/2-4,y,3,3,color);
    text(c,label,x+5,y,size,digital?'#ceeff3':'#355c70');
  }
}
function hardware(c,view,w,h){
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#f3fdff');g.addColorStop(1,'#b8dfed');
  roundRect(c,0,0,w,h,24,g,'#add2df');
  c.save();c.beginPath();c.roundRect(0,0,w,h,24);c.clip();
  glow(c,w*.61,h*.33,w*.53,'#ffffffd5');
  const plinth=c.createLinearGradient(0,h*.60,0,h*.86);
  plinth.addColorStop(0,'#e9f9ff');plinth.addColorStop(1,'#b4d6e5');
  ellipse(c,w*.5,h*.73,w*.43,h*.119,'#a7cbd9');
  ellipse(c,w*.5,h*.70,w*.43,h*.119,plinth,'#9bc4d5');
  text(c,'模拟耳机',w*.09,h*.095,Math.max(12,w*.047),navy,{align:'left'});
  objects(c,view,w,h,{device:false,short:h<w*.70});
  channels(c,w,h,false,view);
  c.restore();
}
function frame(c,view,x,y,w,h,radius){
  roundRect(c,x,y+5,w,h,radius,'#24445536');
  roundRect(c,x,y,w,h,radius,'#6b838d','#b9d1dc');
  roundRect(c,x+3,y+3,w-6,h-6,radius-3,'#0f1d27','#344e60');
  const rim=Math.max(8,w*.025);
  c.save();c.translate(x+rim,y+rim);c.beginPath();c.roundRect(0,0,w-rim*2,h-rim*2,radius-8);c.clip();
  screen(c,view,w-rim*2,h-rim*2);
  c.restore();
}

export function drawToss(canvas,view,{device=false,cover=false}={}){
  const c=canvas.getContext('2d',{alpha:false});
  const compact=!device&&!cover&&canvas.width/canvas.height<1.25;
  const w=device?360:cover?650:compact?480:1050,h=device?360:cover?420:compact?566:470;
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  if(device||cover){screen(c,view,w,h,{mini:device,short:cover});return;}
  c.fillStyle='#d9eff6';c.fillRect(0,0,w,h);
  if(compact){
    c.save();c.translate(12,12);hardware(c,view,w-24,221);c.restore();
    frame(c,view,12,245,w-24,306,25);
  }else{
    c.save();c.translate(15,16);hardware(c,view,365,435);c.restore();
    frame(c,view,393,16,641,435,26);
  }
}
