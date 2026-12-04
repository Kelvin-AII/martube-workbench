import {mountWageLab} from './wage-lab.js?v=wage1';
import {mountTossLab} from './pairing-lab.js?v=toss3';
import {gestureItem,gestures} from './gesture-item.js?v=idea1';

export function mountIdeaGallery(root,hooks,experiment){
  const labs=[
    {id:'',label:'手势实验',title:'奇思妙想',mount:mountGestureLab},
    {id:'pairing',label:'赛博圣杯',title:'赛博圣杯',mount:mountTossLab},
    {id:'wage',label:'牛马鼓励器',title:'牛马鼓励器',mount:mountWageLab}
  ];
  const lab=labs.find(entry=>entry.id===experiment)||labs[0];
  document.title=lab.title+' · MarTUBE 马克图布';
  root.innerHTML=`<section class="idea-section" aria-label="奇思妙想">
    <h1 class="sr-only">奇思妙想</h1>
    <nav class="idea-experiments" aria-label="奇思妙想原型">
      ${labs.map(entry=>`<a href="#library/games/idea${entry.id?'/'+entry.id:''}"${entry===lab?' aria-current="page"':''}>${entry.label}</a>`).join('')}
    </nav>
    <div class="idea-experiment-body"></div>
  </section>`;
  const host=root.querySelector('.idea-experiment-body');
  return lab.mount(host,hooks);
}

function mountGestureLab(root,hooks){
  const controller=new AbortController(),signal=controller.signal;
  root.innerHTML=`<section class="idea-lab" aria-label="小马克手势实验">
    <div class="idea-device">
      <div class="idea-frame-mount"></div>
    </div>
    <section class="idea-controls" aria-labelledby="idea-title">
      <h2 id="idea-title">小马克手势实验</h2>
      <div class="idea-poses">${gestures.map(pose=>`
        <button type="button" data-idea-pose="${pose.id}" aria-pressed="false">
          <span class="idea-symbol" aria-hidden="true">${pose.symbol}</span>
          <span><strong>${pose.name}</strong><small>${pose.effect}</small></span>
        </button>`).join('')}
      </div>
      <div class="idea-camera">
        <button type="button" class="secondary" data-idea-camera aria-pressed="false" disabled>开启摄像头</button>
        <p data-idea-status role="status">摄像头关闭，可手动模拟。</p>
      </div>
      <button type="button" class="primary" data-idea-add>＋ 加入工作台</button>
    </section>
  </section>`;
  const panel=root.querySelector('.idea-lab'),camera=panel.querySelector('[data-idea-camera]');
  const status=panel.querySelector('[data-idea-status]'),buttons=panel.querySelectorAll('[data-idea-pose]');
  const frame=document.createElement('iframe');frame.title='小马克的设备画面';frame.allow='camera';
  let pendingPose=null,ready=false;
  const send=(command,data={})=>frame.contentWindow?.postMessage({type:'martube:idea-command',command,...data},location.origin);
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
    const data=event.data;
    if(data?.type==='martube:device-ready'&&data.id===gestureItem.id){
      ready=true;camera.disabled=false;if(pendingPose){send('simulate',{gesture:pendingPose});pendingPose=null;}
    }
    if(data?.type!=='martube:idea-state')return;
    const on=data.status==='loading'||data.status==='live';
    camera.setAttribute('aria-pressed',String(on));
    camera.textContent=on?'关闭摄像头':'开启摄像头';
    const active=gestures.find(pose=>pose.id===data.effect);
    const text=data.status==='live'&&data.input==='camera'&&active&&!data.message.startsWith('把手')?'识别到：'+active.name+' · '+active.effect:data.message;
    if(status.textContent!==text)status.textContent=text;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.ideaPose===data.effect));
  },{signal});
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.ideaPose){
      if(ready)send('simulate',{gesture:button.dataset.ideaPose});
      else pendingPose=button.dataset.ideaPose;
    }
    if(button.hasAttribute('data-idea-camera'))send('toggle-camera');
    if(button.hasAttribute('data-idea-add'))hooks.add(gestureItem.id);
  },{signal});
  frame.src='./prototypes/idea/index.html?embed=1&gallery=1&component=gesture';
  panel.querySelector('.idea-frame-mount').append(frame);
  return ()=>{send('stop-camera');controller.abort();};
}
