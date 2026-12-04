import {wageItem} from '../../materials/wage-item.js?v=wage1';
import {readWage,sampleWage,wagesAt,wageStorageKey} from './wage-model.js?v=wage1';
import {drawWageScreen,ensureMarkArt} from './wage-screen.js?v=wage1';

const canvas=document.querySelector('canvas'),output=document.querySelector('#wage-output');
let config=readWage()??sampleWage,timer,paused=false,detail=false;
function draw(){
  clearTimeout(timer);
  const now=Date.now(),view=wagesAt(config,now);
  canvas.dataset.phase=view.phase;
  canvas.dataset.readout=detail?'hourly':'earned';
  output.textContent=view.label+' · '+(detail?'每小时 '+view.hourlyText:'今日进账 '+view.earnedText)+' · 每秒 '+view.rateText;
  drawWageScreen(canvas,view,detail,paused);
  if(!paused&&!document.hidden)timer=setTimeout(draw,1010-now%1000);
}
function toggle(){if(!paused){detail=!detail;draw();}}
function ready(){
  if(parent!==window)parent.postMessage({type:'martube:device-ready',id:wageItem.id,ready:true},location.origin);
}
canvas.addEventListener('click',toggle);
canvas.addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||!['Enter','Space'].includes(event.code))return;
  event.preventDefault();toggle();
});
addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='martube:device-command')return;
  const {command,control,down}=event.data;
  if(command==='hello')ready();
  if(command==='key'&&control==='action'&&down)toggle();
  if(command==='pause'||command==='resume'){paused=command==='pause';draw();}
  if(command==='restart'){detail=false;draw();}
});
addEventListener('storage',event=>{if(event.key===wageStorageKey||event.key===null){config=readWage()??sampleWage;draw();}});
document.addEventListener('visibilitychange',draw);
addEventListener('pagehide',()=>clearTimeout(timer));
addEventListener('pageshow',event=>{if(event.persisted){config=readWage()??sampleWage;draw();ready();}});
draw();ready();
void ensureMarkArt().then(draw);
