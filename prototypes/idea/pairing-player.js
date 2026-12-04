import {tossItem} from '../../materials/pairing-item.js?v=toss1';
import {attachTossStage} from './pairing-stage.js?v=toss3';
import {faceNames} from './pairing-model.js?v=toss3';

const canvas=document.querySelector('canvas'),output=document.querySelector('#toss-output');
const stage=attachTossStage(canvas,{device:true,onChange(view){
  canvas.dataset.phase=view.phase;
  canvas.dataset.faces=view.faces.join(',');
  output.textContent=view.outcome
    ?view.outcome.label+' · 左杯 '+faceNames[view.faces[0]]+' · 右杯 '+faceNames[view.faces[1]]+' · '+view.outcome.interpretation
    :view.phase==='tossing'?'同步翻转中':'按键掷杯';
}});
let paused=false;
function ready(){
  if(parent!==window)parent.postMessage({type:'martube:device-ready',id:tossItem.id,ready:true},location.origin);
}
canvas.addEventListener('click',()=>stage.play());
canvas.addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.metaKey||event.ctrlKey||!['Space','Enter'].includes(event.code))return;
  event.preventDefault();stage.play();
});
addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='martube:device-command')return;
  const {command,control,down}=event.data;
  if(command==='hello')ready();
  if(command==='key'&&control==='action'&&down)stage.play();
  if(command==='pause'||command==='resume'){paused=command==='pause';stage.setPaused(paused);}
  if(command==='restart')stage.reset();
});
addEventListener('pagehide',event=>{if(event.persisted)stage.setPaused(true);else stage.destroy();});
addEventListener('pageshow',event=>{if(event.persisted){stage.setPaused(paused);ready();}});
ready();
