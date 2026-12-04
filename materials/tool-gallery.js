import {toolItems,toolGroups,toolByType} from './tool-items.js?v=tools1';
import {galleryHtml,bindPrototypeGallery,openPrototypePreview} from './prototype-gallery.js?v=tools1';

const sources=[
  ['手机时钟','定时器、秒表、闹钟和世界时钟','https://support.google.com/clock/faq/6273949?hl=en'],
  ['Apple 计算器','基础运算与单位换算','https://support.apple.com/guide/iphone/get-started-with-calculator-iph6a38eb783/27/ios/27'],
  ['Casio 便携手表','多组训练间歇、循环和分段记录','https://www.casio.com/europe/watches/casio/product.GBD-800-1B/'],
  ['Garmin Instinct','少按键计时、分段和提醒','https://www8.garmin.com/manuals/webhelp/instinct/EN-GB/GUID-96244242-0974-4BD5-9DCE-3B1489940F08.html'],
  ['Playdate Pocket Planner','小屏月历布局','https://play.date/games/pocket-planner/'],
  ['Fitbit Sense','按日记录饮水','https://staticcs.fitbit.com/content/assets/help/manuals/manual_sense_en_US.pdf#page=44'],
  ['Yamaha METRONOME','拍数、速度设定和敲拍测量','https://www.yamaha.com/en/news_release/2026/26041601/'],
  ['GitHub PomoVNO','离线专注循环，按实际时钟计算','https://github.com/vanowarna/PomoVNO']
];
export function mountToolGallery(root,hooks,requested){
  document.title='工具模块 · MarTUBE 马克图布';
  root.innerHTML=`<section class="proto-library tool-gallery" aria-label="工具模块">
    <h1 class="sr-only">工具模块</h1>
    <div class="tool-filter">
      <input type="search" placeholder="搜索工具" aria-label="搜索工具">
      <select aria-label="工具分类"><option value="">全部工具</option>${toolGroups.map((name,index)=>`<option value="${index}">${name}</option>`).join('')}</select>
      <span role="status"></span>
    </div>
    <div class="tool-sections"></div>
    <details class="tool-references"><summary>工具参考来源</summary><ul>${sources.map(([name,note,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a><span>${note}</span></li>`).join('')}</ul></details>
  </section>`;
  const gallery=root.querySelector('.tool-gallery'),sections=gallery.querySelector('.tool-sections');
  const query=gallery.querySelector('input'),category=gallery.querySelector('select'),status=gallery.querySelector('[role=status]');
  function render(){
    const term=query.value.trim().toLowerCase();
    const matches=toolItems.filter(item=>(category.value===''||Number(category.value)===item.category)&&(!term||(item.name+' '+item.description).toLowerCase().includes(term)));
    status.textContent=matches.length+' 项';
    sections.innerHTML=matches.length?toolGroups.map((name,index)=>{
      const entries=matches.filter(item=>item.category===index);
      return entries.length?`<section aria-label="${name}"><h2>${name}</h2><div class="proto-grid">${galleryHtml(entries,hooks.isFavorite,hooks)}</div></section>`:'';
    }).join(''):'<p class="ds-empty">没有符合条件的工具</p>';
  }
  query.addEventListener('input',render);
  category.addEventListener('change',render);
  bindPrototypeGallery(gallery,toolItems,hooks);
  render();
  if(requested&&toolByType.has(requested))openPrototypePreview(toolByType.get(requested),hooks);
}
