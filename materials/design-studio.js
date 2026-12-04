import {sensoryTheme} from './sensory-themes.js';
import {items as materialItems} from './catalog.js?v=xiaomark1';
import {designTemplates,createDesignFromTemplate} from './design-templates.js?v=xiaomark1';
import {mountWorkbench,createWorkbenchConfig,getWorkbenchSnapshot,replaceWorkbenchConfig,addWorkbenchFeature,restoreWorkbenchFeatures} from './workbench.js?v=xiaomark1';
import {gameItems} from './game-index.js';
import {prototypeItems,pinguBallItems} from './prototype-library.js';
import {favoriteIds,subscribeFavorites} from './favorites.js';
import {readDesigns,saveDesign,readDesignDraft,writeDesignDraft} from './design-store.js';
import {modelOptions} from './device-models.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pool=[...new Map([...gameItems,...prototypeItems,...pinguBallItems,...materialItems.filter(i=>i.group==='functions')].map(item=>[item.id,item])).values()];
const imageFor=item=>item?.image||(item?.group==='functions'?'./assets/functions/'+item.id+'.webp?v=xiaomark1':item?.group==='interaction'?'./assets/flower.svg':null)||(item?.gameId?'./assets/game-covers/'+item.gameId+'.webp?v=xiaomark1':'./assets/flower.svg');
const coverFor=item=>{
 if(item.kind!=='sensory')return `<img src="${imageFor(item)}" alt="" loading="lazy" width="384" height="264">`;
 const theme=sensoryTheme(item),x=(theme.tile%3)*50,y=Math.floor(theme.tile/3)*100;
 return `<span class="ds-sensory-cover" style="background-position:${x}% ${y}%;background-color:${theme.light}" aria-hidden="true"></span>`;
};
export function mountDesignStudio(root,requested,hooks){
 const controller=new AbortController(),signal=controller.signal,on=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal}),$=s=>root.querySelector(s);
 const draft=readDesignDraft(),saved=readDesigns().find(d=>d.id===requested),template=designTemplates.find(t=>t.id===requested),startingNew=requested==='new'||!!template;
 let designId=saved?.id||(startingNew?null:draft?.designId)||null;
 const resumeDraft=saved&&draft?.designId===saved.id&&Date.parse(draft.updatedAt)>=Date.parse(saved.updatedAt);
 const config=template?createDesignFromTemplate(template):(resumeDraft?draft.config:saved?.config)||(startingNew?createWorkbenchConfig():draft?.config)||getWorkbenchSnapshot();
 if(!replaceWorkbenchConfig(config)){hooks.toast('读取设计失败，请检查浏览器存储空间');return ()=>{}}
 mountWorkbench(root);document.title='设计工作台 · MarTUBE 马克图布';
 let collection='classic',query='',available=false,onlyFavorites=false,webShown=0,undo=null,timer,closePreview;
 const layout=document.createElement('div');layout.className='ds-layout';
 layout.innerHTML=`<aside class="ds-nav" aria-label="素材库导航"><details open class="ds-game-nav"><summary>游戏交互库</summary><nav aria-label="设计游戏分类">${[['classic','经典小游戏'],['pixel','像素游戏'],['functions','功能模块'],['tool','工具模块'],['jiwa','审美吉蛙'],['pingu','Pingu 捏捏机'],['web','网络新增'],['idea','奇思妙想']].map(([id,name])=>`<button data-ds-collection="${id}" aria-pressed="${id==='classic'}">${name}</button>`).join('')}<details class="koi-nav"><summary>锦鲤系列</summary><button data-ds-collection="koi" aria-pressed="false">锦鲤模块</button></details></nav></details><details open class="ds-appearance"><summary>外形</summary><div class="ds-appearance-fields"></div></details><details class="ds-display"><summary>画面与手感</summary><div class="ds-display-fields"></div></details></aside><section id="ds-game-library" class="ds-library" aria-label="选择游戏"><div class="ds-library-heading"><h2 id="ds-collection-title" class="sr-only">经典小游戏</h2><span id="ds-library-count"></span></div><input id="ds-search" type="search" placeholder="搜索游戏" aria-label="搜索可添加的游戏"><div class="ds-filters"><button class="secondary" id="ds-available" aria-pressed="false">还未装入</button><button class="secondary" id="ds-favorites" aria-pressed="false">我的收藏</button></div><div class="ds-game-grid" id="ds-game-grid"></div><div class="web-scroll-end" aria-hidden="true" hidden></div></section><div id="ds-divider" class="ds-divider" role="separator" tabindex="0" aria-label="调整游戏库与设备设计区宽度" aria-orientation="vertical" aria-controls="ds-game-library ds-design-preview" aria-valuemin="30" aria-valuemax="70" aria-valuenow="50"><span aria-hidden="true"></span></div><section id="ds-design-preview" class="ds-preview" aria-label="设计预览"><div class="ds-preview-heading"><div class="ds-device-name-slot"></div><button class="wb-small-button" id="ds-undo" hidden>撤销移除</button></div><div class="ds-preview-body"><div class="ds-device-slot"></div><aside class="ds-inspector" aria-label="设备信息与工具"><div class="ds-feature-slot"></div><div class="ds-info-slot"></div><div class="ds-tools-slot"></div></aside></div><footer class="ds-preview-footer"><div class="ds-save-actions"><a class="secondary" href="#design/new">新建设计</a><button class="secondary" id="ds-save-copy" ${designId?'':'hidden'}>另存为新设计</button><button class="primary" id="ds-save">保存设计</button></div><span class="ds-save-status" id="ds-save-status" role="status">${saved?'已打开保存的设计':'草稿'}</span></footer></section>`;
 root.prepend(layout);
 $('.ds-device-name-slot').append($('#wb-title').closest('label'));$('.ds-device-name-slot label').firstChild.textContent='设备名称';$('#wb-title').setAttribute('aria-label','设备名称');$('#wb-title').placeholder='给设备命名';
 $('.ds-appearance-fields').append($('.wb-model-picker'),$('.wb-template-bar'));
 $('.ds-display-fields').append($('.wb-options'));
 $('.ds-device-slot').append($('.wb-device-stage'));
 $('.ds-feature-slot').append($('.wb-function-editor'));
 $('.ds-info-slot').append($('.wb-playing-caption'),$('.wb-live'));
 $('.ds-tools-slot').append($('.wb-preview-tools'));
 const hardwareControls=document.createElement('div');hardwareControls.className='ds-hardware-controls';hardwareControls.setAttribute('role','group');hardwareControls.setAttribute('aria-label','设备操作区');
 $('#wb-device').after(hardwareControls);
 hardwareControls.append($('#wb-hardware-inputs'),$('.wb-system-buttons'));
 $('#wb-hardware-inputs').setAttribute('aria-label','游戏操作按钮');
 const syncControlStyle=()=>{const device=$('#wb-device'),style=getComputedStyle(device);hardwareControls.dataset.shell=device.dataset.shell;hardwareControls.dataset.controls=device.dataset.controls;
  for(const name of ['--case','--case-light','--case-dark','--key'])hardwareControls.style.setProperty(name,style.getPropertyValue(name));
 };
 const controlObserver=new MutationObserver(syncControlStyle);controlObserver.observe($('#wb-device'),{attributes:true,attributeFilter:['data-shell','data-palette','data-controls']});syncControlStyle();

 $('.wb-feature-head h2').firstChild.textContent='已装入 ';
 $('.wb-heading').hidden=true;$('.wb-layout').hidden=true;
 $('#wb-save').hidden=true;$('#wb-add-focus').hidden=true;
 if($('.wb-empty-functions'))$('.wb-empty-functions').textContent='从左侧挑选游戏，点击「装入」。';
 const divider=$('#ds-divider');
 let share=50,drag=null,resizeFrame=0,pendingShare=50;
 const bounds=()=>{const rect=layout.getBoundingClientRect(),nav=$('.ds-nav').getBoundingClientRect(),gap=parseFloat(getComputedStyle(layout).columnGap)||0;
  return {rect,min:Math.max(30,400/rect.width*100),max:Math.min(70,(rect.width-nav.width-190-12-gap*3)/rect.width*100)};};
 function resize(value,limits=bounds()){
  share=Math.max(limits.min,Math.min(Math.max(limits.min,limits.max),value));
  layout.style.setProperty('--ds-preview-share',share+'%');
  divider.setAttribute('aria-valuenow',String(Math.round(share)));
  divider.setAttribute('aria-valuemin',String(Math.ceil(limits.min)));divider.setAttribute('aria-valuemax',String(Math.floor(limits.max)));
  divider.setAttribute('aria-valuetext','设备设计区占 '+Math.round(share)+'%');
 }
 function stopResize(){if(!drag)return;if(resizeFrame){cancelAnimationFrame(resizeFrame);resizeFrame=0;resize(pendingShare,drag)}drag=null;document.body.classList.remove('ds-resizing');}
 on(divider,'pointerdown',event=>{if(event.button!==0)return;event.preventDefault();drag=bounds();pendingShare=share;divider.setPointerCapture(event.pointerId);document.body.classList.add('ds-resizing')});
 on(divider,'pointermove',event=>{if(!drag)return;pendingShare=(drag.rect.right-event.clientX)/drag.rect.width*100;
  if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(drag)resize(pendingShare,drag)});
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(divider,type,stopResize);
 on(divider,'keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const limits=bounds();resize(event.key==='Home'?50:event.key==='End'?limits.max:share+(event.key==='ArrowLeft'?2:-2),limits)});
 on(divider,'dblclick',()=>resize(50));
 on(window,'resize',()=>{if(matchMedia('(min-width:901px)').matches)resize(share)});
 function draftNow(){clearTimeout(timer);return writeDesignDraft({designId,config:getWorkbenchSnapshot(),updatedAt:new Date().toISOString()})}
 function markDirty(){if(designId)$('#ds-save-status').textContent='有未保存的修改'}
 function scheduleDraft(){clearTimeout(timer);timer=setTimeout(()=>{if(!draftNow())hooks.toast('草稿保存失败，请导出设备方案备份')},180)}
 const grid=$('#ds-game-grid'),scrollEnd=$('.ds-library .web-scroll-end');
 const batchSize=24;
 let matchingWebItems=[],installedIds=new Set();
 const webObserver=typeof IntersectionObserver==='function'
  ?new IntersectionObserver(entries=>{
   if(collection==='web'&&entries.some(entry=>entry.isIntersecting))appendWebCards();
  })
  :null;
 const cardHtml=(item,ids)=>`<article class="ds-game-card" data-source="${item.source||''}"><button class="ds-cover" data-ds-preview="${esc(item.id)}" aria-label="${item.source==='tool'?'打开':'试玩'}${esc(item.name)}">${coverFor(item)}</button><div class="ds-game-copy"><h3>${esc(item.name)}</h3><p>${esc(item.description||'')}</p></div><div class="ds-game-actions"><button class="secondary" data-ds-preview="${esc(item.id)}">${item.source==='tool'?'打开':'试玩'}</button><button class="${ids.has(item.id)?'secondary':'primary'}" data-ds-add="${esc(item.id)}" ${ids.has(item.id)?'disabled':''}>${ids.has(item.id)?'✓ 已装入':'＋ 装入'}</button></div></article>`;
 function watchWebEnd(){
  webObserver?.unobserve(scrollEnd);
  scrollEnd.hidden=collection!=='web'||webShown>=matchingWebItems.length;
  if(!scrollEnd.hidden)webObserver?.observe(scrollEnd);
 }
 function appendWebCards(){
  const batch=matchingWebItems.slice(webShown,webShown+batchSize);
  grid.insertAdjacentHTML('beforeend',batch.map(item=>cardHtml(item,installedIds)).join(''));
  webShown+=batch.length;
  watchWebEnd();
 }
 function renderLibrary(){
  const {features}=getWorkbenchSnapshot(),favorites=favoriteIds();
  installedIds=new Set(features.map(feature=>feature.id));
  const matches=pool.filter(item=>(collection==='classic'?item.kind==='game':collection==='pingu'?item.kind==='pingu'||item.source==='pingu':collection==='functions'?item.group==='functions':item.source===collection)&&(!query||item.name.toLowerCase().includes(query)||item.aliases?.some(alias=>alias.toLowerCase().includes(query)))&&(!available||!installedIds.has(item.id))&&(!onlyFavorites||favorites.has(item.id)));
  $('#ds-library-count').textContent=matches.length+' 款';
  const isWeb=collection==='web';
  matchingWebItems=isWeb?matches:[];
  const visible=isWeb&&webObserver?matches.slice(0,Math.max(batchSize,webShown)):matches;
  webShown=isWeb?visible.length:0;
  grid.innerHTML=visible.map(item=>cardHtml(item,installedIds)).join('')||'<p class="ds-empty">没有匹配的游戏</p>';
  watchWebEnd();
 }
 function save(copy=false){
  const entry=saveDesign(getWorkbenchSnapshot(),copy?null:designId);
  if(!entry){hooks.toast('保存设计失败，请检查浏览器存储空间');return}
  designId=entry.id;$('#wb-title').value=entry.name;$('#wb-title').dispatchEvent(new Event('input',{bubbles:true}));
  $('#ds-save-copy').hidden=false;$('#ds-save-status').textContent='已保存到方案库';draftNow();
  history.replaceState({},'',location.pathname+location.search+'#design/'+designId);hooks.toast('设计已保存');
 }
 function preview(item){
  if(!item)return;closePreview?.();
  const pause=$('#wb-pause'),resume=pause.getAttribute('aria-pressed')!=='true';if(resume)pause.click();
  if(!['game','prototype','pingu'].includes(item.kind)){
   hooks.openMaterial(item.id);
   const dialog=document.querySelector(item.kind==='sensory'?'.sl-dialog':'#preview-dialog');
   const finish=()=>{if(resume&&root.isConnected&&pause.getAttribute('aria-pressed')==='true')pause.click();closePreview=null};
   dialog?.addEventListener('close',finish,{once:true});closePreview=()=>{hooks.closeMaterial();finish()};return;
  }
  if(item.kind!=='game'){
   hooks.openPrototype(item,id=>{if(!addWorkbenchFeature(id)){hooks.toast('添加失败，请检查浏览器存储空间');return false}renderLibrary();scheduleDraft();return true});const dialog=document.querySelector('.proto-dialog');
   const finish=()=>{if(resume&&root.isConnected&&pause.getAttribute('aria-pressed')==='true')pause.click();closePreview=null};
   dialog?.addEventListener('close',finish,{once:true});closePreview=()=>{hooks.closePrototype();finish()};return;
  }
  const dialog=document.createElement('dialog');dialog.className='ds-try-dialog';dialog.setAttribute('aria-label',item.name+'试玩');
  dialog.innerHTML=`<div class="ds-try-head"><h2>${esc(item.name)}</h2><button class="secondary" data-close aria-label="关闭试玩">×</button></div><iframe title="${esc(item.name)}试玩" src="./games.html?embed=1#play/${item.gameId}" allow="autoplay"></iframe><button class="primary" data-add>＋ 装入设备</button>`;
  let finished=false;const finish=()=>{if(finished)return;finished=true;dialog.remove();if(resume&&root.isConnected&&pause.getAttribute('aria-pressed')==='true')pause.click();closePreview=null};
  closePreview=()=>{dialog.close();finish()};dialog.addEventListener('close',finish,{once:true});dialog.querySelector('[data-close]').onclick=()=>closePreview?.();dialog.querySelector('[data-add]').onclick=()=>{closePreview?.();if(addWorkbenchFeature(item.id)){renderLibrary();scheduleDraft()}else hooks.toast('添加失败，请检查浏览器存储空间')};document.body.append(dialog);dialog.showModal();
 }
 on(root,'click',event=>{
  const b=event.target.closest('button');if(!b)return;
  const group=b.dataset.dsCollection;if(group){collection=group;webShown=0;$('#ds-game-library').scrollTop=0;$('#ds-collection-title').textContent=b.textContent;for(const x of root.querySelectorAll('[data-ds-collection]'))x.setAttribute('aria-pressed',String(x===b));renderLibrary()}
  const add=b.dataset.dsAdd;if(add){if(addWorkbenchFeature(add)){renderLibrary();scheduleDraft()}else hooks.toast('添加失败，请检查浏览器存储空间')}
  if(b.dataset.dsPreview)preview(pool.find(item=>item.id===b.dataset.dsPreview));
  if(b.closest('.wb-function-editor')||b.closest('.wb-template-bar'))renderLibrary();
  if(add||b.closest('.wb-function-editor')||b.closest('.wb-template-bar')||b.hasAttribute('data-wb-option'))markDirty();scheduleDraft();
 });
 on(root,'click',event=>{if(event.target.closest('[data-wb-remove]')){undo=getWorkbenchSnapshot();$('#ds-undo').hidden=false}},{capture:true});
 on($('#ds-undo'),'click',()=>{if(undo){restoreWorkbenchFeatures(undo);undo=null;$('#ds-undo').hidden=true;renderLibrary();scheduleDraft()}});
 on($('#ds-search'),'input',event=>{query=event.target.value.trim().toLowerCase();webShown=0;renderLibrary()});
 on($('#ds-available'),'click',event=>{available=!available;webShown=0;event.currentTarget.setAttribute('aria-pressed',String(available));renderLibrary()});
 on($('#ds-favorites'),'click',event=>{onlyFavorites=!onlyFavorites;webShown=0;event.currentTarget.setAttribute('aria-pressed',String(onlyFavorites));renderLibrary()});
 on($('#ds-save'),'click',()=>save());on($('#ds-save-copy'),'click',()=>save(true));
 on(root,'input',event=>{if(event.target.id!=='ds-search')markDirty();scheduleDraft()});on(root,'change',()=>{markDirty();scheduleDraft()});on(window,'pagehide',draftNow);
 const unsubscribe=subscribeFavorites(renderLibrary);
 const observer=new MutationObserver(()=>{if($('.wb-empty-functions'))$('.wb-empty-functions').textContent='从左侧挑选游戏，点击「装入」。'});
 observer.observe($('#wb-features'),{childList:true});renderLibrary();draftNow();
 if(resumeDraft&&JSON.stringify(draft.config)!==JSON.stringify(saved.config))$('#ds-save-status').textContent='有未保存的修改';
 if(startingNew)history.replaceState({},'',location.pathname+location.search+'#design');
 return ()=>{webObserver?.disconnect();stopResize();closePreview?.();draftNow();controller.abort();observer.disconnect();controlObserver.disconnect();unsubscribe();};
}
export function mountDesignLibrary(root){
 document.title='方案库 · MarTUBE 马克图布';const entries=readDesigns();
 const initial=entries.length?'mine':'templates';
 root.innerHTML=`<div class="ds-library-page"><div class="ds-library-page-head"><h1 class="sr-only">方案库</h1><a class="primary" href="#design/new">＋ 新建设计</a></div>
 <nav class="ds-library-tabs" role="tablist" aria-label="方案分类"><button id="ds-templates-tab" role="tab" aria-controls="ds-templates-panel" aria-selected="${initial==='templates'}" tabindex="${initial==='templates'?0:-1}">模板底稿 <span>${designTemplates.length}</span></button><button id="ds-mine-tab" role="tab" aria-controls="ds-mine-panel" aria-selected="${initial==='mine'}" tabindex="${initial==='mine'?0:-1}">我的设计 <span>${entries.length}</span></button></nav>
 <section id="ds-templates-panel" role="tabpanel" aria-labelledby="ds-templates-tab" ${initial==='templates'?'':'hidden'}><div class="ds-saved-grid">${designTemplates.map(template=>{const cfg=createDesignFromTemplate(template);return`<article class="ds-saved-card ds-template-card"><a class="ds-saved-cover" href="#design/${template.id}"><img src="${template.image}" alt="${esc(template.name)}" loading="lazy"></a><div><h2>${esc(template.name)}</h2><p>${cfg.shape==='round'?'圆屏':'方屏'} · ${cfg.features.length} 项内容</p><a class="primary" href="#design/${template.id}">使用底稿</a></div></article>`}).join('')}</div></section>
 <section id="ds-mine-panel" role="tabpanel" aria-labelledby="ds-mine-tab" ${initial==='mine'?'':'hidden'}><div class="ds-saved-grid">${entries.map(design=>{const item=pool.find(i=>i.id===design.config.activeId)||pool.find(i=>i.id===design.config.features[0]?.id);const shell=modelOptions.find(([id])=>id===design.config.shell)?.[1]||'口袋机';return`<article class="ds-saved-card"><a class="ds-saved-cover" href="#design/${encodeURIComponent(design.id)}"><img src="${imageFor(item)}" alt="${esc(design.name)}" loading="lazy"></a><div><h2>${esc(design.name)}</h2><p>${esc(shell)} · ${design.config.features.length} 项内容</p><small>${esc(new Date(design.updatedAt).toLocaleString('zh-CN',{timeZone:'Asia/Hong_Kong',dateStyle:'short',timeStyle:'short'}))}</small><a class="primary" href="#design/${encodeURIComponent(design.id)}">继续设计</a></div></article>`}).join('')}</div>${entries.length?'':'<div class="empty-state"><h2>还没有保存的设计</h2><a class="primary" href="#design/new">开始设计</a></div>'}</section></div>`;
 const tabs=[...root.querySelectorAll('[role="tab"]')];
 function select(tab){for(const item of tabs){const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;root.querySelector('#'+item.getAttribute('aria-controls')).hidden=!selected}}
 for(const tab of tabs){tab.onclick=()=>select(tab);tab.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(tabs.indexOf(tab)+1)%tabs.length];select(next);next.focus()}}
}
