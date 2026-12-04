export const size=160;
export const tau=Math.PI*2;
export const mod=(value,range)=>((value%range)+range)%range;
export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
export const pick=(rng,count)=>Math.floor(rng()*count);
export const shuffle=(values,rng)=>{
  const result=[...values];
  for(let i=result.length-1;i>0;i--){const j=pick(rng,i+1);[result[i],result[j]]=[result[j],result[i]];}
  return result;
};
export const colors=['#5ee3e5','#ffd46a','#ff859d','#b2a5ff'];
const themes=[
  ['#142944','#24456d','#7de4ef'],['#19254b','#423769','#cabaff'],['#123c43','#225a5b','#91efbb'],
  ['#2c244b','#564477','#e1b5ff'],['#24334e','#4f4064','#ffca83'],['#124454','#216e72','#9eeed6']
];
export function rect(c,x,y,w,h,color,r=3){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,Math.min(w/2,h/2,r));c.fill();
}
export function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
export function line(c,x,y,toX,toY,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
}
export function arc(c,x,y,r,a,b,color,width=3){
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
export function text(c,value,x,y,font=11,color='#f4fbff',align='center'){
  c.fillStyle=color;c.font='600 '+font+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y,142);
}
export function gem(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.fill();
}
export function bar(c,x,y,w,h,val,color){
  rect(c,x,y,w,h,'#ffffff25');if(val>0)rect(c,x,y,Math.min(val,1)*w,h,color);
}
export function background(c,item){
  const familyIndex=['beacon','charge','dial','orbit','balance','catch','water','fog','weave','sum','circuit','cargo','rhythm','paint','pet','mix'].indexOf(item.family);
  const [a,b,accent]=themes[mod(familyIndex+Math.floor(item.index/3),themes.length)];
  const gradient=c.createLinearGradient(0,0,145,155);gradient.addColorStop(0,a);gradient.addColorStop(1,b);
  c.fillStyle=gradient;c.fillRect(0,0,size,size);
  const rng=random(item.seed);
  for(let i=0;i<21;i++)dot(c,13+rng()*134,17+rng()*127,i%4===0?1.15:.55,'#ffffff25');
  return accent;
}
export function cursor(c,x,y,d=21){
  c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.roundRect(x-d/2,y-d/2,d,d,4);c.stroke();
}
export function gridPosition(state,index,columns=state.cols){
  return [state.x+(index%columns)*state.cell,state.y+Math.floor(index/columns)*state.cell];
}
export function moveCursor(state,id){
  const {cols,rows,selected}=state;
  const x=selected%cols,y=Math.floor(selected/cols);
  const dx=id==='left'?-1:id==='right'?1:0,dy=id==='up'?-1:id==='down'?1:0;
  state.selected=clamp(x+dx,0,cols-1)+clamp(y+dy,0,rows-1)*cols;
}
export function board(cols,rows=cols){
  const cell=Math.min(26,112/Math.max(cols,rows));return {cols,rows,cell,x:80-(cols-1)*cell/2,y:80-(rows-1)*cell/2,selected:0};
}
