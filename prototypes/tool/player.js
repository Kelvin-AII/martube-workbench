import {toolByType} from '../../materials/tool-items.js?v=tools1';
import {createTool} from './engine.js?v=tools1';
import {drawTool,ensureMarkArt} from './screen.js?v=tools1';

const typeId=new URLSearchParams(location.search).get('component');
const item=toolByType.get(typeId);
if(item)mount(item);
else document.body.textContent='找不到这个工具';

function mount(item){
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const output=document.querySelector('#tool-output'),announcement=document.querySelector('#tool-announcement');
  const scope=window.frameElement?.id==='wb-game-frame'?'device':'preview';
  const storageKey='martube:tool-state:v1:'+scope+':'+item.typeId;
  const controls=new Set(item.controls.map(control=>control.id));
  const read=()=>{try{return JSON.parse(localStorage.getItem(storageKey));}catch{return null;}};
  const write=value=>{try{localStorage.setItem(storageKey,JSON.stringify(value));}catch{/* Still usable in memory. */}};
  document.title=item.name;
  canvas.setAttribute('aria-label',item.name);
  document.querySelector('#tool-guide').textContent=item.guide;
  let paused=false,timer,audio,soundEnabled=false,lastBeat=-1,hits=[],holdTimer,heldKey=null;
  function makeSound(frequency,start,duration=.08){
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.frequency.value=frequency;gain.gain.setValueAtTime(.06,start);
    gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    osc.connect(gain).connect(audio.destination);osc.start(start);osc.stop(start+duration);
  }
  function unlock(){
    if(!soundEnabled||!window.AudioContext)return;
    audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{});
  }
  function alert(){
    announcement.textContent=item.name+'已到时间';
    if(paused||document.hidden||!soundEnabled||audio?.state!=='running')return;
    for(let i=0;i<3;i++)makeSound(650+i*90,audio.currentTime+i*.16,.11);
  }
  const tool=createTool(item.typeId,{read,write,onAlert:alert});
  function redraw(){
    clearTimeout(timer);
    if(!paused)tool.tick();
    const view=tool.view(),editing=tool.editing();
    hits=drawTool(ctx,item,view,{editing,paused,externalControls:scope==='device'});
    const status=editing?editing.label+' '+editing.value:[view.value,view.note,view.calendar?.label,view.list?.title].filter(Boolean).join(' · ');
    if(output.textContent!==status)output.textContent=status;
    const newBeat=view.beat??-1;
    if(newBeat!==lastBeat&&newBeat>=0&&!editing&&!paused&&!document.hidden&&soundEnabled&&audio?.state==='running'){
      makeSound(view.index===0?880:660,audio.currentTime,.055);
    }
    lastBeat=newBeat;
    if(!paused&&!document.hidden&&tool.interval())timer=setTimeout(redraw,tool.interval());
  }
  function release(){clearTimeout(holdTimer);heldKey=null;}
  function press(key){
    if(!controls.has(key)||paused||heldKey===key)return;
    release();heldKey=key;unlock();tool.press(key);redraw();
    if(!['left','right'].includes(key)||['tally','score','water','clock','checklist','habit','world','calendar','alarm','stopwatch','tap'].includes(item.typeId))return;
    const repeat=()=>{if(heldKey!==key)return;tool.press(key);redraw();holdTimer=setTimeout(repeat,100);};
    holdTimer=setTimeout(repeat,420);
  }
  function sendReady(){if(parent!==window)parent.postMessage({type:'martube:device-ready',id:item.id,ready:true},location.origin);}
  const keyboardTokens={'*':'×','/':'÷','-':'−',Enter:'=',Escape:'清除',Backspace:'退格'};
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(item.typeId==='calculator'&&e.key!=='Escape'&&tool.type(keyboardTokens[e.key]||e.key)){
      e.preventDefault();redraw();return;
    }
    const control=item.controls.find(control=>control.key===e.code||(e.code==='Enter'&&control.id==='action'));
    if(control){e.preventDefault();if(!e.repeat)press(control.id);}
  });
  addEventListener('keyup',e=>{
    if(item.controls.some(control=>control.id===heldKey&&(control.key===e.code||(e.code==='Enter'&&control.id==='action')))){e.preventDefault();release();}
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||paused)return;
    const bounds=canvas.getBoundingClientRect(),x=(e.clientX-bounds.x)*256/bounds.width,y=(e.clientY-bounds.y)*256/bounds.height;
    const target=hits.find(box=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h);
    if(!target)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);unlock();
    if(controls.has(target.action))press(target.action);
    else{tool.touch(target.action);redraw();}
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  addEventListener('blur',release);
  addEventListener('storage',e=>{if(e.key===storageKey){tool.reload();redraw();}});
  addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='martube:device-command')return;
    const {command,control,down,value}=e.data;
    if(command==='hello')sendReady();
    if(command==='key'){if(down)press(control);else if(heldKey===control)release();}
    if(command==='release-all')release();
    if(command==='pause'||command==='resume'){paused=command==='pause';release();lastBeat=-1;redraw();}
    if(command==='restart'){release();tool.reset();redraw();}
    if(command==='sound'){
      soundEnabled=value===true;
      if(soundEnabled&&navigator.userActivation?.hasBeenActive)unlock();
      if(!soundEnabled)void audio?.suspend().catch(()=>{});
    }
  });
  document.addEventListener('visibilitychange',()=>{release();lastBeat=-1;redraw();});
  addEventListener('pagehide',()=>{clearTimeout(timer);release();void audio?.close().catch(()=>{});audio=undefined;});
  addEventListener('pageshow',e=>{if(e.persisted){redraw();sendReady();}});
  redraw();sendReady();
  void ensureMarkArt().then(redraw);
}
