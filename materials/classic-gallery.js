import {galleryHtml} from './prototype-gallery.js?v=tools1';
export function renderClassicGallery(panel,items,hooks){
 if(!panel)return;
 panel.innerHTML=galleryHtml(items.map(item=>({...item,source:'classic',image:`./assets/game-covers/${item.gameId}.webp?v=xiaomark1`})),hooks.isFavorite,{showFavorites:false});
 if(!items.length){const empty=document.createElement('p');empty.textContent='没有匹配的游戏';panel.append(empty)}
 panel.onclick=event=>{
  const button=event.target.closest('[data-proto-add],[data-proto-open]');
  if(!button)return;
  const id=button.dataset.protoAdd||button.dataset.protoOpen;
  const item=items.find(item=>item.id===id);if(!item)return;
  if(button.dataset.protoAdd)hooks.add(id);
  else location.hash='library/games/'+item.gameId;
 };
}
