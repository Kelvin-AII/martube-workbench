export const koiGroups=['每日仪式','趣味预感','生活选择','小小心愿'];
const entries=[
  ['color',0,'今日幸运色','揭开一天一换的色卡，顺手领一个小灵感。','color','揭开'],
  ['weather',0,'心情天气','选一选此刻的心情，换成一张小马克天气图。','weather','确认',true],
  ['quest',0,'今日好运任务','每天领取一件小事，做完回来盖章。','quest','领取／盖章'],
  ['capsule',0,'口袋锦鲤扭蛋','转三下再开盒，每日收集一枚锦鲤徽章。','capsule','转动'],
  ['cards',0,'三张锦鲤牌','翻出三个象征，拼成今天的灵感短句。','cards','翻下一张'],
  ['shells',1,'贝壳藏珠','猜珍珠藏在哪个贝壳里，三轮累计命中。','shells','揭晓',true],
  ['highlow',1,'珍珠大小局','看到一颗珍珠后，猜下一颗更大还是更小。','pearls','揭晓',true],
  ['flash',1,'星光记数','看完神秘闪光，再猜星星闪了几次。','flash','开始／确认',true],
  ['comet',1,'接住好运星','小星滑过光圈时按下，看看你离圆心多近。','comet','启动／接星'],
  ['warmer',1,'好运寻宝','在九格沙滩找宝物，根据冷热提示缩小范围。','warmer','挖这里',true],
  ['lunch',2,'午饭擂台','从四种午饭里两两选，最后留下最想吃的。','lunch','选它',true],
  ['path',2,'三岔路散步','选路线、随身物和停留方式，走出一段微故事。','path','往这走',true],
  ['quiz',2,'今天像哪条鱼','回答四道日常选择题，看看今天的小鱼画像。','quiz','下一题',true],
  ['match',2,'双人默契波','轮流用同一台设备秘密选图案，猜猜能对上几次。','match','确认',true],
  ['pond',3,'锦鲤来访','记住三枚鱼饵的顺序，投喂成功召来小鱼。','pond','投喂',true],
  ['lantern',3,'放飞小心愿','跟随变大的光圈慢慢呼吸三轮，再放飞一盏灯。','lantern','点亮／放飞'],
  ['seal',3,'口袋护身符','挑三个印记，亲手排出一张自己的祝福卡。','seal','盖章',true],
  ['bottle',3,'给明天的漂流瓶','封存一句给自己的话，到下一个日历日再打开。','bottle','封存／打开',true],
];
const choices=[{id:'left',key:'ArrowLeft',label:'向左'},{id:'right',key:'ArrowRight',label:'向右'}];
export const koiItems=entries.map(([typeId,category,name,description,scene,label,select])=>({
  id:'koi:'+typeId,typeId,name,description,guide:description+' · 趣味体验',scene,category,
  source:'koi',kind:'prototype',group:'games',
  image:'./assets/koi-covers/'+typeId+'.webp',
  controls:[...(select?choices:[]),{id:'action',key:'Space',label}]
}));
export const koiByType=new Map(koiItems.map(item=>[item.typeId,item]));
