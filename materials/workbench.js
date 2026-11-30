import {items,recipes} from './catalog.js';
import {prototypeItems,pinguBallItems,isGameItem,isFrameItem,prototypeFrameUrl} from './prototype-library.js';
import {modelOptions as shells,featuredModels,preferredShape} from './device-models.js';
import {pinguItem,pinguMaterials,pinguMaterial,createPinguPlayer} from './pingu/player.js';
import {gameItems} from './game-index.js';
import {draw,newState,actions,interact,palettes} from './render.js';
import {isTactile,updateTactile,tactilePointer} from './tactile.js';
import {createSensoryState,configFor,drawSensory,stepSensory,sensoryPointer,sensoryAction,setSensoryGravity} from './sensory-engine.js';
import {favoriteIds,normalizeLibraryId,setFavorite,subscribeFavorites} from './favorites.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='martube-materials:device-workbench',allItems=new Map([...items,...gameItems,...pinguBallItems,...prototypeItems].map(i=>[i.id,i]));
export const resolveLibraryItem=id=>allItems.get(normalizeLibraryId(id));
let hooks={},active=null,favoritePageCleanup=null;
export function configureWorkbench(value){hooks=value}
const load=(key,f)=>{try{return JSON.parse(localStorage.getItem(key))??f}catch{return f}};
const blank=()=>({schemaVersion:3,title:'我的口袋玩具',shell:'pocket',shape:'square',palette:'lilac',background:'plain',textPosition:'none',text:'今天也有好事情',decoration:'none',sound:false,features:[],activeId:null});
const shapes=[['square','方屏'],['round','圆屏'],['wide','横长屏'],['tall','竖长屏']];
const savedOptions=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
export function getWorkbenchConfig(){
 const stored=load(KEY,null),cfg={...blank(),...savedOptions(stored)};
 let features=cfg.features;
 if(!stored){
  const old=savedOptions(load('martube-materials:studio',{}));
  cfg.palette=old.palette||cfg.palette;
  cfg.background=old.background||cfg.background;
  cfg.text=old.text||cfg.text;
  const plan=load('martube-materials:sensory-plan',[]);
  features=Array.isArray(plan)?plan.map(f=>({id:f?.item,options:f?.options})):[];
 }
 const entries=new Map();
 for(const feature of Array.isArray(features)?features:[]){
  const item=resolveLibraryItem(feature?.id);
  if(item&&!entries.has(item.id))entries.set(item.id,{id:item.id,options:savedOptions(feature.options)});
 }
 cfg.features=[...entries.values()];
 if(!shells.some(([id])=>id===cfg.shell))cfg.shell='pocket';
 if(!shapes.some(([id])=>id===cfg.shape))cfg.shape='square';
 if(!Object.hasOwn(palettes,cfg.palette))cfg.palette='lilac';
 if(!['plain','stars','rain','sunset'].includes(cfg.background))cfg.background='plain';
 if(!['none','bottom','center'].includes(cfg.textPosition))cfg.textPosition='none';
 if(!['none','stars','rhythm'].includes(cfg.decoration))cfg.decoration='none';
 if(typeof cfg.text!=='string')cfg.text=blank().text;
 if(typeof cfg.title!=='string')cfg.title=blank().title;
 cfg.sound=cfg.sound===true;
 const activeId=normalizeLibraryId(cfg.activeId);
 cfg.activeId=entries.has(activeId)?activeId:cfg.features[0]?.id||null;
 return cfg;
}
function saveConfig(cfg){try{localStorage.setItem(KEY,JSON.stringify(cfg));return true}catch{return false}}
export function addWorkbenchFeature(id,options){
 const item=resolveLibraryItem(id);
 if(!item)return false;
 const cfg=active?.cfg||getWorkbenchConfig();
 const existing=cfg.features.find(f=>f.id===item.id);
 const entry={
  id:item.id,
  options:options?{...options}:existing?.options||savedOptions(load('martube-materials:'+(item.kind==='sensory'?'sensory-config:':'config:')+item.id,{}))
 };
 const features=existing?cfg.features.map(f=>f===existing?entry:f):[...cfg.features,entry];
 const update={...cfg,features,activeId:item.id};
 if(!saveConfig(update))return false;
 if(active){
  Object.assign(cfg,update);
  active.show(item.id);
  active.favorites();
 }
 return true;
}
const kindLabel=i=>i.source==='pixel'?'像素游戏':i.source==='jiwa'?'吉蛙游戏':isGameItem(i)?'游戏':i.kind==='pingu'?'3D 捏捏球':i.group==='interaction'?'解压互动':i.group==='music'?'音乐与歌词':'动态素材';
function favoriteEntries(){return [...favoriteIds()].map(resolveLibraryItem).filter(Boolean)}
function thumb(cv,item){const c=cv.getContext('2d');if(item.image){
 c.fillStyle=item.source==='pixel'?'#332b49':'#eee9e5';c.fillRect(0,0,320,320);
 const image=new Image();
 image.onload=()=>{
  const scale=Math.min(320/image.width,320/image.height);
  const w=image.width*scale,h=image.height*scale;
  c.imageSmoothingEnabled=item.source!=='pixel';
  c.drawImage(image,(320-w)/2,(320-h)/2,w,h);
 };
 image.src=item.image;
 return;
 }if(item.kind==='game'){c.fillStyle='#e3ead7';c.fillRect(0,0,320,320);c.fillStyle='#bcc9a5';c.beginPath();c.roundRect(54,75,212,152,30);c.fill();c.fillStyle='#728364';c.fillRect(92,122,18,58);c.fillRect(72,143,58,18);for(const [x,y]of [[212,137],[191,164]]){c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill()}c.font='500 17px "PingFang SC",sans-serif';c.textAlign='center';c.fillText(item.controls.length+' 键操作',160,264);return}draw(c,item,1.7,newState(item),{palette:['peach','mint','lilac'][item.variant||0]});}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function unmountWorkbench(){if(!active)return;active.destroy();active=null;}
export function unmountFavoriteLibrary(){favoritePageCleanup?.();favoritePageCleanup=null;}
export function mountFavoriteLibrary(root){unmountFavoriteLibrary();const controller=new AbortController(),signal=controller.signal;let filter='all',query='';document.title='我的收藏 · MarTUBE';root.innerHTML=`<div class="page-intro"><div><span class="eyebrow">YOUR POCKET COLLECTION</span><h1>我的收藏</h1><p>游戏、解压互动和动效都放在这里。点「＋」就能装进设备工作台。</p></div><a class="secondary" href="#studio">打开硬件工作台</a></div><div class="wb-favorite-tools"><div class="wb-filter" role="group" aria-label="收藏分类">${[['all','全部收藏'],['game','游戏'],['interaction','解压互动'],['effect','其他动效']].map(([id,n])=>`<button type="button" data-favorite-filter="${id}" aria-pressed="${id==='all'}">${n}</button>`).join('')}</div><input id="unified-favorite-search" type="search" placeholder="搜索我的收藏" aria-label="搜索我的收藏"></div><p id="unified-favorite-count" class="wb-muted" role="status"></p><div id="unified-favorite-grid" class="item-grid"></div><div id="unified-favorite-empty" class="empty-state" hidden><h2>这里还没有匹配的收藏</h2><p>在游戏或素材预览中点击星星，再回来添加到设备。</p><a class="primary" href="#library/games">去游戏库挑选</a><a class="secondary" href="#library/interaction">去解压库挑选</a></div>`;
 function render(){const all=favoriteEntries(),list=all.filter(i=>(filter==='all'||filter==='game'&&isGameItem(i)||filter==='interaction'&&i.group==='interaction'||filter==='effect'&&!isGameItem(i)&&i.group!=='interaction')&&i.name.toLowerCase().includes(query.toLowerCase()));$('#unified-favorite-count',root).textContent=`共 ${all.length} 项收藏 · 当前显示 ${list.length} 项`;$('#unified-favorite-empty',root).hidden=!!list.length;$('#unified-favorite-grid',root).innerHTML=list.map(i=>`<article class="asset-card wb-collection-card"><button class="asset-open" data-unified-open="${i.id}" aria-label="试玩${esc(i.name)}"><div class="thumb"><canvas width="320" height="320" data-unified-thumb="${i.id}" aria-hidden="true"></canvas><span class="play-badge">${kindLabel(i)}</span></div><div class="asset-copy"><span class="asset-category">${kindLabel(i)}</span><h3>${esc(i.name)}</h3><p>${esc((i.description||'').slice(0,65))}</p></div></button><div class="wb-collection-actions"><button class="primary" data-add-device="${i.id}">＋ 加入工作台</button><button class="secondary" data-remove-favorite="${i.id}" aria-label="取消收藏${esc(i.name)}">★ 已收藏</button></div></article>`).join('');for(const cv of $$('[data-unified-thumb]',root))thumb(cv,resolveLibraryItem(cv.dataset.unifiedThumb));}
 root.addEventListener('click',e=>{const f=e.target.closest('[data-favorite-filter]');if(f){filter=f.dataset.favoriteFilter;$$('[data-favorite-filter]',root).forEach(b=>b.setAttribute('aria-pressed',String(b===f)));render()}const add=e.target.closest('[data-add-device]');if(add){if(addWorkbenchFeature(add.dataset.addDevice)){location.hash='studio';hooks.toast?.('已加入设备工作台')}else hooks.toast?.('保存失败，请检查浏览器存储空间')}const remove=e.target.closest('[data-remove-favorite]');if(remove)setFavorite(remove.dataset.removeFavorite,false);const open=e.target.closest('[data-unified-open]');if(open){const item=resolveLibraryItem(open.dataset.unifiedOpen);if(item.kind==='game')location.hash='library/games/'+item.gameId;else if(item.kind==='pingu'||item.kind==='prototype')hooks.openPrototype?.(item);else hooks.openMaterial?.(item.id)}},{signal});$('#unified-favorite-search',root).addEventListener('input',e=>{query=e.target.value;render()},{signal});const unsubscribe=subscribeFavorites(render);favoritePageCleanup=()=>{controller.abort();unsubscribe()};render();}
const pick=(key,label,entries,current)=>`<fieldset class="wb-option-group"><legend>${label}</legend><div class="wb-choice-row">${entries.map(([v,n])=>`<button type="button" data-wb-option="${key}" data-value="${v}" aria-pressed="${v===String(current)}">${n}</button>`).join('')}</div></fieldset>`;
const sizes={square:[320,320],round:[320,320],wide:[480,270],tall:[240,400]};
const presets={
 pingu:{features:[pinguItem.id,'pingu:wallpaper','pingu:sand','pingu:food'],shell:'pingu-round',shape:'round',palette:'lilac'},
 round:{features:['pingu:wallpaper','pingu:sand',pinguItem.id],shell:'martube-round',shape:'round',palette:'peach'},
 square:{features:['pixel:cargo','pixel:warehouse','pixel:pulse'],shell:'martube-square',shape:'square',palette:'lilac'},
 jiwa:{features:['jiwa:room','jiwa:drink','jiwa:pond','jiwa:shop','jiwa:feed'],shell:'jiwa',shape:'square',palette:'mint'},
 calm:{features:['clean-0','random-1','snow-0'],shell:'pebble',palette:'mint'},
 pet:{features:['spectrum-0','lyrics-0'],shell:'pocket',palette:'lilac'},
 world:{features:['scene-0','ecology-0'],shell:'apple',palette:'mint'},
 friend:{features:['mood-0','random-0'],shell:'pebble',palette:'peach'},
 gift:{features:['memory-1','message-0'],shell:'apple',palette:'peach'},
 show:{features:['stage-1','game:snake'],shell:'console',palette:'lilac'},
 games:{features:['game:snake','game:goldminer','game:dino'],shell:'console',shape:'wide',palette:'mint'}
};
export const recipeOptions=[
 ['round','MarTUBE 圆形主机'],['square','MarTUBE 像素方形主机'],['jiwa','吉蛙口袋游戏机'],['pingu','Pingu 捏捏机'],['games','轻游戏掌机'],...recipes.map(r=>[r.id,r.name])
];
const selectOptions=(entries,current)=>entries.map(([id,name])=>`<option value="${id}" ${id===current?'selected':''}>${esc(name)}</option>`).join('');
function configureRecipe(cfg,id){
 if(!Object.hasOwn(presets,id))return null;
 const {features:ids,...options}=presets[id];
 const items=ids.filter(resolveLibraryItem);
 const {palette,shell,shape=cfg.shape}=options;
 return {...cfg,shell,shape,palette,features:[
  ...cfg.features,...items.filter(id=>!cfg.features.some(f=>f.id===id)).map(id=>({id,options:{}}))
 ],activeId:items[0]||cfg.activeId};
}
export function applyWorkbenchRecipe(id){
 const next=configureRecipe(getWorkbenchConfig(),id);
 return next&&saveConfig(next);
}
export function mountWorkbench(root,requested=''){unmountWorkbench();unmountFavoriteLibrary();const controller=new AbortController(),signal=controller.signal;
 const initial=getWorkbenchConfig();
 const cfg=load(KEY,null)?initial:configureRecipe(initial,requested)||initial;
 const owner={cfg,controller,states:new Map(),frame:0,last:0,powered:true,paused:false,menu:!cfg.features.length,cursor:{x:160,y:160},held:new Set(),current:null,gameReady:false,gameFrame:null};active=owner;document.title='硬件工作台 · MarTUBE';
 root.innerHTML=`<div class="page-intro wb-heading"><div><h1>硬件工作台</h1><p>挑选设备外壳和屏幕，从收藏夹添加功能，即可在机身上试玩。</p></div><span class="wb-save-state" id="wb-save-state" role="status">方案保存在当前浏览器</span></div><div class="wb-layout"><section class="wb-main"><section class="wb-model-picker" aria-labelledby="wb-model-heading">
 <h2 id="wb-model-heading">机型</h2>
 <div class="wb-model-grid">${featuredModels.map(model=>`<button type="button" class="wb-model-card" data-wb-model="${model.id}" aria-pressed="${cfg.shell===model.id}">
 <span class="wb-model-art" data-model-art="${model.id}"><img src="${model.asset}" alt="" draggable="false"></span>
 <span class="wb-model-copy"><strong>${esc(model.name)}</strong><small>${esc(model.form)}</small></span>
 </button>`).join('')}</div></section><div class="wb-template-bar"><label>设备外壳<select id="wb-shell">${selectOptions(shells,cfg.shell)}</select></label><label>屏幕形状<select id="wb-shape">${selectOptions(shapes,cfg.shape)}</select></label><div class="wb-recipe-control"><label>组合配方<select id="wb-starter"><option value="">选择配方</option>${selectOptions(recipeOptions,requested)}</select></label><button id="wb-apply-recipe" class="wb-small-button" type="button" ${recipeOptions.some(([id])=>id===requested)?'':'disabled'}>应用</button></div></div><div class="wb-function-editor"><div class="wb-feature-head"><h2>设备中的功能 <span id="wb-feature-count"></span></h2><button id="wb-add-focus" class="wb-small-button">＋ 添加功能</button></div><div id="wb-features" class="wb-feature-strip" aria-label="设备功能列表"></div></div><div class="wb-device-stage"><div class="wb-device" id="wb-device" data-shell="${cfg.shell}"><span class="wb-leaf" aria-hidden="true"></span><span class="wb-speaker" aria-hidden="true"></span><div class="wb-device-face"><img class="wb-frog-art" src="./prototypes/jiwa/assets/shell.png" alt="" aria-hidden="true"><div class="wb-device-screen" id="wb-screen" data-shape="${cfg.shape}"><div class="wb-view" id="wb-view"><canvas id="wb-content-canvas" width="320" height="320" tabindex="0" aria-label="设备屏幕，可触摸或使用机身按钮"></canvas><div id="wb-game-slot" hidden></div><div id="wb-pingu-slot" hidden></div><canvas id="wb-overlay-canvas" width="320" height="320" aria-hidden="true"></canvas><div id="wb-device-menu" class="wb-device-menu" hidden></div><div id="wb-power-cover" class="wb-power-cover" hidden><span>✳</span><p>屏幕已关闭</p></div></div></div><div id="wb-hardware-inputs" class="wb-hardware-inputs" role="group" aria-label="机身控制按钮"></div></div><div class="wb-system-buttons"><button id="wb-mode" class="wb-system-key" title="切换到下一个功能">切换</button><button id="wb-home" class="wb-system-key" title="打开功能菜单">菜单</button><button id="wb-power" class="wb-system-key" aria-pressed="true" title="开关设备屏幕">开关</button></div><span class="wb-device-brand" id="wb-device-brand">MarTUBE</span></div><div class="wb-playing-caption"><strong id="wb-active-name"></strong><span id="wb-control-guide"></span></div><p class="wb-live" id="wb-live" role="status" aria-live="polite"></p><div class="wb-preview-tools"><button id="wb-restart">重新开始</button><button id="wb-pause" aria-pressed="false">暂停</button><button id="wb-export">导出设备方案</button><button id="wb-png">保存屏幕画面</button><a id="wb-model-reference" target="_blank" rel="noopener noreferrer" hidden>查看原机设计 ↗</a></div></div><section class="wb-options"><div class="wb-options-title"><h2>画面与手感</h2></div>${pick('palette','整体配色',[['lilac','软糖紫'],['mint','薄荷绿'],['peach','蜜桃橙'],['mono','云朵灰']],cfg.palette)}${pick('background','设备菜单背景',[['plain','纯色'],['stars','星空'],['rain','雨天窗边'],['sunset','海边日落']],cfg.background)}${pick('decoration','屏幕装饰',[['none','无装饰'],['stars','小星光'],['rhythm','节拍音柱']],cfg.decoration)}${pick('textPosition','画面文字',[['none','不显示'],['bottom','放在底部'],['center','放在中央']],cfg.textPosition)}${pick('sound','游戏声音',[['false','关闭'],['true','开启']],cfg.sound)}<label class="wb-text-field" id="wb-pingu-setting" hidden>捏捏球款式<select id="wb-pingu-material">${selectOptions(pinguMaterials.map(m=>[m.id,m.name]))}</select></label><div id="wb-feel-setting" hidden><label>当前素材手感<select id="wb-feel"></select></label></div><label class="wb-text-field">设备方案名称<input id="wb-title" maxlength="80" value="${esc(cfg.title)}"></label><label class="wb-text-field" id="wb-text-field">画面中的文字 / 每行一句<textarea id="wb-text" rows="3" maxlength="1000">${esc(cfg.text)}</textarea></label><button class="primary" id="wb-save">保存设备方案</button></section></section><aside class="wb-favorite-panel" aria-labelledby="wb-favorite-title"><div class="wb-favorite-panel-heading"><div><h2 id="wb-favorite-title">收藏夹 <span id="wb-favorite-count"></span></h2></div><a href="#favorites">全部收藏</a></div><p>点击「＋」，将游戏或效果加入设备。</p><input id="wb-favorite-search" type="search" placeholder="搜索收藏的游戏或效果" aria-label="搜索工作台收藏夹"><div class="wb-filter" role="group" aria-label="工作台收藏分类"><button data-wb-favorite-filter="all" aria-pressed="true">全部</button><button data-wb-favorite-filter="game" aria-pressed="false">游戏</button><button data-wb-favorite-filter="effect" aria-pressed="false">素材与效果</button></div><div id="wb-favorite-list" class="wb-favorite-list"></div><div id="wb-favorite-empty" class="wb-favorite-empty" hidden><span>☆</span><p>先把喜欢的游戏或效果收藏起来。</p><a href="#library/games">去挑选游戏</a><a href="#library/interaction">去挑选解压互动</a></div></aside></div>`;
 const pinguSlot=$('#wb-pingu-slot',root);
 const cv=$('#wb-content-canvas',root),context=cv.getContext('2d'),overlay=$('#wb-overlay-canvas',root),oc=overlay.getContext('2d'),screen=$('#wb-screen',root),off=document.createElement('canvas');off.width=off.height=320;const sourceCtx=off.getContext('2d');let favoriteFilter='all',query='';
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal});const status=message=>{$('#wb-live',root).textContent=message};const persist=()=>{$('#wb-save-state',root).textContent=saveConfig(cfg)?'已自动保存':'保存失败，请导出方案备份'};
 function entry(){return cfg.features.find(f=>f.id===cfg.activeId)}
 function send(command,data={}){owner.gameFrame?.contentWindow?.postMessage({type:'martube:device-command',command,...data},location.origin)}
 function releaseAll(){for(const key of [...owner.held])input(key,false);owner.held.clear();if(owner.current?.kind==='sensory')sensoryPointer(owner.current,owner.state,'up',owner.cursor.x,owner.cursor.y,owner.options);else if(isTactile(owner.current))tactilePointer(owner.current,owner.state,'up');send('release-all')}
 function applyShape(){const [w,h]=sizes[cfg.shape];cv.width=overlay.width=w;cv.height=overlay.height=h;screen.dataset.shape=cfg.shape;$('#wb-device',root).dataset.shell=cfg.shell;$('#wb-shell',root).value=cfg.shell;$('#wb-shape',root).value=cfg.shape;$('#wb-device-brand',root).textContent=cfg.shell.startsWith('pingu-')?'Pingu':cfg.shell==='jiwa'?'JIWA POCKET':'MarTUBE';
  const ref=$('#wb-model-reference',root),model=featuredModels.find(item=>item.id===cfg.shell);
  ref.hidden=!model&&!cfg.shell.startsWith('pingu-');
  if(model)ref.href=model.id==='jiwa'?'./prototypes/jiwa/index.html':model.asset;
  else if(!ref.hidden)ref.href='./prototypes/pingu/index.html?case='+(cfg.shell==='pingu-round'?'round':'classic');
  for(const button of $$('[data-wb-model]',root))button.setAttribute('aria-pressed',String(button.dataset.wbModel===cfg.shell));$('#wb-device',root).dataset.palette=cfg.palette;screen.style.background=palettes[cfg.palette].bg;$('#wb-view',root).style.background=palettes[cfg.palette].bg;$('#wb-text-field',root).hidden=cfg.textPosition==='none';}
 function options(){const i=owner.current,f=entry();if(!i)return;owner.options=i.kind==='pingu'?{material:pinguMaterial(f.options.material||i.material).id}:i.kind==='sensory'?configFor(i,f.options):{timerSeconds:60,date:'',palette:cfg.palette,text:i.kind==='random'?f.options?.text||load('martube-materials:config:'+i.id,{})?.text||'':i.kind==='lyrics'?cfg.text||'把星星装进口袋\n让旋律陪你出发':f.options?.text||'',...f.options,palette:cfg.palette};}
 function featureList(){const n=cfg.features.length;$('#wb-feature-count',root).textContent=`${n} 项`;$('#wb-features',root).innerHTML=n?cfg.features.map((f,index)=>{const i=resolveLibraryItem(f.id);return`<div class="wb-feature ${f.id===cfg.activeId?'is-active':''}"><button data-wb-select="${f.id}" aria-pressed="${f.id===cfg.activeId}">${esc(i.name)}</button><button data-wb-move="${f.id}" data-step="-1" aria-label="将${esc(i.name)}前移" ${index===0?'disabled':''}>‹</button><button data-wb-remove="${f.id}" aria-label="从设备移除${esc(i.name)}">×</button></div>`}).join(''):'<p class="wb-empty-functions">设备还是空的，从收藏夹点「＋」添加一个功能。</p>';menuDraw();}
 owner.features=featureList;
 function favorites(){const all=favoriteEntries(),list=all.filter(i=>(favoriteFilter==='all'||favoriteFilter==='game'&&isGameItem(i)||favoriteFilter==='effect'&&!isGameItem(i))&&i.name.toLowerCase().includes(query.toLowerCase()));$('#wb-favorite-count',root).textContent=all.length;$('#wb-favorite-empty',root).hidden=!!list.length;$('#wb-favorite-list',root).innerHTML=list.map(i=>`<div class="wb-favorite-item"><canvas width="320" height="320" data-wb-thumb="${i.id}" aria-hidden="true"></canvas><div><strong>${esc(i.name)}</strong><span>${kindLabel(i)}</span></div><button type="button" data-wb-add="${i.id}" aria-label="将${esc(i.name)}加入设备" ${cfg.features.some(f=>f.id===i.id)?'disabled':''}>${cfg.features.some(f=>f.id===i.id)?'✓':'＋'}</button></div>`).join('');for(const c of $$('[data-wb-thumb]',root))thumb(c,resolveLibraryItem(c.dataset.wbThumb));}
 owner.favorites=favorites;
 function menuDraw(){const menu=$('#wb-device-menu',root);menu.hidden=!owner.menu||!owner.powered;menu.innerHTML=cfg.features.length?`<p>我的口袋功能</p>${cfg.features.map(f=>`<button data-wb-menu-select="${f.id}" class="${f.id===cfg.activeId?'is-selected':''}" aria-pressed="${f.id===cfg.activeId}">${esc(resolveLibraryItem(f.id).name)}</button>`).join('')}`:'<span class="wb-menu-star">✳</span><p>把喜欢的内容<br>装进来吧。</p><small>在收藏夹点击＋</small>';menu.querySelector('.is-selected')?.scrollIntoView?.({block:'nearest'});}
 function controls(){const item=owner.current,game=isFrameItem(item)&&!owner.menu,pingu=item?.kind==='pingu'&&!owner.menu,hasDirs=game&&item.controls.some(c=>c.key.startsWith('Arrow'));let keys;if(game){keys=item.controls.map(c=>({id:c.id,label:c.label,key:c.key,dir:c.key.startsWith('Arrow')?c.key.replace('Arrow','').toLowerCase():''}));}else if(pingu){keys=[{id:'primary',label:'换球',key:'Space'},{id:'secondary',label:'复位',key:'KeyB'}]}else{keys=[{id:'up',label:'上',key:'ArrowUp',dir:'up'},{id:'left',label:'左',key:'ArrowLeft',dir:'left'},{id:'down',label:'下',key:'ArrowDown',dir:'down'},{id:'right',label:'右',key:'ArrowRight',dir:'right'},{id:'primary',label:owner.menu?'确认':item?.kind==='drawing'?'画一点':item?.kind==='sensory'?item.action:actions(item||{}).length?actions(item)[0]:'播放 / 暂停',key:'Space'},{id:'secondary',label:item?.kind==='drawing'?'换颜色':'返回',key:'KeyB'}]}
 owner.controlMap=keys;$('#wb-device',root).dataset.controls=game&&item.source==='jiwa'?'jiwa':hasDirs?'dpad':'action';$('#wb-hardware-inputs',root).innerHTML=keys.map((c,index)=>`<button type="button" class="wb-hardware-key ${c.dir?'is-direction dir-'+c.dir:'is-action'}" data-wb-input="${c.id}" aria-label="机身按钮：${esc(c.label)}" data-key="${c.key}" ${!owner.powered||!item&&!owner.menu?'disabled':''}><span class="wb-key-symbol">${c.dir?({up:'↑',left:'←',down:'↓',right:'→'}[c.dir]):game?(item.source==='jiwa'?({a:'A',b:'B',c:'C',photo:'◎'}[c.id]):index+1):c.id==='primary'?'A':'B'}</span><small>${esc(c.label)}</small></button>`).join('');$('#wb-hardware-inputs',root).classList.toggle('has-dpad',(!game&&!pingu)||hasDirs);}
 function feel(){const i=owner.current;$('#wb-pingu-setting',root).hidden=i?.kind!=='pingu';if(i?.kind==='pingu')$('#wb-pingu-material',root).value=owner.options.material;const wrap=$('#wb-feel-setting',root);wrap.hidden=i?.kind!=='sensory';if(i?.kind==='sensory'){const selected=i.presets.findIndex(p=>Object.entries(p.values).every(([k,v])=>owner.options[k]===v));$('#wb-feel',root).innerHTML=(selected<0?'<option value="custom">已保存的手感</option>':'')+i.presets.map((p,j)=>`<option value="${j}" ${j===selected?'selected':''}>${p.name}</option>`).join('')}}
 function stopPingu(){
  owner.pinguLoad?.abort();
  owner.pingu?.destroy();
  owner.pingu=null;
  pinguSlot.replaceChildren();
  pinguSlot.hidden=true;
 }
 function syncPlayback(){
  const playing=owner.powered&&!owner.menu&&!owner.paused;
  owner.pingu?.setActive(playing);
  send(playing?'resume':'pause');
 }
 function setPinguMaterial(id){
  const material=pinguMaterial(id);
  entry().options.material=material.id;
  options();
  feel();
  owner.pingu?.setMaterial(material.id);
  const fallback=$('.wb-pingu-fallback',pinguSlot);
  if(fallback)fallback.src=material.image;
  status('已换成'+material.name);
  persist();
 }
 async function showPingu(){
  const loadController=new AbortController();
  owner.pinguLoad=loadController;
  const canvas=document.createElement('canvas');
  canvas.id='wb-pingu-canvas';
  canvas.setAttribute('aria-label','Pingu 3D 捏捏球触摸屏');
  pinguSlot.hidden=false;
  pinguSlot.append(canvas);
  status('正在载入 3D 捏捏球…');
  try{
   const player=await createPinguPlayer(canvas,loadController.signal,()=>status('正在揉捏 '+pinguMaterial(owner.options.material).name));
   if(!player||loadController.signal.aborted){player?.destroy();return}
   owner.pingu=player;
   player.setMaterial(owner.options.material);
   player.setSound(cfg.sound);
   player.setActive(owner.powered&&!owner.menu&&!owner.paused);
   canvas.dataset.ready='true';
   status('按住球体，试试揉捏手感。');
  }catch{
   if(loadController.signal.aborted)return;
   stopPingu();
   pinguSlot.hidden=false;
   const fallback=new Image();
   fallback.src=pinguMaterial(owner.options.material).image;
   fallback.alt='捏捏球外观';
   fallback.className='wb-pingu-fallback';
   pinguSlot.append(fallback);
   status('当前浏览器未能启动 3D 画面，已显示捏捏球外观。');
  }
 }
 function show(id){releaseAll();stopPingu();owner.gameFrame?.remove();owner.gameFrame=null;owner.gameReady=false;cfg.activeId=cfg.features.some(f=>f.id===id)?id:cfg.features[0]?.id||null;owner.current=resolveLibraryItem(cfg.activeId);owner.state=null;owner.time=0;owner.cursor={x:160,y:160};owner.menu=!owner.current;owner.paused=false;$('#wb-pause',root).textContent='暂停';$('#wb-pause',root).setAttribute('aria-pressed','false');const item=owner.current;$('#wb-active-name',root).textContent=item?.name||'等待装入第一个功能';$('#wb-control-guide',root).textContent=item?.kind==='game'?item.controls.map(c=>c.label).join(' · '):item?.guide||'机身按键可以操作；也可直接触摸屏幕。';$('#wb-game-slot',root).hidden=!isFrameItem(item);
 $('#wb-game-slot',root).dataset.source=item?.source||'classic';
 cv.hidden=isFrameItem(item)||item?.kind==='pingu';if(item){options();if(isFrameItem(item)){const frame=document.createElement('iframe');frame.id='wb-game-frame';frame.title=item.name+' · 设备屏幕';frame.src=item.kind==='prototype'?prototypeFrameUrl(item):'./games.html?embed=1&device=1#play/'+item.gameId;frame.setAttribute('allow','autoplay; accelerometer; gyroscope');owner.gameFrame=frame;on(frame,'load',()=>send('hello'));$('#wb-game-slot',root).replaceChildren(frame);status('正在装入 '+item.name+'…');}else if(item.kind==='pingu'){void showPingu()}else{owner.state=item.kind==='sensory'?createSensoryState(item):{...newState(item),...load('martube-materials:state:'+item.id,{})};status('已装入 '+item.name+'，试试机身按键。')}}else status('从收藏夹添加游戏或效果，开始搭建。');feel();controls();featureList();persist();}
 owner.show=show;
 function cycle(step=1,menuOnly=false){if(!cfg.features.length)return;if(cfg.features.length===1&&!menuOnly){status('设备里只有一个功能，可从收藏夹继续添加。');return}releaseAll();const at=cfg.features.findIndex(f=>f.id===cfg.activeId),id=cfg.features[(at+step+cfg.features.length)%cfg.features.length].id;if(menuOnly){cfg.activeId=id;menuDraw();persist()}else show(id);}
 function input(id,down){if(!owner.powered)return;const item=owner.current;if(!down){owner.held.delete(id);if(isFrameItem(item))send('key',{control:id,down:false});if(id==='primary'&&item?.kind==='sensory')sensoryPointer(item,owner.state,'up',owner.cursor.x,owner.cursor.y,owner.options);if(id==='primary'&&isTactile(item))tactilePointer(item,owner.state,'up');if(id==='primary'&&item?.kind==='trigger'&&item.variant===2&&owner.state.charging){owner.state.charging=false;interact(item,owner.state,owner.time,0,owner.options)}return}if(owner.held.has(id))return;owner.held.add(id);if(owner.menu){const c=owner.controlMap.find(c=>c.id===id);if(c?.dir){cycle(['up','left'].includes(c.dir)?-1:1,true);return}show(cfg.activeId);owner.menu=false;menuDraw();controls();return}if(!item)return;const wasPaused=owner.paused;owner.paused=false;if(item.kind==='pingu'){
  if(wasPaused){$('#wb-pause',root).textContent='暂停';$('#wb-pause',root).setAttribute('aria-pressed','false');syncPlayback()}
  if(id==='primary'){
   const index=pinguMaterials.findIndex(material=>material.id===owner.options.material);
   setPinguMaterial(pinguMaterials[(index+1)%pinguMaterials.length].id);
  }else if(id==='secondary'){owner.pingu?.reset();status('捏捏球已复位')}
  return;
 }if(isFrameItem(item)){if(!owner.gameReady){owner.paused=wasPaused;status('画面还在加载，请稍候再按。');owner.held.delete(id);return}if(wasPaused){syncPlayback();$('#wb-pause',root).textContent='暂停';$('#wb-pause',root).setAttribute('aria-pressed','false')}send('key',{control:id,down:true});status(item.name+' · '+(owner.controlMap.find(c=>c.id===id)?.label||id));return}if(id==='secondary'&&item.kind==='drawing'){interact(item,owner.state,owner.time,0,owner.options);status('已更换画笔颜色');return}if(id==='secondary'){releaseAll();owner.menu=true;send('pause');menuDraw();controls();return}if(['up','left','down','right'].includes(id)){owner.cursor.x=Math.max(24,Math.min(296,owner.cursor.x+({left:-24,right:24}[id]||0)));owner.cursor.y=Math.max(24,Math.min(296,owner.cursor.y+({up:-24,down:24}[id]||0)));if(item.kind==='sensory'){if(['snow','market-grains','market-hourglass'].includes(item.mechanism))setSensoryGravity(owner.state,({left:-1,right:1}[id]||0),({up:-1,down:1}[id]||0));else if(owner.held.has('primary'))sensoryPointer(item,owner.state,'move',owner.cursor.x,owner.cursor.y,owner.options);}if(item.kind==='sand')owner.state.toy.sand.target=Math.atan2(owner.cursor.y-160,owner.cursor.x-160);return}if(id==='primary'){if(item.kind==='drawing')paint(owner.cursor.x,owner.cursor.y);else if(item.kind==='trigger'&&item.variant===2){owner.state.charging=true;owner.state.chargeAt=owner.time;}else if(item.kind==='sensory')sensoryAction(item,owner.state,owner.options);else if(actions(item).length)interact(item,owner.state,owner.time,0,owner.options);else if(item.kind==='lyrics')owner.time+=3;else owner.paused=!wasPaused;$('#wb-pause',root).textContent=owner.paused?'继续':'暂停';$('#wb-pause',root).setAttribute('aria-pressed',String(owner.paused));status('已操作：'+item.name)}}
 owner.input=input;
 function screenDraw(dt){const item=owner.current,[w,h]=sizes[cfg.shape],p=palettes[cfg.palette];context.fillStyle=p.bg;context.fillRect(0,0,w,h);if(item&&!isFrameItem(item)&&item.kind!=='pingu'&&!owner.menu){if(!owner.paused&&owner.powered){owner.time+=dt;if(item.kind==='tools'&&owner.state.timerRunning){owner.state.timerElapsed+=dt;if(owner.state.timerElapsed>=owner.options.timerSeconds){owner.state.timerRunning=false;status('计时已完成');}}if(item.kind==='sensory'){if(owner.held.has('primary')&&owner.state.auto>0)owner.state.auto=Math.max(owner.state.auto,.12);stepSensory(item,owner.state,dt,owner.options);}else if(isTactile(item))updateTactile(item,owner.state,dt,owner.options);}if(item.kind==='sensory')drawSensory(sourceCtx,item,owner.state,owner.options);else draw(sourceCtx,item,owner.time,owner.state,owner.options);const size=Math.min(w,h);context.drawImage(off,(w-size)/2,(h-size)/2,size,size);if(owner.held.size&&item.kind!=='game'){context.beginPath();context.arc((w-Math.min(w,h))/2+owner.cursor.x/320*Math.min(w,h),(h-Math.min(w,h))/2+owner.cursor.y/320*Math.min(w,h),5,0,Math.PI*2);context.strokeStyle='#ffffffb0';context.lineWidth=1.3;context.stroke();}}else if(owner.menu||!item){draw(sourceCtx,{kind:'composition'},owner.time,{}, {palette:cfg.palette,background:cfg.background,character:false,lyrics:false,visualizer:false});const size=Math.max(w,h);context.drawImage(off,(w-size)/2,(h-size)/2,size,size);if(owner.powered&&!owner.paused)owner.time+=dt;}oc.clearRect(0,0,w,h);if(!owner.powered||owner.menu)return;if(cfg.decoration==='stars')for(let j=0;j<12;j++){const x=(j*83+25)%w,y=(j*53+17)%h,a=.25+.35*Math.sin(owner.time+j);oc.globalAlpha=a;oc.fillStyle=p.second;oc.fillRect(x,y,2,2)}oc.globalAlpha=1;if(cfg.decoration==='rhythm')for(let j=0;j<14;j++){const H=5+Math.abs(Math.sin(owner.time*3+j))*(h*.08);oc.fillStyle=p.accent+'b0';oc.fillRect(w*.18+j*w*.047,h-12-H,w*.022,H)}if(cfg.textPosition!=='none'&&cfg.text.trim()){const lines=cfg.text.trim().split('\n').filter(Boolean),str=lines[Math.floor(owner.time/3)%lines.length];oc.fillStyle='#252337b8';const y=cfg.textPosition==='bottom'?h-39:h/2-16;oc.beginPath();oc.roundRect(w*.05,y,w*.9,31,12);oc.fill();oc.fillStyle='#fff8ee';oc.textAlign='center';oc.textBaseline='middle';oc.font='500 14px "PingFang SC",sans-serif';oc.fillText(str,w/2,y+16,w*.84);}}
 on(root,'pointerdown',e=>{const b=e.target.closest('[data-wb-input]');if(!b||e.button>0)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);b.classList.add('is-held');input(b.dataset.wbInput,true)});const buttonUp=e=>{const b=e.target.closest?.('[data-wb-input]');if(b){b.classList.remove('is-held');input(b.dataset.wbInput,false)}};on(root,'pointerup',buttonUp);on(root,'pointercancel',()=>releaseAll());on(root,'lostpointercapture',buttonUp);
 on(root,'click',e=>{const b=e.target.closest('[data-wb-input]');if(b&&e.detail===0){input(b.dataset.wbInput,true);setTimeout(()=>{if(active===owner)input(b.dataset.wbInput,false)},90)}const model=e.target.closest('[data-wb-model]');if(model)selectModel(model.dataset.wbModel);const add=e.target.closest('[data-wb-add]');if(add){if(addWorkbenchFeature(add.dataset.wbAdd)){status('已添加 '+resolveLibraryItem(add.dataset.wbAdd).name);if(matchMedia('(max-width: 950px)').matches)$('#wb-features',root).scrollIntoView({block:'nearest'})}else status('保存失败，请导出方案备份')}const select=e.target.closest('[data-wb-select],[data-wb-menu-select]');if(select){show(select.dataset.wbSelect||select.dataset.wbMenuSelect);owner.menu=false;menuDraw()}const remove=e.target.closest('[data-wb-remove]');if(remove){const wasActive=cfg.activeId===remove.dataset.wbRemove;cfg.features=cfg.features.filter(f=>f.id!==remove.dataset.wbRemove);if(wasActive)show(cfg.features[0]?.id);featureList();favorites();persist()}const move=e.target.closest('[data-wb-move]');if(move){const index=cfg.features.findIndex(f=>f.id===move.dataset.wbMove),to=index+Number(move.dataset.step);if(to>=0&&to<cfg.features.length){[cfg.features[index],cfg.features[to]]=[cfg.features[to],cfg.features[index]];featureList();persist()}}const filter=e.target.closest('[data-wb-favorite-filter]');if(filter){favoriteFilter=filter.dataset.wbFavoriteFilter;$$('[data-wb-favorite-filter]',root).forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));favorites()}const opt=e.target.closest('[data-wb-option]');if(opt){releaseAll();cfg[opt.dataset.wbOption]=opt.dataset.wbOption==='sound'?opt.dataset.value==='true':opt.dataset.value;$$(`[data-wb-option="${opt.dataset.wbOption}"]`,root).forEach(b=>b.setAttribute('aria-pressed',String(b===opt)));applyShape();options();owner.pingu?.setSound(cfg.sound);send('sound',{value:cfg.sound});persist()}});
 function selectModel(id){
  if(id===cfg.shell)return;
  releaseAll();
  cfg.shell=id;
  cfg.shape=preferredShape(id)||cfg.shape;
  applyShape();
  persist();
 }
 on($('#wb-shell',root),'change',e=>selectModel(e.target.value));
 on($('#wb-shape',root),'change',e=>{releaseAll();cfg.shape=e.target.value;applyShape();persist()});
 on($('#wb-pingu-material',root),'change',e=>setPinguMaterial(e.target.value));
 on($('#wb-favorite-search',root),'input',e=>{query=e.target.value;favorites()});on($('#wb-add-focus',root),'click',()=>{$('#wb-favorite-search',root).focus();$('.wb-favorite-panel',root).scrollIntoView?.({block:'nearest'})});on($('#wb-mode',root),'click',()=>{if(owner.powered)cycle(1)});on($('#wb-home',root),'click',()=>{if(!owner.powered)return;releaseAll();owner.menu=!owner.menu;syncPlayback();menuDraw();controls()});on($('#wb-power',root),'click',e=>{releaseAll();owner.powered=!owner.powered;$('#wb-power-cover',root).hidden=owner.powered;e.currentTarget.setAttribute('aria-pressed',String(owner.powered));syncPlayback();controls();menuDraw();status(owner.powered?'屏幕已打开':'屏幕已关闭')});on($('#wb-restart',root),'click',()=>{if(isFrameItem(owner.current))send('restart');else if(owner.pingu)owner.pingu.reset();else show(cfg.activeId)});on($('#wb-pause',root),'click',e=>{releaseAll();owner.paused=!owner.paused;e.currentTarget.textContent=owner.paused?'继续':'暂停';e.currentTarget.setAttribute('aria-pressed',String(owner.paused));syncPlayback()});on($('#wb-title',root),'input',e=>{cfg.title=e.target.value;persist()});on($('#wb-text',root),'input',e=>{cfg.text=e.target.value;options();persist()});on($('#wb-save',root),'click',()=>{persist();status('设备方案已保存，下次可继续。')});on($('#wb-feel',root),'change',e=>{const item=owner.current,preset=item?.presets?.[Number(e.target.value)];if(preset){entry().options={...owner.options,...preset.values};options();feel();persist()}});on($('#wb-starter',root),'change',e=>{$('#wb-apply-recipe',root).disabled=!e.target.value});
 on($('#wb-apply-recipe',root),'click',()=>{
  const next=configureRecipe(cfg,$('#wb-starter',root).value);
  if(!next)return;
  if(!saveConfig(next)){status('保存失败，请导出方案备份');return}
  Object.assign(cfg,next);
  $$('[data-wb-option="palette"]',root).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===cfg.palette)));
  applyShape();
  show(cfg.activeId);
  favorites();
 });
 on($('#wb-export',root),'click',()=>{download(new Blob([JSON.stringify({type:'martube-device',...cfg},null,2)],{type:'application/json'}),'martube-device.json')});on($('#wb-png',root),'click',()=>{
  try{
   const out=document.createElement('canvas'),c=out.getContext('2d');
   const w=out.width=cv.width,h=out.height=cv.height;
   const round=cfg.shape==='round';
   c.fillStyle=owner.powered?palettes[cfg.palette].bg:'#242330';
   c.fillRect(0,0,w,h);
   if(owner.powered){
    c.drawImage(cv,0,0,w,h);
    if(owner.current?.kind==='pingu'&&!owner.menu){
     const ball=$('#wb-pingu-canvas',root);
     if(ball?.dataset.ready!=='true')throw Error('3D preview not ready');
     c.drawImage(ball,0,0,w,h);
    }
    if(isFrameItem(owner.current)&&!owner.menu){
     const doc=owner.gameFrame?.contentDocument,external=doc?.querySelector('.collection-frame');
     const game=external?.contentDocument?.querySelector('canvas')||doc?.querySelector('#game-canvas,#screen,#game,#sand-canvas')||doc?.querySelector('#wallpaper-image');
     if(!game?.width)throw Error('Game not ready');
     const inset=round&&owner.current.source!=='pingu'?w*.1465:0,scale=Math.min((w-inset*2)/game.width,(h-inset*2)/game.height);
     const sw=game.width*scale,sh=game.height*scale;
     c.drawImage(game,(w-sw)/2,(h-sh)/2,sw,sh);
    }
    c.drawImage(overlay,0,0,w,h);
   }
   if(round){
    c.globalCompositeOperation='destination-in';
    c.beginPath();
    c.arc(w/2,h/2,w/2,0,Math.PI*2);
    c.fill();
   }
   out.toBlob(blob=>{if(blob)download(blob,'martube-device-screen.png')});
  }catch{status('当前功能暂时无法保存画面；设备方案仍可导出。')}
 });
 function paint(x,y){const item=owner.current,gx=Math.floor((x-24)/17),gy=Math.floor((y-23)/15.5);if(gx<0||gx>=16||gy<0||gy>=16)return;const p=palettes[cfg.palette],color=[p.muted,p.accent,p.second][owner.state.colorIndex||0];owner.state.points=owner.state.points.filter(q=>q.x!==gx||q.y!==gy);owner.state.points.push({x:gx,y:gy,color});try{localStorage.setItem('martube-materials:state:'+item.id,JSON.stringify({points:owner.state.points,colorIndex:owner.state.colorIndex||0}))}catch{}}
 function touch(e,phase){if(!owner.powered||owner.menu||!owner.current||owner.current.kind==='game')return;const r=cv.getBoundingClientRect(),scale=Math.min(r.width,r.height),x=(e.clientX-r.left-(r.width-scale)/2)/scale*320,y=(e.clientY-r.top-(r.height-scale)/2)/scale*320;owner.cursor={x,y};const item=owner.current;if(item.kind==='sensory')sensoryPointer(item,owner.state,phase,x,y,owner.options);else if(isTactile(item)){if(item.kind==='random'&&phase==='down')interact(item,owner.state,owner.time,0,owner.options);else tactilePointer(item,owner.state,phase,x,y);}else if(item.kind==='drawing'&&phase!=='up')paint(x,y);else if(phase==='down')interact(item,owner.state,owner.time,0,owner.options);owner.paused=false;$('#wb-pause',root).textContent='暂停';$('#wb-pause',root).setAttribute('aria-pressed','false');}
 on(cv,'pointerdown',e=>{e.preventDefault();cv.setPointerCapture?.(e.pointerId);owner.touching=true;touch(e,'down')});on(cv,'pointermove',e=>{if(owner.touching)touch(e,'move')});on(cv,'pointerup',e=>{owner.touching=false;touch(e,'up')});on(cv,'pointercancel',e=>{owner.touching=false;touch(e,'up')});on(cv,'lostpointercapture',e=>{if(owner.touching){owner.touching=false;touch(e,'up')}});
 on(root,'keydown',e=>{const b=e.target.closest?.('[data-wb-input]');if(b&&['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)input(b.dataset.wbInput,true)}});on(root,'keyup',e=>{const b=e.target.closest?.('[data-wb-input]');if(b&&['Space','Enter'].includes(e.code)){e.preventDefault();input(b.dataset.wbInput,false)}});on(window,'keydown',e=>{if(e.target.closest?.('button'))return;if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if(e.code==='Escape'){e.preventDefault();releaseAll();owner.menu=true;syncPlayback();menuDraw();controls();return}const c=owner.controlMap?.find(c=>c.key===e.code||(e.code==='Enter'&&c.id==='primary'));if(c){e.preventDefault();if(!e.repeat)input(c.id,true)}});on(window,'keyup',e=>{const c=owner.controlMap?.find(c=>c.key===e.code||(e.code==='Enter'&&c.id==='primary'));if(c){e.preventDefault();input(c.id,false)}});on(window,'blur',releaseAll);on(document,'visibilitychange',()=>{owner.last=0;if(document.hidden){releaseAll();owner.paused=true;syncPlayback();$('#wb-pause',root).textContent='继续';$('#wb-pause',root).setAttribute('aria-pressed','true')}});
 on(window,'message',event=>{if(event.origin!==location.origin||event.source!==owner.gameFrame?.contentWindow||event.data?.type!=='martube:device-ready'||event.data.id!==(owner.current?.gameId||owner.current?.id))return;owner.gameReady=event.data.ready;send('sound',{value:cfg.sound});if(!owner.powered||owner.menu||owner.paused)send('pause');status(owner.gameReady?'已装入 '+owner.current.name+'，按机身按钮开始。':'正在装入游戏…')});const unsubscribe=subscribeFavorites(favorites);owner.destroy=()=>{releaseAll();stopPingu();unsubscribe();controller.abort();cancelAnimationFrame(owner.frame);owner.gameFrame?.remove();saveConfig(cfg)};applyShape();show(cfg.activeId);favorites();function frame(now){if(active!==owner)return;const dt=owner.last?Math.min(.05,Math.max(0,(now-owner.last)/1000)):0;owner.last=now;if(!document.hidden)screenDraw(dt);owner.frame=requestAnimationFrame(frame)}screenDraw(0);owner.frame=requestAnimationFrame(frame);
}
