import {gestureItem,gestures} from '../../materials/gesture-item.js?v=idea1';
import {drawStage,ensureMarkArt} from './stage.js?v=idea1';

const canvas=document.querySelector('canvas'),context=canvas.getContext('2d',{alpha:false});
const cameraButton=document.querySelector('#camera-toggle'),video=document.querySelector('#camera-input');
const output=document.querySelector('#gesture-status'),gallery=new URLSearchParams(location.search).has('gallery');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
cameraButton.hidden=gallery;
if(gallery)canvas.width=canvas.height=640;
let selection=0,effect=null,triggered=0,tip=null,frame=0,paused=false,session=null,hasHand=false;
let status='off',message='摄像头关闭，可手动模拟。',input='manual',selectionChanged=false;
const post=data=>{if(parent!==window)parent.postMessage(data,location.origin);};
function sync(){
  cameraButton.setAttribute('aria-label',session?'关闭摄像头':'开启摄像头');
  cameraButton.setAttribute('aria-pressed',String(!!session));
  cameraButton.title=session?'关闭摄像头':'开启摄像头';
  const feedback=effect?effect.name+' · '+effect.effect:message;
  if(output.textContent!==feedback)output.textContent=feedback;
  post({type:'martube:idea-state',status,message,effect:effect?.id||null,selected:gestures[selection].id,input});
}
function ready(){post({type:'martube:device-ready',id:gestureItem.id,ready:true});sync();}
function draw(now=performance.now()){
  cancelAnimationFrame(frame);frame=0;
  const elapsed=effect?Math.max(0,(now-triggered)/1000):0;
  const text=paused?'':effect?effect.name+' · '+effect.effect:selectionChanged?gestures[selection].name+' · 按键触发':'等你做个手势';
  const cameraText=gallery?'':({off:'',loading:'正在开启摄像头…',live:hasHand?'摄像头识别中':'请把手放入画面',error:'摄像头不可用，可手动模拟'})[status];
  drawStage(context,{gesture:effect,elapsed,tip,selection:text,cameraText,pause:paused,reduced:reduced.matches});
  if(!paused&&!document.hidden&&effect&&!reduced.matches&&elapsed<2.9)frame=requestAnimationFrame(draw);
}
function trigger(gesture,method){
  selection=gestures.indexOf(gesture);effect=gesture;input=method;triggered=performance.now();
  if(method==='manual')tip=null;
  draw();sync();
}
function stopCamera(reason='摄像头关闭，可手动模拟。',failure=false){
  session?.abort();session=null;hasHand=false;tip=null;
  status=failure?'error':'off';message=reason;
  draw();sync();
}
async function toggleCamera(){
  if(session){stopCamera();return;}
  if(paused)return;
  if(!navigator.mediaDevices?.getUserMedia){
    stopCamera('当前浏览器无法开启摄像头，可继续手动模拟。',true);return;
  }
  const token=new AbortController();session=token;
  status='loading';message='正在请求摄像头并加载识别模型…';draw();sync();
  try{
    const {attachCamera}=await import('./camera.js?v=idea1');
    if(token.signal.aborted)return;
    const active=await attachCamera(video,token,({changed,tip:position,hasHand:visible})=>{
      if(session!==token)return;
      if(visible!==hasHand){
        hasHand=visible;message=visible?'检测到手，保持手势片刻。':'把手放到摄像头前。';
        draw();sync();
      }
      if(changed?.gesture)trigger(changed.gesture,'camera');
      if(effect?.id==='point'&&input==='camera'&&position){
        tip=position;draw();
      }
    },problem=>{if(session===token)stopCamera(problem,true);});
    if(session!==token)return;
    if(!active){stopCamera('摄像头未能启动，可继续手动模拟。',true);return;}
    status='live';message='把手放到摄像头前。';draw();sync();
  }catch(error){
    if(session!==token)return;
    const problem={
      NotAllowedError:'摄像头权限未开启，可继续手动模拟。',
      NotFoundError:'未找到摄像头，可继续手动模拟。',
      NotReadableError:'摄像头忙或无法读取，可继续手动模拟。'
    }[error.name]||'摄像头识别暂不可用，可继续手动模拟。';
    stopCamera(problem,true);
  }
}
function key(id){
  if(paused)return;
  if(id==='camera'){void toggleCamera();return;}
  if(id==='action'){trigger(gestures[selection],'manual');return;}
  if(id==='left'||id==='right'){
    selection=(selection+(id==='left'?-1:1)+gestures.length)%gestures.length;
    effect=null;tip=null;selectionChanged=true;draw();sync();
  }
}
cameraButton.addEventListener('click',toggleCamera);
canvas.addEventListener('click',()=>key('action'));
canvas.addEventListener('pointermove',event=>{
  if(effect?.id!=='point'||input!=='manual'||paused)return;
  const box=canvas.getBoundingClientRect();
  tip=[Math.max(30,Math.min(290,(event.clientX-box.left)*320/box.width)),Math.max(36,Math.min(245,(event.clientY-box.top)*320/box.height))];
  draw();
});
addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.metaKey||event.ctrlKey||event.target.closest?.('button'))return;
  const pose=gestures.find(item=>item.key===event.code);
  const control=gestureItem.controls.find(item=>item.key===event.code||(event.code==='Enter'&&item.id==='action'));
  if(!pose&&!control)return;
  event.preventDefault();
  if(pose&&!paused)trigger(pose,'manual');
  if(control)key(control.id);
});
addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||!event.data)return;
  const data=event.data;
  if(data.type==='martube:device-command'){
    if(data.command==='hello')ready();
    if(data.command==='key'&&data.down)key(data.control);
    if(data.command==='pause'){paused=true;stopCamera();}
    if(data.command==='resume'){paused=false;draw();}
    if(data.command==='restart'){effect=null;selection=0;selectionChanged=false;tip=null;draw();sync();}
  }
  if(gallery&&data.type==='martube:idea-command'){
    if(data.command==='toggle-camera')void toggleCamera();
    if(data.command==='stop-camera')stopCamera();
    if(data.command==='simulate'){
      const pose=gestures.find(item=>item.id===data.gesture);
      if(pose)trigger(pose,'manual');
    }
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(session)stopCamera();cancelAnimationFrame(frame);}else draw();});
addEventListener('pagehide',()=>{session?.abort();session=null;cancelAnimationFrame(frame);});
addEventListener('pageshow',event=>{if(event.persisted){stopCamera();ready();}});
draw();ready();void ensureMarkArt().then(()=>draw());
