import {ensureMarkArt} from '../../materials/xiaomark.js?v=xiaomark1';
import {webByType} from '../../materials/web-challenges.js?v=watch1';
import {createChallenge} from './engine.js?v=watch1';

const type=new URLSearchParams(location.search).get('component');
const item=webByType.get(type);
if(item)mount(item);
else document.body.textContent='找不到这个挑战';

function mount(item){
  const canvas=document.querySelector('#game-canvas'),watch=item.series==='watch';
  if(watch&&innerWidth>=260&&innerHeight>=260)canvas.width=canvas.height=320;
  const ctx=canvas.getContext('2d',{alpha:false});
  const status=document.querySelector('#network-status');
  document.title=item.name;
  document.querySelector('#network-guide').textContent=item.guide;
  canvas.setAttribute('aria-label',item.name);
  let audio,soundEnabled=false,last=0,lastPaint=0,frame=0,dirty=true,visible=true,lastResult;
  function playTone(frequency,seconds=.08){
    if(!soundEnabled||!window.AudioContext)return;
    try{
      audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{});
      const start=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
      osc.frequency.value=frequency;gain.gain.value=.055;
      gain.gain.exponentialRampToValueAtTime(.001,start+seconds);
      osc.connect(gain).connect(audio.destination);osc.start(start);osc.stop(start+seconds);
    }catch{/* The screen remains playable on devices without audio. */}
  }
  const game=createChallenge(item,playTone),pointers=new Map();
  const holding=new Map();
  function sendReady(){if(parent!==window)parent.postMessage({type:'martube:device-ready',id:item.id,ready:true},location.origin);}
  function input(origin,id,down){
    if(down){if(holding.has(origin))return;holding.set(origin,id);game.key(id,true);}
    else{
      const pressed=holding.get(origin);holding.delete(origin);
      if(pressed&&![...holding.values()].includes(pressed))game.key(pressed,false);
    }
    dirty=true;queue();
  }
  function release(){holding.clear();pointers.clear();game.release();dirty=true;queue();}
  function restart(){release();game.reset();last=0;}
  const controlFor=code=>item.controls.find(c=>c.key===code||(code==='Enter'&&c.id==='action'));
  addEventListener('keydown',e=>{
    const control=controlFor(e.code);if(!control||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();if(!e.repeat)input('kbd:'+e.code,control.id,true);
  });
  addEventListener('keyup',e=>{if(!holding.has('kbd:'+e.code))return;e.preventDefault();input('kbd:'+e.code,null,false);});
  addEventListener('blur',release);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const box=canvas.getBoundingClientRect();
    const id=game.touch((e.clientX-box.left)/box.width*160,(e.clientY-box.top)/box.height*160);
    if(id){pointers.set(e.pointerId,id);input('touch:'+e.pointerId,id,true);}
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(!pointers.delete(e.pointerId))return;
    if(event==='pointercancel'){release();return;}
    input('touch:'+e.pointerId,null,false);
  });
  addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='martube:device-command')return;
    const {command,control,down,value}=e.data;
    if(command==='hello')sendReady();
    if(command==='key'&&item.controls.some(c=>c.id===control))input('device:'+control,control,Boolean(down));
    if(command==='pause'){release();visible=false;game.pause(true);game.draw(ctx);cancelAnimationFrame(frame);frame=0;void audio?.suspend().catch(()=>{});}
    if(command==='resume'){visible=true;game.pause(false);dirty=true;last=0;queue();}
    if(command==='release-all')release();
    if(command==='restart')restart();
    if(command==='sound'){soundEnabled=value===true;if(!soundEnabled)void audio?.suspend().catch(()=>{});}
  });
  function draw(now){
    frame=0;const dt=last?Math.min(.05,(now-last)/1000):0;
    last=now;game.step(dt);
    if(dirty||game.state.result!==lastResult||(game.animated&&now-lastPaint>=32)){game.draw(ctx);dirty=false;lastPaint=now;}
    if(watch&&!game.state.result&&status.textContent!==game.status())status.textContent=game.status();
    if(game.state.result!==lastResult){
      lastResult=game.state.result;
      status.textContent=lastResult==='win'?'挑战完成':lastResult==='lose'?'挑战失败，可以重开':watch?game.status():'';
    }
    if(game.animated)queue();else last=0;
  }
  function queue(){if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
  document.addEventListener('visibilitychange',()=>{
    release();last=0;
    if(document.hidden){cancelAnimationFrame(frame);frame=0;void audio?.suspend().catch(()=>{});}
    else queue();
  });
  addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;void audio?.close().catch(()=>{});audio=undefined;});
  addEventListener('pageshow',e=>{if(e.persisted){last=0;dirty=true;queue();sendReady();}});
  game.draw(ctx);queue();sendReady();
  if(watch)void ensureMarkArt().then(()=>{dirty=true;queue();});
}
