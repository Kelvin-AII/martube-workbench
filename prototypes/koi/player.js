import {koiByType} from '../../materials/koi-items.js?v=koi1';
import {createKoi} from './engine.js?v=koi1';
import {drawKoi,ensureMarkArt} from './screen.js?v=koi1';

const item=koiByType.get(new URLSearchParams(location.search).get('component'));
if(item)mount(item);
else document.body.textContent='找不到这个锦鲤互动';

function mount(item){
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const output=document.querySelector('#koi-output');
  const scope=window.frameElement?.id==='wb-game-frame'?'device':'preview';
  const storageKey='martube:koi:v1:'+scope+':'+item.typeId;
  const allowed=new Set(item.controls.map(control=>control.id));
  const read=()=>{try{return JSON.parse(localStorage.getItem(storageKey));}catch{return null;}};
  const write=value=>{try{localStorage.setItem(storageKey,JSON.stringify(value));}catch{/* Session remains usable. */}};
  let timer,held=null,paused=false,suspendedAt=null,hits=[],lastTitle='',effectAt=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const koi=createKoi(item.typeId,{read,write,clock:()=>suspendedAt??Date.now()});
  document.title=item.name;
  canvas.setAttribute('aria-label',item.name);
  document.querySelector('#koi-guide').textContent=item.guide;

  function redraw(){
    clearTimeout(timer);
    if(suspendedAt===null)koi.tick();
    const view=koi.view();
    const now=Date.now();
    if(!reduced.matches&&lastTitle&&lastTitle!==view.title&&(view.result||view.reveal!==undefined))effectAt=now;
    lastTitle=view.title;
    const effect=paused?1:Math.min(1,(now-effectAt)/480);
    hits=drawKoi(ctx,item,view,{paused,effect});
    const status=[view.title,view.options?.[view.pick],view.note].filter(Boolean).join(' · ');
    if(output.textContent!==status)output.textContent=status;
    if(suspendedAt!==null)return;
    if(koi.animating()||effect<1)timer=setTimeout(redraw,34);
    else if(koi.daily){
      const midnight=new Date();midnight.setHours(24,0,0,25);
      timer=setTimeout(redraw,midnight.getTime()-Date.now());
    }
  }
  function updateSuspension(){
    held=null;
    if(paused||document.hidden)suspendedAt??=Date.now();
    else if(suspendedAt!==null){koi.pauseFor(Date.now()-suspendedAt);suspendedAt=null;}
    redraw();
  }
  function press(key){
    if(suspendedAt!==null||!allowed.has(key)||held===key)return;
    held=key;koi.press(key);redraw();
  }
  function controlFor(event){
    return item.controls.find(control=>control.key===event.code||(control.id==='action'&&event.code==='Enter'));
  }
  function ready(){
    if(parent!==window)parent.postMessage({type:'martube:device-ready',id:item.id,ready:true},location.origin);
  }
  canvas.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    const control=controlFor(event);
    if(!control)return;
    event.preventDefault();
    if(!event.repeat)press(control.id);
  });
  canvas.addEventListener('keyup',event=>{if(controlFor(event)?.id===held)held=null;});
  canvas.addEventListener('click',event=>{
    if(suspendedAt!==null)return;
    const bounds=canvas.getBoundingClientRect(),x=(event.clientX-bounds.left)*256/bounds.width,y=(event.clientY-bounds.top)*256/bounds.height;
    const hit=hits.find(box=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h);
    if(hit)koi.touch(hit.index);
    else if(!hits.length)koi.press('action');
    redraw();
  });
  addEventListener('blur',()=>{held=null;});
  addEventListener('storage',event=>{if(event.key===storageKey){koi.reload();redraw();}});
  addEventListener('message',event=>{
    if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='martube:device-command')return;
    const {command,control,down}=event.data;
    if(command==='hello')ready();
    if(command==='key'){
      if(down)press(control);
      else if(held===control)held=null;
    }
    if(command==='release-all')held=null;
    if(command==='restart'){held=null;koi.restart();redraw();}
    if(command==='pause'||command==='resume'){paused=command==='pause';updateSuspension();}
  });
  document.addEventListener('visibilitychange',updateSuspension);
  addEventListener('pagehide',()=>{clearTimeout(timer);held=null;suspendedAt??=Date.now();});
  addEventListener('pageshow',event=>{if(event.persisted){updateSuspension();ready();}});
  updateSuspension();ready();
  void ensureMarkArt().then(redraw);
}
