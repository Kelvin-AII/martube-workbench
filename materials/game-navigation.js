import {gameItems} from './game-index.js';
import {favoriteIds,subscribeFavorites} from './favorites.js';
export function mountGameNavigation(container){
 const panel=document.createElement('div');panel.id='game-subnav';panel.className='game-subnav';
 container.append(panel);
 panel.innerHTML=`<details class="material-game-group" open><summary>游戏交互库</summary><nav class="game-collections" aria-label="游戏交互库分类">${[['','经典小游戏'],['pixel','像素游戏'],['functions','功能模块'],['tool','工具模块'],['jiwa','审美吉蛙'],['pingu','Pingu 捏捏机'],['web','网络新增'],['idea','奇思妙想']].map(([id,name])=>`<a href="#library/games${id?'/'+id:''}" data-collection="${id}">${name}</a>`).join('')}<details class="koi-nav"><summary>锦鲤系列</summary><a href="#library/games/koi/module" data-collection="koi">锦鲤模块</a></details></nav><div class="game-classic-filters"><input type="search" aria-label="搜索游戏" placeholder="搜索游戏"><div class="game-nav-filters" data-filter="status"><button data-value="all">全部</button><button data-value="favorite">收藏</button></div><div class="game-nav-filters" data-filter="count">${[0,1,2,3,4,5].map(n=>`<button data-value="${n}">${n?n+'键':'按键'}</button>`).join('')}</div><select aria-label="游戏类型"><option value="all">全部类型</option><option value="arcade">经典街机</option><option value="puzzle">益智棋盘</option><option value="sport">运动竞技</option><option value="skill">节奏反应</option><option value="relax">轻松解压</option></select><div class="game-nav-meta"><span></span><button type="button">清除筛选</button></div></div></details><nav class="material-parameter-links" aria-label="设备素材分类"><a href="#library/appearance">外形</a><a href="#library/display">画面与手感</a></nav>`;
 let status='all',count=0,category='all',query='',matches=[];
 const input=panel.querySelector('input');
 function render(){
  const favorites=favoriteIds();matches=gameItems.filter(g=>(!query||g.name.toLowerCase().includes(query))&&(!count||g.controls.length===count)&&(category==='all'||g.category===category)&&(status==='all'||status==='favorite'&&favorites.has(g.id)));
  panel.querySelector('.game-nav-meta span').textContent=matches.length+' 款';
  for(const b of panel.querySelectorAll('[data-filter] button'))b.setAttribute('aria-pressed',String(b.dataset.value===String(b.parentElement.dataset.filter==='status'?status:count)));
  window.dispatchEvent(new CustomEvent('martube:game-filter',{detail:matches}));
 }
 function expand(value){panel.hidden=!value}
 function sync(id){
  const parameter=['appearance','display'].includes(id);
  panel.querySelector('.material-game-group').open=!parameter;
  for(const a of panel.querySelectorAll('.material-parameter-links a')){if(a.hash==='#library/'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  const collection=['pixel','jiwa','pingu','functions','tool','web','idea','koi'].includes(id)?id:'';
  if(collection==='koi')panel.querySelector('.koi-nav').open=true;
  for(const a of panel.querySelectorAll('[data-collection]')){if(!parameter&&a.dataset.collection===collection)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  panel.querySelector('.game-classic-filters').hidden=parameter||collection!=='';
 }
 input.oninput=()=>{query=input.value.trim().toLowerCase();render()};
 panel.querySelector('select').onchange=e=>{category=e.target.value;render()};
 panel.querySelectorAll('[data-filter]').forEach(group=>group.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(group.dataset.filter==='status')status=b.dataset.value;else count=Number(b.dataset.value);render()});
 panel.querySelector('.game-nav-meta button').onclick=()=>{status='all';count=0;category='all';query='';input.value='';panel.querySelector('select').value='all';render()};
 subscribeFavorites(render);window.addEventListener('storage',render);render();
 return {sync,expand,getMatches:()=>matches};
}
