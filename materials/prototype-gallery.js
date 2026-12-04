import {prototypeFrameUrl} from './prototype-library.js';
import {createPinguPlayer} from './pingu/player.js';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let closePreview;
export function closePrototypePreview(){closePreview?.();}

export function galleryHtml(items, isFavorite, {showFavorites=true}={}) {
  return items.map(item => `<article class="proto-card" data-collection="${item.source||'pingu'}">
    <button class="proto-portrait" type="button" data-proto-open="${item.id}" aria-label="${item.source==='tool'?'打开':'试玩'}${esc(item.name)}">
      <img src="${item.image}" alt="" loading="lazy" draggable="false">
    </button>
    <div class="proto-copy">
      <h3>${esc(item.name)}</h3>
      <p>${esc(item.description)}</p>
    </div>
    <div class="proto-actions">
      <button type="button" class="secondary" data-proto-open="${item.id}">${item.source==='tool'?'打开':'试玩'}</button>
      <button type="button" class="primary" data-proto-add="${item.id}">＋ 加入工作台</button>
      ${showFavorites?`<button type="button" class="secondary proto-star" data-fav="${item.id}" aria-label="收藏${esc(item.name)}" aria-pressed="${isFavorite(item.id)}">${isFavorite(item.id)?'★':'☆'}</button>`:``}
    </div>
  </article>`).join('');
}

export function bindPrototypeGallery(panel,items,hooks){
  const entries=new Map(items.map(item=>[item.id,item]));
  panel.addEventListener('click',event=>{
    const button=event.target.closest('[data-fav],[data-proto-add],[data-proto-open]');
    if(!button||!entries.has(button.dataset.fav||button.dataset.protoAdd||button.dataset.protoOpen))return;
    if(button.dataset.fav)hooks.toggle(button.dataset.fav);
    if(button.dataset.protoAdd)hooks.add(button.dataset.protoAdd);
    if(button.dataset.protoOpen)openPrototypePreview(entries.get(button.dataset.protoOpen),hooks);
  });
}

export function openPrototypePreview(item,hooks){
  if(!item)return;
  closePrototypePreview();
  const controller=new AbortController(),signal=controller.signal;
  const returnFocus=document.activeElement;
  const dialog=document.createElement('dialog');
  dialog.className='proto-dialog';
  dialog.setAttribute('aria-label',item.name+(item.source==='tool'?'':'试玩'));
  dialog.innerHTML=`<div class="proto-dialog-head"><h2>${esc(item.name)}</h2><button type="button" class="icon-btn" data-close aria-label="关闭试玩">×</button></div>
    <div class="proto-screen"></div><p class="proto-guide">${esc(item.guide)}</p>
    <div class="proto-preview-keys" role="group" aria-label="试玩按键"></div>
    <div class="proto-dialog-actions">${hooks.showFavorites===false?``:`<button type="button" class="secondary" data-fav="${item.id}" aria-label="收藏${esc(item.name)}" aria-pressed="${hooks.isFavorite(item.id)}">${hooks.isFavorite(item.id)?'★':'☆'}</button>`}
    <button type="button" class="primary" data-add>＋ 加入工作台</button></div>`;
  const screen=dialog.querySelector('.proto-screen'),keys=dialog.querySelector('.proto-preview-keys');
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  let pingu,frame,ready=false,soundEnabled=false;
  const send=(command,data={})=>frame?.contentWindow?.postMessage({type:'martube:device-command',command,...data},location.origin);
  closePreview=()=>{
    if(signal.aborted)return;
    controller.abort();
    pingu?.destroy();
    dialog.close();
    dialog.remove();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    closePreview=null;
  };
  on(dialog,'close',closePreview);
  on(dialog.querySelector('[data-close]'),'click',closePreview);
  on(dialog.querySelector('[data-add]'),'click',()=>{if(hooks.add(item.id))closePrototypePreview();});
  if(hooks.showFavorites!==false)on(dialog.querySelector('[data-fav]'),'click',()=>hooks.toggle(item.id));
  document.body.append(dialog);
  dialog.showModal();
  if(item.kind==='pingu'){
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label','3D 捏捏球');
    screen.append(canvas);
    createPinguPlayer(canvas,signal,()=>{}).then(player=>{
      if(signal.aborted){player?.destroy();return;}
      pingu=player;
      player.setMaterial(item.material);
      player.setSound(false);
    }).catch(()=>{
      if(signal.aborted)return;
      pingu?.destroy();
      pingu=null;
      const preview=new Image();
      preview.src=item.image;
      preview.alt='当前浏览器显示捏捏球外观';
      screen.replaceChildren(preview);
    });
    return;
  }
  frame=document.createElement('iframe');
  frame.title=item.name;
  frame.src=prototypeFrameUrl(item);
  frame.allow='autoplay; accelerometer; gyroscope';
  on(frame,'load',()=>send('hello'));
  on(window,'message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||
       event.data?.type!=='martube:device-ready'||event.data.id!==item.id)return;
    ready=event.data.ready;
    keys.querySelectorAll('button').forEach(button=>button.disabled=!ready);
    send('sound',{value:soundEnabled});
  });
  for(const control of item.controls){
    const button=document.createElement('button');
    button.type='button';
    button.disabled=true;
    button.textContent=control.label;
    const pointerUp=()=>send('key',{control:control.id,down:false});
    on(button,'pointerdown',event=>{
      if(!ready||event.button!==0)return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      send('key',{control:control.id,down:true});
    });
    for(const event of ['pointerup','lostpointercapture'])on(button,event,pointerUp);
    on(button,'pointercancel',()=>item.series==='watch'?send('release-all'):pointerUp());
    if(item.series==='watch'){
      const actionKey=event=>['Space','Enter'].includes(event.code)&&!event.ctrlKey&&!event.metaKey&&!event.altKey;
      on(button,'keydown',event=>{if(actionKey(event)){event.preventDefault();if(!event.repeat&&ready)send('key',{control:control.id,down:true});}});
      on(button,'keyup',event=>{if(actionKey(event)){event.preventDefault();pointerUp();}});
      on(button,'blur',()=>send('release-all'));
    }
    on(button,'click',event=>{
      if(event.detail!==0||!ready)return;
      send('key',{control:control.id,down:true});
      setTimeout(pointerUp,90);
    });
    keys.append(button);
  }
  const web=item.source==='web';
  const audible=web||item.source==='tool'&&['countdown','focus','interval','repeat','alarm','metro'].includes(item.typeId);
  const resettable=web||item.source==='tool'&&['countdown','stopwatch','focus','interval','repeat','metro','breath','light'].includes(item.typeId);
  if(audible||resettable){
    const tools=document.createElement('div');
    tools.className='proto-web-tools';
    tools.innerHTML=`${resettable?`<button type="button" class="secondary" data-web-restart>${web?'重开':'复位'}</button>`:''}${audible?'<button type="button" class="secondary" data-web-sound aria-pressed="false">声音</button>':''}`;
    dialog.querySelector('.proto-dialog-actions').prepend(tools);
    if(resettable)on(tools.querySelector('[data-web-restart]'),'click',()=>send('restart'));
    if(audible)on(tools.querySelector('[data-web-sound]'),'click',event=>{
      soundEnabled=!soundEnabled;
      event.currentTarget.setAttribute('aria-pressed',String(soundEnabled));
      send('sound',{value:soundEnabled});
    });
  }
  screen.append(frame);
}
