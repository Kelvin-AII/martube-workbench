import {koiItems,koiGroups,koiByType} from './koi-items.js?v=koi1';
import {galleryHtml,bindPrototypeGallery,openPrototypePreview} from './prototype-gallery.js?v=tools1';

const sources=[
  ['Wordle','2022 年 Google 全球热搜趋势首位','每天一题的节奏 → 今日幸运色、今日好运任务','https://blog.google/products-and-platforms/products/search/year-in-search-2022-see-the-top-trending-searches-of-the-year/'],
  ['Spotify Wrapped','2025 年活动超过 3 亿参与用户','先猜后揭晓 → 贝壳藏珠、珍珠大小局','https://newsroom.spotify.com/2026-02-10/spotify-q4-2025-earnings/','https://newsroom.spotify.com/2026-12-02/2026-wrapped-user-experience/'],
  ['Finch','美国 App Store 超过 77 万条评分，编辑精选','做一件小事给伙伴反馈 → 今日好运任务、锦鲤来访','https://apps.apple.com/us/app/finch-self-care-pet/id1528595748?platform=iphone&see-all=reviews'],
  ['Co–Star','美国 App Store 超过 20 万条评分，编辑精选','每日简短读数 → 今日幸运色、心情天气','https://apps.apple.com/us/app/co-star-personalized-astrology/id1264782561'],
  ['Labyrinthos','美国 App Store 约 2.3 万条评分','多张牌组成一则解读 → 三张锦鲤牌','https://apps.apple.com/us/app/labyrinthos-tarot-reading/id1155180220'],
  ['16Personalities','官网展示累计答题超 16 亿次','用自己的选择形成画像 → 今天像哪条鱼','https://www.16personalities.com/'],
  ['泡泡玛特 THE MONSTERS','2025 年该 IP 收入约人民币 142 亿元','随机藏品与收集 → 口袋锦鲤扭蛋','https://prod-out-res.popmart.com/cms/ANNUAL_RESULTS_ANNOUNCEMENT_FOR_THE_YEAR_ENDED_31_DECEMBER_2025_AND_CHANGE_IN_USE_OF_PROCEEDS_af8bc550f1.pdf#page=33','https://www.popmart.com/us/products/1372/the-monsters-have-a-seat-vinyl-plush-blind-box'],
  ['万代 Gashapon','一类无壳扭蛋截至 2022 年 3 月累计出货逾 5,938 万件','转动、累计、落下 → 口袋锦鲤扭蛋','https://www.bandainamco.co.jp/sustainability/database/pdf/en_2022_sustainability.pdf#page=16'],
  ['Magic 8 Ball','2018 年入选美国国家玩具名人堂','按一下揭开藏起的结果 → 贝壳藏珠、好运寻宝','https://www.museumofplay.org/toys/magic-8-ball/'],
  ['豪德寺招福猫','文化案例','招福与小心愿 → 口袋护身符、放飞小心愿','https://gotokuji.jp/en/manekineko/'],
  ['博杯','硬件交互参考','用实体动作触发揭晓 → 接住好运星','https://testflight.apple.com/join/f73ZD4yb'],
];

export function mountKoiGallery(root,hooks,requested){
  document.title='锦鲤模块 · MarTUBE 马克图布';
  root.innerHTML=`<section class="proto-library koi-gallery" aria-label="锦鲤模块">
    <h1 class="sr-only">锦鲤模块</h1>
    <div class="koi-filter" role="group" aria-label="锦鲤玩法分类">
      ${['全部',...koiGroups].map((name,i)=>`<button type="button" data-koi-filter="${i-1}" aria-pressed="${i===0}">${name}</button>`).join('')}
    </div>
    <div class="koi-sections"></div>
    <details class="koi-references">
      <summary>参考来源</summary>
      <p>浏览于 2026 年 12 月。榜单、评分数、参与人数和收入各自沿用来源口径。</p>
      <ul>${sources.map(([name,signal,mechanic,url,example])=>`<li>
        <div><a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>${example?` <a class="koi-example" href="${example}" target="_blank" rel="noopener noreferrer">玩法示例 ↗</a>`:''}</div>
        <span>${signal}</span><span>${mechanic}</span></li>`).join('')}</ul>
    </details>
  </section>`;
  const gallery=root.querySelector('.koi-gallery'),sections=gallery.querySelector('.koi-sections');
  const filters=[...gallery.querySelectorAll('[data-koi-filter]')];
  function render(category){
    sections.innerHTML=koiGroups.map((name,i)=>category===-1||category===i?
      `<section aria-label="${name}">${category===-1?`<h2>${name}</h2>`:''}<div class="proto-grid">${galleryHtml(koiItems.filter(item=>item.category===i),hooks.isFavorite,hooks)}</div></section>`:'').join('');
  }
  for(const button of filters)button.addEventListener('click',()=>{
    for(const option of filters)option.setAttribute('aria-pressed',String(option===button));
    render(Number(button.dataset.koiFilter));
  });
  bindPrototypeGallery(gallery,koiItems,hooks);
  render(-1);
  if(koiByType.has(requested))openPrototypePreview(koiByType.get(requested),hooks);
}
