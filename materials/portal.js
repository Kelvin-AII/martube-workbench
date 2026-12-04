import {mountKoiGallery} from './koi-gallery.js?v=koi1';
import {mountIdeaGallery} from './idea-gallery.js?v=toss3';
import {mountToolGallery} from './tool-gallery.js?v=tools1';
import {mountWebGallery} from './web-gallery.js?v=watch1';
import {mountMaterialCatalog} from './material-catalog.js?v=material-catalog1';
import {addToDesign,applyMaterialToDesign} from './design-actions.js?v=material-catalog1';
import {mountDesignStudio,mountDesignLibrary} from './design-studio.js?v=watch1';
import {renderClassicGallery} from './classic-gallery.js?v=tools1';
import {mountGameNavigation} from './game-navigation.js?v=koi1';
import {configureWorkbench,unmountWorkbench,getWorkbenchConfig,resolveLibraryItem} from './workbench.js?v=xiaomark1';
import {prototypeItems,pinguBallItems} from './prototype-library.js';
import {galleryHtml,bindPrototypeGallery,openPrototypePreview,closePrototypePreview} from './prototype-gallery.js?v=tools1';
import {favoriteIds,toggleStoredFavorite,subscribeFavorites} from './favorites.js';
import {configureSensory,openSensoryPreview,closeSensoryPreview,refreshSensoryFavorites,unmountSensory} from './sensory-ui.js?v=xiaomark1';
import {isTactile,updateTactile,tactilePointer,setGravity} from './tactile.js?v=xiaomark1';
import {groups as catalogGroups,categories,items} from './catalog.js?v=xiaomark1';
import {draw,newState,actions,interact,palettes} from './render.js?v=xiaomark1';
import {PocketAudio} from './audio.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={game:'M8 8h8c4 0 6 10 3 11-2 1-3-3-5-3h-4c-2 0-3 4-5 3C2 18 4 8 8 8ZM8 11v4m-2-2h4m6-1h.01M18 14h.01M10 8V5h4',music:'M9 18V6l12-3v12M9 8l12-3M9 18c0 4-6 4-6 1s6-4 6-1Zm12-3c0 4-6 4-6 1s6-4 6-1Z',face:'M6 9c-3-5 2-7 5-3 4-4 8-1 6 2 6 1 6 9 1 12H7C1 18 1 11 6 9ZM8 13h.01m7 0h.01M10 16q2 2 4 0',world:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM4 12h16M12 4c-5 5-5 11 0 16 5-5 5-11 0-16ZM5 7l3 3m11 5-3-1',touch:'M8 12V5a2 2 0 0 1 4 0v7m0-3a2 2 0 0 1 4 0v3m0-1a2 2 0 0 1 4 0v6c0 5-10 7-13 3l-4-6c-1-2 1-4 3-2l2 2M3 3l2 2m13-3-2 2',sound:'M4 10h4l5-5v14l-5-5H4Zm12-2c3 2 3 6 0 8m3-11c5 4 5 10 0 14',heart:'M12 20S1 14 3 7c2-5 7-3 9 0 3-4 9-4 10 1 1 6-10 12-10 12Z',spark:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7ZM20 2v4m-2-2h4',search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 5 6 6'};
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]||paths.spark}"/></svg>`;
const store={get(k,f){try{return JSON.parse(localStorage.getItem('martube-materials:'+k))??f}catch{return f}},set(k,v){try{localStorage.setItem('martube-materials:'+k,JSON.stringify(v));return true}catch{return false}}};
let favorites=new Set([...favoriteIds()].filter(resolveLibraryItem)),route='',selectedCategory='all',query='',current=null,previewTime=0,playing=true,speed=1,previewState={},options={},audioURL=null,photoURL=null,frame=0,last=0,toastTimer,sourceFocus=null;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,dialog=$('#preview-dialog'),canvas=$('#preview-canvas'),ctx=canvas.getContext('2d'),audio=$('#local-audio'),sound=new PocketAudio(audio);
let gameNavigation,designCleanup;
const defaultLyrics='把星星装进口袋\n让旋律陪你出发\n小小世界正在发光\n今天也有好事情';
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2300)}
function setSidebarCollapsed(collapsed,persist=true){
 const sidebar=$('#main-sidebar'),content=$('#sidebar-content'),button=$('#sidebar-toggle');
 document.body.classList.toggle('sidebar-collapsed',collapsed);
 if(collapsed&&content.contains(document.activeElement))button.focus();
 sidebar.hidden=false;sidebar.inert=false;
 content.hidden=collapsed;content.inert=collapsed;
 const label=collapsed?'展开导航':'收起导航';
 button.setAttribute('aria-expanded',String(!collapsed));
 button.setAttribute('aria-label',label);button.title=label;
 button.querySelector('span').textContent=label;
 if(persist)store.set('sidebar-collapsed',collapsed);
 syncGameViewport();
}
function category(id){return categories.find(c=>c.id===id)}
function favoriteChanged(){favorites=new Set([...favoriteIds()].filter(resolveLibraryItem));refreshSensoryFavorites();$$('[data-fav]').forEach(b=>{const yes=favorites.has(b.dataset.fav);b.setAttribute('aria-pressed',yes);b.textContent=yes?'★':'☆'});if(current){const yes=favorites.has(current.id);$('#preview-favorite').textContent=yes?'已收藏':'收藏';$('#preview-favorite').setAttribute('aria-pressed',yes)}}
function toggleFavorite(id){
 if(!toggleStoredFavorite(id)){toast('收藏保存失败，请检查浏览器存储空间');return}
 toast(favorites.has(id)?'已加入我的收藏':'已取消收藏');
}
function addAndOpenDevice(id,options){
 if(!addToDesign(id,options)){toast('加入失败，请检查浏览器存储空间');return false}
 location.hash='design';
 toast('已加入设计工作台');
 return true;
}
const previewHooks={isFavorite:id=>favorites.has(id),toggle:toggleFavorite,add:addAndOpenDevice};
function renderFunctions(){
 document.title='功能模块 · MarTUBE 马克图布';
 const entries=items.filter(item=>item.group==='functions').map(item=>({...item,image:item.image||'./assets/functions/'+item.id+'.webp?v=xiaomark1',description:item.description||category(item.category)?.description||''}));
 $('#content').innerHTML=`<section class="proto-library function-library" aria-label="功能模块"><h1 class="sr-only">功能模块</h1><div class="proto-grid">${galleryHtml(entries,previewHooks.isFavorite,{showFavorites:false})}</div></section>`;
 $('.function-library').onclick=event=>{const button=event.target.closest('[data-proto-open],[data-proto-add]');if(!button)return;if(button.dataset.protoOpen)openPreview(button.dataset.protoOpen);else addAndOpenDevice(button.dataset.protoAdd)};
}
function syncGameViewport(){
 const game=$('#games-workspace');if(!game)return;
 const available=Math.max(320,Math.floor(window.innerHeight-game.getBoundingClientRect().top-8));
 if(game.style.height!==available+'px')game.style.height=available+'px';
}
function bindGameViewport(){
 window.addEventListener('resize',syncGameViewport);
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(syncGameViewport);
  observer.observe($('.topbar'));observer.observe($('#group-nav'));
  window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }
}
function renderGames(){
 document.title='游戏交互库 · MarTUBE 马克图布 口袋玩具内容库';
 const [, , collection, itemId, childId]=route.split('/');
 if(collection==='functions'){renderFunctions();return}
 const gameHooks={...previewHooks,showFavorites:false};
 if(collection==='web')return mountWebGallery($('#content'),gameHooks,itemId);
 if(collection==='tool')return mountToolGallery($('#content'),gameHooks,itemId);
 if(collection==='koi')return mountKoiGallery($('#content'),gameHooks,itemId==='module'?childId:itemId);
 if(collection==='idea')return mountIdeaGallery($('#content'),gameHooks,itemId);
 if(['pixel','jiwa','pingu'].includes(collection)){
  const games=collection==='pingu'?[...pinguBallItems,...prototypeItems.filter(i=>i.source==='pingu')]:prototypeItems.filter(i=>i.source===collection);
  const title={pixel:'像素游戏',jiwa:'审美吉蛙游戏与功能',pingu:'Pingu 捏捏机玩法'}[collection];
  $('#content').innerHTML=`<section class="proto-library proto-games" aria-label="${title}">
   <h1 class="sr-only">${title}</h1><div class="proto-grid">${galleryHtml(games,previewHooks.isFavorite,{showFavorites:false})}</div></section>`;
  bindPrototypeGallery($('.proto-games'),games,gameHooks);
  if(itemId)openPrototypePreview(games.find(item=>item.typeId===itemId),gameHooks);
  return;
 }
 if(!collection){
  $('#content').innerHTML=`<section class="proto-library proto-games classic-library" aria-label="经典小游戏"><h1 class="sr-only">经典小游戏</h1><div id="classic-game-grid" class="proto-grid"></div></section>`;
  renderClassicGallery($('#classic-game-grid'),gameNavigation.getMatches(),previewHooks);
  return;
 }
 const requested=route.split('/')[2]||'',saved=(()=>{try{return JSON.parse(localStorage.getItem('pause-arcade:current'))||''}catch{return''}})();
 const id=/^[a-z0-9-]+$/.test(requested)?requested:/^[a-z0-9-]+$/.test(saved)?saved:'goldminer';
 $('#content').innerHTML=`<a class="classic-back" href="#library/games">← 全部经典小游戏</a><h1 class="sr-only">游戏交互库</h1><section class="games-section" aria-label="游戏体验区"><p id="games-loading" class="games-loading" role="status">正在打开游戏…</p><iframe id="games-workspace" class="games-workspace" title="300 款小游戏" src="./games.html?embed=1#play/${id}" allow="autoplay"></iframe></section>`;
 $('#games-workspace').addEventListener('load',()=>{$('#games-loading')?.setAttribute('hidden','');syncGameViewport()});
}
window.addEventListener('martube:game-filter',event=>renderClassicGallery($('#classic-game-grid'),event.detail,previewHooks));
function navigate(){
 designCleanup?.();designCleanup=null;
 unmountWorkbench();
 unmountSensory();
 closePrototypePreview();
 if(location.hash.startsWith('#play/'))history.replaceState({},'',location.pathname+location.search+'#library/games/'+location.hash.slice(6));
 if(/^#library\/(?:interaction(?:\/|$)|games\/relax(?:\/|$))/.test(location.hash))history.replaceState({},'',location.pathname+location.search+'#library/games');
 closePreview();route=location.hash.replace(/^#/,'');if(!route||route==='home'){route='library/games';history.replaceState({},'',location.pathname+location.search+'#'+route)}if(route==='studio'||route.startsWith('studio/')){const template={round:'template-martube-round',square:'template-martube-square',jiwa:'template-jiwa'}[route.split('/')[1]];route=template?'design/'+template:'design';history.replaceState({},'',location.pathname+location.search+'#'+route)}if(route==='favorites'){route='design';history.replaceState({},'',location.pathname+location.search+'#design')}selectedCategory='all';query='';
 if(['music','worlds','life','visual'].includes(route.split('/')[1])&&route.startsWith('library/')){route='library/games';history.replaceState({},'',location.pathname+location.search+'#'+route)}
 const isGames=route==='library/games'||route.startsWith('library/games/'),materialSection=['library/appearance','library/display'].includes(route)?route.split('/')[1]:null,isMaterials=isGames||!!materialSection;
 document.body.classList.toggle('games-view',isMaterials);
 document.body.classList.toggle('design-view',route==='design'||route.startsWith('design/'));
 document.body.classList.toggle('design-library-view',route==='designs');
 if(isMaterials){gameNavigation?.expand(true);gameNavigation?.sync(materialSection||route.split('/')[2])}
 document.body.classList.remove('workbench-view');
 $$('[data-nav]').forEach(a=>{const nav=a.dataset.nav,active=nav==='games'?isMaterials:nav==='design'?(route==='design'||route.startsWith('design/')):route.startsWith(nav);a.classList.toggle('active',active)});
 if(materialSection)designCleanup=mountMaterialCatalog($('#content'),materialSection,{apply:patch=>{if(!applyMaterialToDesign(patch)){toast('加入失败，请检查浏览器存储空间');return false}location.hash='design';toast('已应用到设计工作台');return true}});else if(route==='design'||route.startsWith('design/'))designCleanup=mountDesignStudio($('#content'),route.split('/')[1]||'',{toast,toggleFavorite,openPrototype:(item,add)=>openPrototypePreview(item,{...previewHooks,add,showFavorites:false}),openMaterial:openPreview,closeMaterial:()=>{closePreview();closeSensoryPreview()},closePrototype:closePrototypePreview});else if(route==='designs')mountDesignLibrary($('#content'));else if(isGames)designCleanup=renderGames();else{location.hash='library/games';return}
 window.scrollTo({top:0,behavior:'instant'});syncGameViewport();
}
window.addEventListener('message',event=>{
 const frame=$('#games-workspace'),data=event.data;
 if(!frame||event.origin!==location.origin||event.source!==frame.contentWindow||typeof data?.id!=='string')return;
 if(data.type==='martube:add-game'){
  if(resolveLibraryItem(data.id)?.kind==='game')addAndOpenDevice(data.id);
  return;
 }
 if(data.type!=='martube:game-selected'||!/^[a-z0-9-]+$/.test(data.id))return;
 gameNavigation?.sync(data.id);route='library/games/'+data.id;history.replaceState({},'',location.pathname+location.search+'#'+route);
});
function defaults(item){return{palette:isTactile(item)?['peach','mint','lilac'][item.variant]:'lilac',text:item.kind==='lyrics'?defaultLyrics:item.kind==='random'?["勇气\n松弛\n好奇\n好运","牛肉面\n寿司\n煎饺\n汉堡\n咖喱饭\n沙拉\n披萨\n三明治","散步十分钟\n画一颗星星\n听一首新歌"][item.variant]:'',date:'',timerSeconds:60,resolution:320,speed:1}}
function openPreview(id){const item=items.find(i=>i.id===id);if(!item)return;if(item.kind==='sensory'){openSensoryPreview(item);return}closeSensoryPreview();sourceFocus=document.activeElement;current=item;dialog.classList.toggle('functional-preview',item.group==='functions');$('#preview-favorite').hidden=item.group==='functions';const cfg=store.get('config:'+id,{});options={...defaults(item),...cfg};speed=Number(options.speed)||1;previewState={...newState(item),...store.get('state:'+id,{})};previewState.timerStarted=false;previewState.timerRunning=false;previewTime=0;playing=!reduced;dialog.classList.toggle('tactile-preview',isTactile(item));$('#touch-guide').hidden=!isTactile(item);$('#touch-guide').textContent=item.kind==='sand'?'在沙盘上拖动，或点击翻转，让沙粒换个方向。':item.kind==='random'?'点转盘或下方按钮，等小马克帮你选好。':item.kind==='fidget'&&item.variant===1?'轻点泡泡，或滑动指尖连续戳破。':'按住揉一揉，拖动拉一拉，松手软软地弹回来。';$('#gravity-enable').hidden=item.kind!=='sand'||typeof window.DeviceOrientationEvent==='undefined';$('#gravity-enable').setAttribute('aria-pressed','false');$('#gravity-enable').textContent='启用手机重力感应';$('#toy-announcement').textContent='';$('#toy-announcement').classList.toggle('sr-only',item.kind!=='functional');canvas.setAttribute('aria-label',item.name+'。'+$('#touch-guide').textContent);$('#palette').querySelectorAll('option').forEach(x=>x.textContent=(isTactile(item)?{lilac:'小马克蓝',mint:'奶油薄荷',peach:'蜜桃奶油',mono:'云朵灰'}:{lilac:'小马克蓝',mint:'薄荷绿',peach:'日落橙',mono:'黑白像素'})[x.value]);$('.timeline-label').hidden=isTactile(item);$('#preview-name').textContent=item.name;$('#preview-category').textContent=catalogGroups.find(g=>g.id===item.group).name+' / '+category(item.category).name;$('#preview-description').textContent=category(item.category).description;$('#resolution').value=options.resolution;canvas.width=canvas.height=Number(options.resolution);$('#palette').value=options.palette;$('#speed').value=speed;$('#speed-label').textContent=speed.toFixed(1)+'×';$('#custom-text').value=options.text;$('#memory-date').value=options.date;$('#timer-minutes').value=options.timerSeconds/60;$('#asset-note').value=store.get('note:'+id,'');$('#note-state').textContent='';$('#music-controls').hidden=item.group!=='music';$('#lyric-controls').hidden=item.kind!=='lyrics';$('#photo-controls').hidden=item.kind!=='memory'||item.variant===1;$('#date-controls').hidden=item.kind!=='memory'||item.variant!==1;$('#timer-controls').hidden=item.kind!=='tools'||item.variant===0;$('#text-controls').hidden=item.functionType==='woodfish'||!['lyrics','random','functional','mood','ritual','message','memory'].includes(item.kind);$('#text-label').textContent=item.kind==='lyrics'?'歌词 / 每行一句':['random','functional'].includes(item.kind)?'备选项 / 每行一个':'画面文字';$('#timeline').max=item.duration;$('#action-buttons').replaceChildren();for(const [index,label]of actions(item).entries()){const b=document.createElement('button');b.textContent=label;b.type='button';if(item.kind==='trigger'&&item.variant===2){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);playing=true;previewState.charging=true;previewState.chargeAt=previewTime;updatePlay()};const release=()=>{if(!previewState.charging)return;previewState.charging=false;perform(index)};b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;b.onkeydown=e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();playing=true;previewState.charging=true;previewState.chargeAt=previewTime;updatePlay()}};b.onkeyup=e=>{if(e.code==='Space'||e.code==='Enter')release()}}else b.onclick=()=>perform(index);$('#action-buttons').append(b)}favoriteChanged();updatePlay();sound.cleanup();sound.enabled=false;audio.muted=true;$('#preview-sound').textContent='开启声音';$('#preview-sound').setAttribute('aria-pressed','false');dialog.showModal();dialog.scrollTop=0;drawPreview()}
function updatePlay(){$('#preview-play').textContent=playing?'暂停':'播放';$('#preview-play').setAttribute('aria-pressed',String(playing))}
function persistConfig(){if(current){const {photo,...config}=options;store.set('config:'+current.id,{...config,speed})}}
function persistState(){if(current&&['growth','ecology','drawing'].includes(current.kind))store.set('state:'+current.id,{level:previewState.level,points:previewState.points,colorIndex:previewState.colorIndex})}
function perform(index=0){if(!current)return;playing=true;if(['transition','theater','ritual','message'].includes(current.kind))previewTime=0;interact(current,previewState,previewTime,index,options);if(current.kind==='sound')sound.playEffect(current.variant,index).then(()=>{updateSoundButton();toast(current.variant===2?(sound.noiseMode?'正在播放合成环境声':'已停止环境声'):'正在播放合成音效')}).catch(audioError);else if(sound.enabled)void sound.tone(440+index*100).catch(audioError);if(current.kind==='random')$('#toy-announcement').textContent='小转盘正在帮你选择…';if(current.kind==='functional')$('#toy-announcement').textContent=current.functionType==='woodfish'?'累计 '+previewState.count+' 次':previewState.result||'';persistState();updatePlay();drawPreview()}
function closePreview(){if(!current)return;stopGravity();sound.cleanup();if(audioURL){URL.revokeObjectURL(audioURL);audioURL=null}if(photoURL){URL.revokeObjectURL(photoURL);photoURL=null}audio.removeAttribute('src');audio.load();audio.hidden=true;$('#audio-status').textContent='未选择音乐：使用演示节拍。文件仅在本机播放。';$('#audio-upload').value='';$('#photo-upload').value='';if(dialog.open)dialog.close();persistConfig();persistState();current=null;if(sourceFocus?.isConnected)sourceFocus.focus()}
function updateSoundButton(){$('#preview-sound').textContent=sound.enabled?'关闭声音':'开启声音';$('#preview-sound').setAttribute('aria-pressed',String(sound.enabled))}
function audioError(error){console.warn('Audio unavailable',error.message);toast('音频暂未启用，请点击播放按钮重试')}
function drawPreview(){if(!current)return;const samples=sound.sample(),withAudio=audioURL&&Number.isFinite(audio.duration),time=withAudio?audio.currentTime:previewTime,displayTime=withAudio?time:previewTime%current.duration;draw(ctx,current,previewTime,previewState,{...options,...samples,audioTime:withAudio?time:undefined});$('#timeline').max=withAudio?audio.duration:current.duration;$('#timeline').value=displayTime;$('#time-label').textContent=`${formatTime(displayTime)} / ${formatTime(withAudio?audio.duration:current.duration)}`}
let gravityListening=false;
function gravityReading(e){if(current?.kind!=='sand'||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,a=(window.screen.orientation?.angle||0)*Math.PI/180,x=Math.cos(b)*Math.sin(g),y=Math.sin(b);setGravity(previewState,x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a));}
function stopGravity(){window.removeEventListener('deviceorientation',gravityReading);gravityListening=false;$('#gravity-enable').setAttribute('aria-pressed','false');$('#gravity-enable').textContent='启用手机重力感应';}
async function enableGravity(){if(gravityListening){stopGravity();return}const itemAtRequest=current;try{const permission=window.DeviceOrientationEvent?.requestPermission;if(permission&&await permission.call(window.DeviceOrientationEvent)!=='granted'){toast('可继续在沙盘上拖动改变流向');return}if(current!==itemAtRequest||current?.kind!=='sand'||!dialog.open)return;window.addEventListener('deviceorientation',gravityReading);gravityListening=true;playing=true;updatePlay();$('#gravity-enable').setAttribute('aria-pressed','true');$('#gravity-enable').textContent='关闭手机重力感应';toast('轻轻倾斜手机；也可以拖动沙盘')}catch{toast('可继续在沙盘上拖动改变流向')}}
function formatTime(sec){return`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(Math.floor(sec%60)).padStart(2,'0')}`}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function downloadJSON(data,name){downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),name)}
function bind(){setSidebarCollapsed(store.get('sidebar-collapsed',false)===true,false);$('#sidebar-toggle').onclick=()=>setSidebarCollapsed(!$('#sidebar-content').hidden);gameNavigation=mountGameNavigation($('#group-nav'));$('#preview-close').onclick=closePreview;dialog.addEventListener('cancel',e=>{e.preventDefault();closePreview()});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePreview()}});$('#preview-play').onclick=()=>{playing=!playing;if(audioURL){if(playing)audio.play().catch(audioError);else audio.pause()}if(!playing)sound.stopNoise();updatePlay()};$('#preview-restart').onclick=()=>{previewTime=0;previewState=newState(current);if(audioURL)audio.currentTime=0;playing=true;updatePlay();drawPreview()};$('#preview-sound').onclick=()=>sound.setEnabled(!sound.enabled).then(updateSoundButton).catch(audioError); $('#preview-favorite').onclick=()=>current&&toggleFavorite(current.id);$('#preview-add-device').onclick=()=>{if(!current)return;const {photo,...settings}=options;addAndOpenDevice(current.id,settings)};$('#resolution').onchange=e=>{options.resolution=Number(e.target.value);canvas.width=canvas.height=options.resolution;persistConfig();drawPreview()};$('#palette').onchange=e=>{options.palette=e.target.value;persistConfig();drawPreview()};$('#speed').oninput=e=>{speed=Number(e.target.value);options.speed=speed;$('#speed-label').textContent=speed.toFixed(1)+'×';if(audioURL)audio.playbackRate=speed;persistConfig()};$('#custom-text').oninput=e=>{options.text=e.target.value;if(current?.kind==='random'){previewState.toy.phase='idle';previewState.toy.result='';previewState.toy.angle=0;previewState.result='';$('#toy-announcement').textContent='备选项已更新';}persistConfig();drawPreview()};$('#memory-date').onchange=e=>{options.date=e.target.value;persistConfig();drawPreview()};$('#timer-minutes').onchange=e=>{options.timerSeconds=Math.max(6,Math.min(10800,(Number(e.target.value)||1)*60));e.target.value=options.timerSeconds/60;previewState.timerElapsed=0;previewState.timerStarted=false;previewState.timerRunning=false;persistConfig();drawPreview()};$('#asset-note').oninput=e=>{if(current){const saved=store.set('note:'+current.id,e.target.value);$('#note-state').textContent=saved?'已保存到本机':'保存失败，请复制备份'}};$('#timeline').oninput=e=>{if(audioURL)audio.currentTime=Number(e.target.value);else previewTime=Number(e.target.value);delete previewState.at;drawPreview()};$('#lrc-upload').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>256000){toast('歌词文件过大，请选择 256 KB 以内的 LRC');return}const content=await file.text();options.text=content;$('#custom-text').value=content;persistConfig();drawPreview();toast('已导入歌词，时间戳会跟随音乐播放')};$('#audio-upload').onchange=e=>{const file=e.target.files[0];if(!file)return;sound.cleanup();if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(file);audio.src=audioURL;audio.hidden=false;audio.playbackRate=speed;$('#audio-status').textContent=`${file.name} · 文件仅在本机播放`;playing=false;updatePlay()};audio.onplay=()=>{playing=true;void sound.setEnabled(true).then(updateSoundButton).catch(audioError);updatePlay()};audio.onpause=()=>{if(audioURL){playing=false;updatePlay()}};audio.onerror=()=>{if(audioURL)toast('浏览器无法播放此音频，请换一个音频文件')};$('#photo-upload').onchange=e=>{const file=e.target.files[0];if(!file)return;if(file.size>20*1024*1024){toast('请选用 20 MB 以内的照片');return}if(photoURL)URL.revokeObjectURL(photoURL);photoURL=URL.createObjectURL(file);const image=new Image();image.onload=()=>{options.photo=image;drawPreview();toast('照片已加入本机预览')};image.onerror=()=>toast('照片无法读取，请换一张图片');image.src=photoURL};$('#export-png').onclick=()=>canvas.toBlob(blob=>{if(blob)downloadBlob(blob,'martube-'+current.id+'.png')});$('#export-config').onclick=()=>{const{photo,...config}=options;downloadJSON({schemaVersion:1,type:'martube-material',item:current.id,category:current.category,...config,speed},'martube-'+current.id+'.json')};$('#gravity-enable').onclick=enableGravity;canvas.onkeydown=e=>{if(!current||!isTactile(current)||!['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;e.preventDefault();if(e.repeat)return;if(current.kind==='sand'&&e.code.startsWith('Arrow')){playing=true;setGravity(previewState,{ArrowLeft:-1,ArrowRight:1}[e.code]||0,{ArrowUp:-1,ArrowDown:1}[e.code]||0);updatePlay();}else perform(0);drawPreview()};let drawing=false;const point=e=>{if(!current)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*320;if(isTactile(current)){playing=true;updatePlay();if(current.kind==='random'){if(e.type!=='pointermove')perform(0)}else tactilePointer(current,previewState,e.type==='pointermove'?'move':'down',x,y);drawPreview();return}if(current.kind==='drawing'){const gx=Math.floor((x-24)/17),gy=Math.floor((y-23)/15.5);if(gx>=0&&gx<16&&gy>=0&&gy<16){const color=[palettes[options.palette].muted,palettes[options.palette].accent,palettes[options.palette].second][previewState.colorIndex||0];previewState.points=previewState.points.filter(p=>p.x!==gx||p.y!==gy);previewState.points.push({x:gx,y:gy,color});persistState()}}else if(current.kind==='fidget'&&current.variant===1){for(let i=0;i<16;i++)if(Math.hypot(x-(61+i%4*66),y-(53+Math.floor(i/4)*59))<25&&!previewState.popped.includes(i)){previewState.popped.push(i);if(sound.enabled)void sound.tone(700+i*40).catch(audioError)}}else perform(0);drawPreview()};canvas.onpointerdown=e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);drawing=true;point(e)};canvas.onpointermove=e=>{if(drawing&&(current?.kind==='drawing'||(isTactile(current)&&current.kind!=='random')))point(e)};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drawing=false;if(current&&isTactile(current)){tactilePointer(current,previewState,'up');drawPreview()}};window.addEventListener('hashchange',navigate);window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);sound.cleanup()});window.addEventListener('storage',e=>{if(e.key==='martube-materials:sidebar-collapsed'){setSidebarCollapsed(store.get('sidebar-collapsed',false)===true,false);return}});document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){if(current&&isTactile(current))tactilePointer(current,previewState,'up');stopGravity();sound.cleanup();if(current){playing=false;updatePlay()}}});favoriteChanged()}
function tick(now){const dt=last?Math.min((now-last)/1000,.1):0;last=now;if(!document.hidden){if(current&&dialog.open){if(playing){previewTime+=dt*speed;if(isTactile(current)){const before=previewState.toy.phase;updateTactile(current,previewState,dt*speed,options);if(before==='spinning'&&previewState.toy.phase==='result'){$('#toy-announcement').textContent='选好了：'+previewState.result;toast('选好了：'+previewState.result);if(sound.enabled)void sound.tone(660,.18).catch(audioError)}}if(previewState.timerRunning){previewState.timerElapsed+=dt;if(previewState.timerElapsed>=options.timerSeconds&&!previewState.notified){previewState.timerRunning=false;previewState.notified=true;toast(current.variant===1?'专注时间完成，休息一下吧':'喝水时间到了');if(sound.enabled)void sound.tone(880,.4).catch(audioError)}}}drawPreview()}}frame=requestAnimationFrame(tick)}
configureWorkbench({toast,openMaterial:openPreview,openPrototype:item=>openPrototypePreview(item,{...previewHooks,showFavorites:false})});
subscribeFavorites(favoriteChanged);
window.addEventListener('pageshow',event=>{if(event.persisted){last=0;frame=requestAnimationFrame(tick)}});
configureSensory({toast,addToDevice:addAndOpenDevice,deviceCount:()=>getWorkbenchConfig().features.length,isFavorite:id=>favorites.has(id),toggleFavorite,openLegacy:openPreview,closeLegacy:closePreview,categoryName:id=>category(id)?.name});
bind();bindGameViewport();navigate();frame=requestAnimationFrame(tick);
