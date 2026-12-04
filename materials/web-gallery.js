import {webItems,webByType,webCategories,families,research} from './web-challenges.js?v=watch1';
import {watchFamilies,watchSources,watchCharts} from './watch-items.js?v=watch1';
import {galleryHtml,openPrototypePreview} from './prototype-gallery.js?v=tools1';

const batchSize=24;
let filters={query:'',family:'',category:'',keys:'',series:''};

export function mountWebGallery(root,hooks,requested){
  if(requested==='watch')filters={query:'',family:'',category:'',keys:'',series:'watch'};
  document.title='网络新增 · MarTUBE 马克图布';
  root.innerHTML=`<section class="web-gallery proto-library" aria-label="网络新增">
    <h1 class="sr-only">网络新增</h1>
    <div class="web-gallery-filters">
      <input type="search" placeholder="搜索挑战" aria-label="搜索网络新增挑战">
      <select aria-label="互动类型"><option value="">全部类型</option>${webCategories.map((label,i)=>`<option value="${i}">${label}</option>`).join('')}</select>
      <select aria-label="玩法"><option value="">全部玩法</option>${[...watchFamilies,...families].map(f=>`<option value="${f.id}">${f.name}</option>`).join('')}</select>
      <select aria-label="按键数"><option value="">全部按键</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${n} 键</option>`).join('')}</select>
    </div>
    <div class="web-gallery-meta"><div class="web-gallery-view"><div class="web-series" role="group" aria-label="网络新增专题"><button type="button" data-web-series="">全部</button><button type="button" data-web-series="watch">手表灵感</button></div><span role="status"></span></div><details class="web-research"><summary>灵感来源</summary><p>${families.length+watchFamilies.length} 种玩法 · ${webItems.length} 个关卡与挑战</p><p><a href="./prototypes/web/research.html">查看调研记录与 GitHub 候选索引 ↗</a></p>
      <details class="watch-research"><summary>Apple Watch 榜单与玩法参考</summary>
      <p>2026 年 12 月 3 日查看 Apple Watch 游戏榜。以下名次以地区和榜单类型区分。</p>
      <div class="watch-chart-links">${watchCharts.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>
      <ul>${Object.values(watchSources).map(source=>`<li><strong><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.name} ↗</a></strong> · ${source.chart}<p>${source.adaptation}</p>${source.post?`<a href="${source.post}" target="_blank" rel="noopener noreferrer">小红书原帖 ↗</a>`:''}</li>`).join('')}</ul>
      </details>
      <ul>${Object.values(research).map(source=>`<li><strong><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.name} ↗</a></strong><p>${source.note}</p><div>${source.repo?`<a href="${source.repo}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`:''}${source.evidence?`<a href="${source.evidence}" target="_blank" rel="noopener noreferrer">公开数据 ↗</a>`:''}${source.video?`<a href="${source.video}" target="_blank" rel="noopener noreferrer">官方视频 ↗</a>`:''}</div></li>`).join('')}</ul>
    </details></div>
    <div class="proto-grid"></div>
    <div class="web-scroll-end" aria-hidden="true" hidden></div>
  </section>`;
  const section=root.querySelector('.web-gallery'),grid=section.querySelector('.proto-grid');
  const [query,category,family,keys]=section.querySelectorAll('.web-gallery-filters input,.web-gallery-filters select');
  const seriesButtons=section.querySelectorAll('[data-web-series]');
  const end=section.querySelector('.web-scroll-end');
  const options={...hooks,showFavorites:false};
  const observer=typeof IntersectionObserver==='function'
    ?new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))appendCards();
    },{rootMargin:'0px 0px 360px 0px'})
    :null;
  let matches=[],shown=0;
  query.value=filters.query;category.value=filters.category;family.value=filters.family;keys.value=filters.keys;
  function appendCards(){
    const entries=matches.slice(shown,observer?shown+batchSize:undefined);
    if(entries.length){
      const template=document.createElement('template');
      template.innerHTML=galleryHtml(entries,options.isFavorite,options);
      for(const [index,card] of Array.from(template.content.children).entries()){
        if(entries[index].series)card.dataset.series=entries[index].series;
        card.querySelector('.proto-copy').insertAdjacentHTML('afterbegin',`<span class="web-card-keys">${entries[index].controls.length} 键</span>`);
      }
      grid.append(template.content);
      shown+=entries.length;
    }
    observer?.unobserve(end);
    end.hidden=shown>=matches.length;
    if(!end.hidden)observer?.observe(end);
  }
  function render(){
    const term=filters.query.trim().toLowerCase();
    matches=webItems.filter(item=>{
      return (!term||item.name.toLowerCase().includes(term)||item.description.includes(term)||item.aliases?.some(alias=>alias.toLowerCase().includes(term)))
        &&(!filters.series||item.series===filters.series)
        &&(!filters.category||String(item.category)===filters.category)
        &&(!filters.family||item.family===filters.family)
        &&(!filters.keys||String(item.controls.length)===filters.keys);
    });
    for(const button of seriesButtons)button.setAttribute('aria-pressed',String(button.dataset.webSeries===filters.series));
    shown=0;
    grid.innerHTML=matches.length?'':'<p class="ds-empty">没有符合条件的挑战</p>';
    section.querySelector('[role=status]').textContent=matches.length+' 个挑战';
    appendCards();
  }
  for(const [control,key] of [[query,'query'],[category,'category'],[family,'family'],[keys,'keys']]){
    control.addEventListener(control===query?'input':'change',()=>{
      filters={...filters,[key]:control.value};render();
    });
  }
  for(const button of seriesButtons)button.onclick=()=>{
    filters={...filters,series:button.dataset.webSeries,query:'',category:'',family:'',keys:''};
    query.value=category.value=family.value=keys.value='';render();
  };
  section.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    const id=button.dataset.protoOpen||button.dataset.protoAdd;
    if(!id?.startsWith('web:'))return;
    const item=webByType.get(id.slice(4));if(!item)return;
    if(button.dataset.protoOpen)openPrototypePreview(item,options);
    else hooks.add(item.id);
  });
  render();
  if(requested&&webByType.has(requested))openPrototypePreview(webByType.get(requested),options);
  return ()=>observer?.disconnect();
}
