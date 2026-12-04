import {watchItems} from './watch-items.js?v=watch1';

export const research = {
  makecode: {name:'Microsoft MakeCode Arcade',url:'https://arcade.makecode.com/hardware/adding',repo:'https://github.com/microsoft/pxt-arcade',note:'参考 160×120 小屏、方向键与动作键的硬件布局，保留短回合和清晰目标。'},
  js13k: {name:'js13kGames 2025',url:'https://js13kgames.com/2025/blog/winners-announced',repo:'https://github.com/js13kGames',note:'2025 届收到 197 件参赛作品。参考轻量本地运行和有限输入的设计约束。'},
  playdate: {name:'Playdate',url:'https://sdk.play.date/2.0.3/Designing%20for%20Playdate.html',evidence:'https://news.play.date/news/catalog-report-2024/',note:'Panic 在 2024 年披露 Catalog 首年售出超过 15 万份游戏。参考旋转、位置对准和连续输入。'},
  bop: {name:'Hasbro Bop It!',url:'https://instructions.hasbro.com/en-au/instruction/bop-it-electronic-game',note:'参考指令、即时反馈和短时反应窗口。'},
  bitzee: {name:'Spin Master Bitzee',url:'https://www.spinmaster.com/en-US/brands/bitzee',evidence:'https://assets.ctfassets.net/r3qu44etwf9a/35uRrGBp1D1VXtlOe9fhLq/c72a23fafa987e961ac91308e8fb0036/2023_Annual_Report.pdf#page=7',video:'https://www.youtube.com/watch?v=WROCD99vtIc',note:'Spin Master 年报披露其获美国青少年电子玩具大类销量奖。参考触发动作与可见反馈的关系。'},
  tamagotchi: {name:'Bandai Namco Tamagotchi',url:'https://www.bandainamco.co.jp/en/ir/library/newsletter82_special.html',note:'Bandai Namco 披露截至 2025 年 7 月全球累计出货 1 亿个。参考照料动作和可观察的状态变化。'},
  po: {name:'Teenage Engineering PO-12',url:'https://teenage.engineering/store/po-12',note:'参考便携设备上的短循环、步进编辑和声音反馈。'}
};

const input = {
  left:['ArrowLeft','左'],right:['ArrowRight','右'],up:['ArrowUp','上'],down:['ArrowDown','下'],
  action:['Space','确认'],alt:['KeyB','切换'],third:['KeyC','第三键']
};
export const webCategories = ['时机与反应','操控与平衡','解谜与排序','声音与创作','照料与观察'];
export const families = [
  ['beacon','港口信号',0,'bop','光点经过亮区时按键，连续发送信号。','action:发送'],
  ['charge','种子投送',0,'playdate','按住蓄力，在能量条进入目标区时松手。','action:蓄力'],
  ['dial','天线校准',1,'playdate','左右转动天线，对准亮弧后确认。','left:逆转,right:顺转,action:锁定'],
  ['orbit','双轨采样',1,'playdate','靠近光点时切换轨道。收集绿色样本，避开红色干扰。','action:换轨'],
  ['balance','浮台平衡',1,'bitzee','左右微调浮台，保持光点在安全区域内。','left:压左,right:压右'],
  ['catch','气流快递',1,'makecode','左右移动接住包裹，躲开红色石块。','left:向左,right:向右'],
  ['water','滴灌花床',2,'js13k','移动光标并浇水。短线指示水管方向，浇水翻转本格和沿水管相邻的两格。让整块花床开花。','left,right,up,down,action:浇水'],
  ['fog','雾港邮路',2,'makecode','沿通道送信，先取三封信，再走到出口。','left,right,up,down'],
  ['weave','织带排纹',2,'bitzee','切换活动色线，逐格织出上方图案。','alt:换线,action:落针'],
  ['sum','能量配额',2,'js13k','依次把能量块加入或扣除，最后恰好达到目标数。','left:扣除,right:加入'],
  ['circuit','灯墙布线',2,'makecode','移动光标并旋转管线，从左上入口接通右下出口。','left,right,up,down,action:旋转'],
  ['cargo','行李分拣',2,'js13k','移动框选位置，交换相邻两件行李，按编号排好。','left,right,action:交换'],
  ['rhythm','节奏邮戳',3,'po','左右选拍，反复按写音切换三种音色与空拍，复现上方节奏谱。','left:上一格,right:下一格,action:写音'],
  ['paint','半幅拼花',3,'bitzee','在右半边盖章，补出与左半边对称的图案。','left,right,up,down,action:盖章'],
  ['pet','苔岛照料',4,'tamagotchi','在有限步数内调好湿度、光照和土壤，让三项同时达标。','left:喷水,action:照灯,right:松土'],
  ['mix','三色调光',3,'po','给三路灯分别加一档，使合成颜色和三条数值都与样本一致。','left:红,action:绿,right:蓝']
].map(([id,name,category,source,guide,keys])=>({
  id,name,category,source,guide,
  controls:keys.split(',').map(spec=>{const [id,label]=spec.split(':');return {id,key:input[id][0],label:label||input[id][1]};})
}));

const locations = [
  '晴湾','浅滩','风车坡','白石桥','雨巷','云台','山茶谷','苔径','珊瑚站','琥珀岛',
  '银杉林','星屿','回声港','玻璃湾','北风角','极光站','月潮岸','暮色塔','碎星带','黎明环'
];
export const classicWebItems = locations.flatMap((site,index)=>families.map((family,familyIndex)=>{
  const typeId=family.id+'-'+(index+1);
  return {
    id:'web:'+typeId,typeId,kind:'prototype',source:'web',group:'games',
    family:family.id,familyName:family.name,category:family.category,reference:family.source,
    index,seed:(familyIndex+1)*24191+(index+1)*19733,
    name:family.name+' · '+site,description:family.guide,guide:family.guide,controls:family.controls,
    image:'./assets/web-challenges/'+typeId+'.webp'
  };
}));
export const webItems=[...watchItems,...classicWebItems];
export const webByType = new Map(webItems.map(item=>[item.typeId,item]));
