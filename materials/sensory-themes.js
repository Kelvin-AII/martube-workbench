// Shared art direction for library covers, live toys and device previews.
export const sensoryThemes=[
 {id:'bakery',name:'奶油面包房',tile:0,accent:'#e8ad86',light:'#fff3e8'},
 {id:'ocean',name:'泡泡海洋',tile:1,accent:'#69cce8',light:'#e5f8ff'},
 {id:'garden',name:'月光花园',tile:2,accent:'#a9c6b5',light:'#edf7f0'},
 {id:'candy',name:'糖果工坊',tile:3,accent:'#e6a4c1',light:'#fff0f6'},
 {id:'cosmic',name:'星屑实验室',tile:4,accent:'#b6a1e5',light:'#f1edff'},
 {id:'forest',name:'森林小屋',tile:5,accent:'#a4c5c2',light:'#edf6f5'}
];
const themeMap={sponge:'bakery',bubble:'ocean',clean:'garden',peel:'candy',magnet:'cosmic',snow:'forest',touch:'bakery',cut:'candy',tidy:'cosmic',water:'ocean',sand:'candy',desk:'forest',art:'cosmic',make:'bakery'};
export const sensoryTheme=item=>sensoryThemes.find(t=>t.id===themeMap[item.familyKey||item.mechanism])||sensoryThemes[0];
let atlas,backdrops,pending;
export function loadSensoryArt(){
 if(pending)return pending;
 const load=(image,path)=>new Promise(resolve=>{image.onload=()=>resolve(true);image.onerror=()=>resolve(false);image.src=new URL(path,import.meta.url).href});
 atlas=new Image();backdrops=new Image();pending=Promise.all([load(atlas,'../assets/sensory/world-atlas.jpg'),load(backdrops,'../assets/sensory/world-backdrops.jpg')]).then(values=>values[0]);return pending;
}
function source(theme,image=atlas){return {x:theme.tile%3*image.naturalWidth/3,y:Math.floor(theme.tile/3)*image.naturalHeight/2,w:image.naturalWidth/3,h:image.naturalHeight/2}}
export function themeArtReady(){return !!atlas?.complete&&atlas.naturalWidth>0}
export function drawThemeArt(c,item,x=0,y=0,w=320,h=320){loadSensoryArt();const t=sensoryTheme(item),image=item.market?backdrops:atlas;if(!image?.complete||!image.naturalWidth){c.fillStyle=t.light;c.fillRect(x,y,w,h);return false}const s=source(t,image);c.drawImage(image,s.x,s.y,s.w,s.h,x,y,w,h);return true}
const fogLayers=new WeakMap();
const disk=(c,x,y,r,fill)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,Math.PI*2);c.fillStyle=fill;c.fill()};
const rr=(c,x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()};
function pearl(c,x,y,r,color){const g=c.createRadialGradient(x-r*.35,y-r*.4,1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.35,color);g.addColorStop(.8,color);g.addColorStop(1,'#3c557d');disk(c,x,y,r,g);disk(c,x-r*.28,y-r*.32,r*.18,'#ffffffc0')}
export function drawThemedCore(c,item,s,o){
 if(!themeArtReady()){loadSensoryArt();return false}
 const k=item.mechanism;
 if(item.market)return false;
 if(k==='sponge'){
  const src=source(sensoryThemes[0]),pressure=s.progress;
  const warp=y=>y+pressure*18*Math.sin(y/320*Math.PI)*Math.exp(-(((y-(s.y||160))/95)**2));
  for(let y=0;y<320;y+=8){const a=warp(y),b=warp(y+8);c.drawImage(atlas,src.x,src.y+y/320*src.h,src.w,src.h*8/320,0,a,320,b-a+.5)}
  if(s.down&&!s.isThumbnail){c.strokeStyle='#fff7e9a0';c.lineWidth=1.5;c.beginPath();c.arc(s.x,s.y,17,0,Math.PI*2);c.stroke()}return true;
 }
 drawThemeArt(c,item);
 if(k==='bubble'){
  rr(c,31,28,258,258,24,'#c8f0ff20');c.strokeStyle='#d1f6ff90';c.lineWidth=1.3;c.stroke();
  for(let i=0;i<16;i++){const b=s.bubbles[i],x=70+i%4*60,y=67+Math.floor(i/4)*60;
   if(b.popped){disk(c,x,y+2,23,'#084d7380');c.strokeStyle='#b6f4ff70';c.lineWidth=1;c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.stroke()}
   else{c.save();c.translate(x,y);c.scale(1,1-b.pressure*.3);const g=c.createRadialGradient(-8,-10,1,0,0,24);g.addColorStop(0,'#f1ffffd0');g.addColorStop(.25,'#b8f6ff75');g.addColorStop(.65,'#71cfe93d');g.addColorStop(.9,'#7cdef487');g.addColorStop(1,'#c2f4ffc0');disk(c,0,0,24,g);c.strokeStyle='#d5fbffb0';c.lineWidth=1.1;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();c.beginPath();c.ellipse(-7,-10,8,3,-.5,0,Math.PI*2);c.fillStyle='#ffffffa0';c.fill();c.strokeStyle='#ffffff70';c.beginPath();c.arc(1,1,18,.3,1.2);c.stroke();c.restore()}
  }
 }else if(k==='clean'){
  let layer=fogLayers.get(s);if(!layer){const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const context=canvas.getContext('2d');layer={canvas,context,data:context.createImageData(64,64)};fogLayers.set(s,layer)}
  const data=layer.data.data;for(let i=0;i<4096;i++){data[i*4]=203;data[i*4+1]=224;data[i*4+2]=233;data[i*4+3]=s.fog[i]*240}layer.context.putImageData(layer.data,0,0);c.save();c.imageSmoothingEnabled=true;c.drawImage(layer.canvas,0,0,320,320);c.restore();
  c.strokeStyle='#e7f4f080';c.lineWidth=9;c.strokeRect(4,4,312,312);
 }else if(k==='peel'){
  const cut=270-s.peel*220;c.save();c.beginPath();c.rect(47,44,Math.max(0,cut-47),224);c.clip();rr(c,47,44,226,224,14,'#efb8cf');
  for(let i=0;i<7;i++){const x=64+i%3*77,y=76+Math.floor(i/3)*77;for(let j=0;j<5;j++){const a=j*Math.PI*2/5;disk(c,x+Math.cos(a)*9,y+Math.sin(a)*9,6,'#fff1e5a0')}disk(c,x,y,4,'#f8dcac')}
  c.restore();if(s.peel>.005&&s.peel<1){const w=16+o.curl*26,g=c.createLinearGradient(cut-w,0,cut+w,0);g.addColorStop(0,'#d8b1be');g.addColorStop(.5,'#fff6e7');g.addColorStop(1,'#e3c3c5');c.fillStyle=g;c.beginPath();c.moveTo(cut,44);c.quadraticCurveTo(cut-w*1.5,155,cut,268);c.lineTo(cut+w*.55,268);c.quadraticCurveTo(cut-w*.4,155,cut+w*.55,44);c.closePath();c.fill()}
 }else if(k==='magnet'){
  for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2,x=160+Math.cos(a)*91,y=157+Math.sin(a)*91;disk(c,x,y,15,'#181b4c80');c.strokeStyle='#ceb6ff60';c.lineWidth=1;c.beginPath();c.arc(x,y,15,0,Math.PI*2);c.stroke()}
  s.beads.forEach((b,i)=>{disk(c,b.x,b.y+3,14,'#0d133f40');pearl(c,b.x,b.y,13,['#c4a9f4','#a9d5ff','#ffe1a2'][i%3])});
 }else if(k==='snow'){
  c.save();c.beginPath();c.arc(160,147,112,0,Math.PI*2);c.clip();for(let i=0;i<Math.round(o.density);i++){const p=s.snow[i];disk(c,p.x,p.y,p.r,'#ffffffdf')}c.restore();
 }else return false;
 return true;
}
