import {startToss,tossView} from './pairing-model.js?v=toss3';
import {drawToss} from './toss-art.js?v=toss3';

export function attachTossStage(canvas,{device=false,onChange=()=>{}}={}){
  const controller=new AbortController(),{signal}=controller;
  let toss=null,elapsed=0,view=tossView(null),paused=false,frame=0,lastTime=null,lastPaint=0;

  function paint(){
    const next=tossView(toss,elapsed);
    const changed=view.phase!==next.phase;
    view=next;
    drawToss(canvas,view,{device});
    if(changed)onChange(view);
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const scale=Math.min(device?1.65:1.7,devicePixelRatio||1);
    const width=Math.max(1,Math.round(rect.width*scale)),height=Math.max(1,Math.round(rect.height*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;paint();}
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;lastTime=null;
  }
  function schedule(){
    if(!frame&&!paused&&!document.hidden&&!signal.aborted&&view.phase==='tossing')frame=requestAnimationFrame(animate);
  }
  function animate(now){
    frame=0;
    if(lastTime!==null)elapsed=Math.min(toss.duration,elapsed+(now-lastTime)/1000);
    lastTime=now;
    if(now-lastPaint>=30||elapsed>=toss.duration){lastPaint=now;paint();}
    if(view.phase==='tossing')schedule();
    else lastTime=null;
  }
  function play(){
    if(paused||signal.aborted||view.phase==='tossing')return false;
    toss=startToss();elapsed=0;lastTime=null;lastPaint=0;
    paint();schedule();
    return true;
  }
  function reset(){
    stop();toss=null;elapsed=0;paint();
  }
  function setPaused(value){
    paused=value;
    if(paused)stop();else schedule();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{resize();schedule();}},{signal});
  resize();paint();onChange(view);
  return {
    play,reset,setPaused,
    destroy(){stop();controller.abort();observer.disconnect();}
  };
}
