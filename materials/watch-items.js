const store=(id,region='us')=>'https://apps.apple.com/'+region+'/app/id'+id+'?platform=watch';
export const watchCharts=[
  ['美国免费榜','https://apps.apple.com/us/watch/charts/6014?chart=top-free'],
  ['美国付费榜','https://apps.apple.com/us/watch/charts/6014?chart=top-paid'],
  ['中国大陆免费榜','https://apps.apple.com/cn/watch/charts/6014?chart=top-free'],
  ['印度付费榜','https://apps.apple.com/in/watch/charts/6014?chart=top-paid'],
];
export const watchSources={
  monster:{name:'Monster Sip',chart:'用户分享 · 小红书「浅野绿」',url:store(6834526294,'tw'),post:'https://www.rednote.com/discovery/item/6afdb00e000000001c030d81',adaptation:'表冠调节流量 → 按住开阀、松手交杯，加入气泡消退和不同杯量。'},
  arcadia:{name:'Arcadia',chart:'美国付费第 1',url:store(1479608271),adaptation:'快速进入不同规则的短局，机身只留一个动作键。'},
  games:{name:'Games for Watch',chart:'美国免费第 6',url:store(987241690),adaptation:'参考短时记忆和反应挑战。'},
  stacky:{name:'Stacky Bird',chart:'美国免费第 16',url:store(1499304256),adaptation:'从按键叠高延伸到风筝的气流高度控制。'},
  happy:{name:'Happy Rise',chart:'美国免费第 9',url:store(1039686457),adaptation:'短按的上升反馈。'},
  square:{name:'Square Bird Watch',chart:'美国免费第 13',url:store(1070130885),adaptation:'连续障碍需要观察与预判。'},
  bird:{name:'Bird Watch Game',chart:'中国大陆免费第 2',url:store(1491111489,'cn'),adaptation:'屏上少量元素和直接的升降反馈。'},
  jupiter:{name:'Jupiter Attack',chart:'美国付费第 5',url:store(1475755775),adaptation:'小屏射击节奏 → 自动横移，单键闪光拦截。'},
  kepler:{name:'Kepler Attack',chart:'美国付费第 8',url:store(1441234645),adaptation:'环形布局与四周来物 → 按键翻向的传球挑战。'},
  pinball:{name:'Watch Pinball',chart:'美国付费第 11',url:store(6822812366),adaptation:'按键击球反馈 → 磁门相位与电荷翻转。'},
  solar:{name:'Solar Dash',chart:'美国付费第 17',url:store(1576275208),adaptation:'接近障碍时做短操作，保持速度感。'},
  block:{name:'Block Blast for Watch',chart:'美国付费第 22',url:store(6746139030),adaptation:'紧凑方格 → 单键落下板块，配齐两层。'},
  neko:{name:'Neko Atsume',chart:'美国免费第 17',url:store(923917775),adaptation:'放置物品、等待角色来访 → 给院子布置三样物品。'},
  balance:{name:'Perfect Balance',chart:'美国免费第 24',url:store(1575171188),adaptation:'平衡反馈 → 按住和松开分别施加反向作用力。'},
  round:{name:'Touch Round',chart:'美国免费第 25',url:store(1472880777),adaptation:'同一输入转弯 → 自动选择方向、按键确认的单键迷宫。'},
  fish:{name:'Fish in a Watch',chart:'印度付费第 5',url:store(1454215856,'in'),adaptation:'小屏钓鱼 → 用同一个键交替收线和放松。'},
  lifeline:{name:'Lifeline',chart:'印度付费第 7',url:store(982354972,'in'),adaptation:'短文本与分支选择 → 一段原创岛屿夜班故事。'},
  brainess:{name:'Brainess',chart:'印度付费第 9',url:store(982836020,'in'),adaptation:'短时脑力挑战 → 单键选出速算答案。'},
  rules:{name:'Rules!',chart:'印度付费第 11',url:store(840811083,'in'),adaptation:'记住提示再操作 → 顺序复现三轮颜色。'},
  bandit:{name:'Pocket Bandit',chart:'印度付费第 12',url:store(1185830542,'in'),adaptation:'用接近程度提示开锁 → 单键输入与确定性线索。'},
  minute:{name:'Elementary Minute',chart:'印度付费第 18',url:store(889417668,'in'),adaptation:'用很短的回合组织问答。'},
  billiard:{name:'Billiard Wear',chart:'中国大陆免费第 4',url:store(1482734819,'cn'),adaptation:'击球力度决定停点 → 在冰面把石头推上圆靶。'},
  balloon:{name:'Balloon pop party',chart:'中国大陆免费第 20',url:store(1581074329,'cn'),adaptation:'气球的即时反馈 → 关卡间的升降反馈。'},
};

const entries=[
  ['sip','小马克气泡吧',0,'monster','按住倒饮料，松手交杯。看准刻度，泡沫也会影响读数。','按住倒／松手交杯',['Monster Sip','倒饮料','倒汽水','小红书']],
  ['kite','风筝穿云',1,'stacky','按住上升、松开下降，把风筝带过六个云洞。','拉线／放线',['Happy Rise','Square Bird Watch','Bird Watch Game','Balloon pop party']],
  ['jump','云台跳跳',0,'happy','小马克自动往前跑，按一下跳过断开的云台。','跳跃',['Arcadia','Bird Watch Game']],
  ['lock','月井开匣',2,'bandit','短按换数字，长按试锁。根据偏高或偏低的提示找出三枚密码。','短按换数／长按试锁',[]],
  ['pin','磁门弹珠',1,'pinball','按键翻转电荷，让弹珠穿过对应颜色的磁门。','翻转电荷',['Watch Pinball']],
  ['pulse','极光拦截',0,'jupiter','探头自动巡航。对齐落下的光球时，按一下把它拦住。','拦截',['Solar Dash']],
  ['maze','灯塔小径',2,'round','路口箭头自动轮转，按一下沿当前方向走。收齐信号再到灯塔。','沿箭头走',[]],
  ['blocks','云砖配齐',2,'block','砖块横向往复。按键落砖，配齐两层。','落砖',['Arcadia']],
  ['story','月岛夜班',2,'lifeline','短按换选项，长按决定。用四次选择走完岛上的夜班故事。','短按切换／长按决定',[]],
  ['curl','海盐冰壶',1,'billiard','按住推力，松手滑出。根据每轮的冰面摩擦，把冰壶停在靶心。','蓄力／放石',[]],
  ['math','星星速算',2,'brainess','短按换答案，长按确认。完成五道小算式。','短按换答／长按确认',['Elementary Minute']],
  ['tilt','月面平衡',1,'balance','按住向右倾，松手向左倾。守住八枚月尘采样点。','倾斜／回倾',[]],
  ['yard','窗边小客人',4,'neko','短按挑物件、长按摆下，根据访客留下的三条线索布置院子。','短按挑选／长按摆放',[]],
  ['fish','泡泡垂钓',1,'fish','按住收线，松开缓和拉力。在鱼线过紧前放松。','收线／放松',[]],
  ['memory','萤火排队',2,'rules','记住灯闪的顺序。短按选灯、长按点亮，过三轮。','短按切换／长按点亮',['Games for Watch']],
  ['orbit','星环传球',0,'kepler','球在环上自动走，一键翻向。收集亮点，躲开暗色站。','翻向',['Games for Watch','Tricky Circle']],
];
export const watchFamilies=entries.map(([id,name])=>({id:'watch-'+id,name}));
export const watchItems=entries.map(([id,name,category,reference,description,label,aliases],index)=>{
  const family='watch-'+id,typeId=family+'-1';
  return {id:'web:'+typeId,typeId,kind:'prototype',source:'web',group:'games',series:'watch',
    family,familyName:name,category,reference,index,seed:35213+7919*index,
    name,description,guide:description,aliases:['Apple Watch','苹果手表',watchSources[reference].name,...aliases],
    controls:[{id:'action',key:'Space',label}],image:'./assets/watch-challenges/'+id+'.webp'};
});
