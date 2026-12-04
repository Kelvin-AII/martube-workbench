import {modelOptions,featuredModels,preferredShape} from './device-models.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shapes=[['square','方屏'],['round','圆屏'],['wide','横长屏'],['tall','竖长屏']];
const paletteColors={lilac:['#eaf7ff','#78c9e4','#243746','#ffd16b'],mint:['#163435','#8bd9c7','#e0fff3','#f6d193'],peach:['#3c2631','#ffb59a','#fff0d9','#dac0f4'],mono:['#22252b','#e2e7e8','#ffffff','#a8b7bc']};
const entry=(kind,id,name,patch)=>({id:kind+'-'+id,kind,value:id,name,patch});
const appearance=[
 {name:'设备外壳',items:modelOptions.map(([id,name])=>({...entry('shell',id,name,{shell:id,shape:preferredShape(id)||'square'}),image:featuredModels.find(model=>model.id===id)?.asset}))},
 {name:'屏幕形状',items:shapes.map(([id,name])=>entry('shape',id,name,{shape:id}))}
];
const display=[
 {name:'整体配色',items:[['lilac','小马克蓝'],['mint','薄荷绿'],['peach','蜜桃橙'],['mono','云朵灰']].map(([id,name])=>entry('palette',id,name,{palette:id}))},
 {name:'设备菜单背景',items:[['plain','纯色'],['stars','星空'],['rain','雨天窗边'],['sunset','海边日落']].map(([id,name])=>entry('background',id,name,{background:id}))},
 {name:'屏幕装饰',items:[['none','无装饰'],['stars','小星光'],['rhythm','节拍音柱']].map(([id,name])=>entry('decoration',id,name,{decoration:id}))},
 {name:'画面文字',items:[['none','不显示'],['bottom','放在底部'],['center','放在中央']].map(([id,name])=>entry('textPosition',id,name,{textPosition:id}))},
 {name:'游戏声音',items:[entry('sound','off','关闭',{sound:false}),entry('sound','on','开启',{sound:true})]}
];
function sample(item){
 const [bg,accent,ink,second]=paletteColors[item.kind==='palette'?item.value:'lilac'];
 const style=`--sample-bg:${bg};--sample-accent:${accent};--sample-ink:${ink};--sample-second:${second}`;
 if(item.image)return `<div class="mc-art mc-product"><img src="${esc(item.image)}" alt="" loading="lazy" width="320" height="320"></div>`;
 if(item.kind==='shell')return `<div class="mc-art mc-shell-scene" style="${style}"><div class="mc-shell" data-shell="${item.value}"><span class="mc-shell-screen"><i>✦</i></span><span class="mc-shell-keys"><i></i><i></i><i></i></span></div></div>`;
 if(item.kind==='shape')return `<div class="mc-art mc-shape-scene" style="${style}"><div class="mc-shape" data-shape="${item.value}"><span>✦</span></div></div>`;
 if(item.kind==='sound')return `<div class="mc-art mc-sound" data-sound="${item.value}" style="${style}"><svg viewBox="0 0 120 80" aria-hidden="true"><path d="M22 31h16L58 16v48L38 49H22z"/>${item.value==='on'?'<path d="M73 26q17 14 0 28M86 15q29 25 0 50"/>':'<path d="m76 29 23 23m0-23L76 52"/>'}</svg></div>`;
 return `<div class="mc-art mc-screen-scene" style="${style}"><div class="mc-sample-screen" data-kind="${item.kind}" data-value="${item.value}"><div class="mc-screen-sky"><i></i><i></i><i></i><i></i><i></i></div><div class="mc-menu"><span class="mc-clock">12:08</span><div class="mc-cloud">☁</div><div class="mc-menu-dots"><i></i><i></i><i></i></div></div><div class="mc-sample-decoration"><i></i><i></i><i></i><i></i><i></i></div><span class="mc-sample-text">今天也有好事情</span></div></div>`;
}
export function mountMaterialCatalog(root,section,hooks){
 const groups=section==='appearance'?appearance:display,entries=groups.flatMap(group=>group.items),name=section==='appearance'?'外形':'画面与手感';
 const controller=new AbortController(),signal=controller.signal;let dialog=null,returnFocus=null;
 document.title=name+' · 素材库 · MarTUBE 马克图布';
 root.innerHTML=`<section class="mc-catalog" aria-label="${name}"><h1 class="sr-only">${name}</h1>${groups.map(group=>`<section class="mc-group" aria-label="${group.name}"><h2>${group.name}</h2><div class="mc-grid">${group.items.map(item=>`<article class="mc-card"><button type="button" class="mc-preview" data-material-preview="${item.id}" aria-label="预览${item.name}">${sample(item)}</button><div class="mc-card-footer"><h3>${item.name}</h3><button type="button" class="primary" data-material-apply="${item.id}">用于设计</button></div></article>`).join('')}</div></section>`).join('')}</section>`;
 function close(){if(!dialog)return;const previous=dialog;dialog=null;previous.close();previous.remove();if(returnFocus?.isConnected)returnFocus.focus()}
 function preview(item,source){
  close();returnFocus=source;dialog=document.createElement('dialog');dialog.className='mc-dialog';dialog.setAttribute('aria-label',item.name+'素材预览');
  dialog.innerHTML=`<div class="mc-dialog-heading"><h2>${esc(item.name)}</h2><button type="button" class="secondary" data-material-close aria-label="关闭素材预览">×</button></div>${sample(item)}<button type="button" class="primary" data-material-apply="${item.id}">用于设计</button>`;
  document.body.append(dialog);dialog.addEventListener('click',handle,{signal});dialog.addEventListener('cancel',event=>{event.preventDefault();close()},{signal});dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close()}},{signal});dialog.showModal();
 }
 function handle(event){
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-material-close')){close();return}
  const item=entries.find(item=>item.id===(button.dataset.materialPreview||button.dataset.materialApply));if(!item)return;
  if(button.dataset.materialPreview)preview(item,button);
  else hooks.apply({...item.patch});
 }
 root.addEventListener('click',handle,{signal});
 return ()=>{close();controller.abort()};
}
