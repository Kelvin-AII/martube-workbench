const keys={
  left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',
  action:'Space',alt:'KeyB'
};
export const toolGroups=['时间与提醒','计数与记录','计算与换算','随身工具'];
const tools=[
  ['countdown',0,'倒计时','可设分秒，支持开始、暂停、复位和到时提醒。','left:－,right:＋,action:开始／暂停,alt:设置'],
  ['stopwatch',0,'秒表','正向计时，记录分段成绩，暂停后可继续或清零。','left:分段／清零,right:看分段,action:开始／暂停'],
  ['focus',0,'番茄专注钟','交替安排专注和休息，显示完成轮数。','left:－,right:＋,action:开始／暂停,alt:设置'],
  ['interval',0,'训练间歇钟','可设运动、休息时长和组数，到点自动切换。','left:－,right:＋,action:开始／暂停,alt:设置'],
  ['repeat',0,'循环提醒','每隔一段时间提示一次，并累计已完成的间隔。','left:－,right:＋,action:开始／暂停,alt:设置'],
  ['alarm',0,'口袋闹钟','设置本地时间，工具打开时到点在屏幕上提醒。','left:－,right:＋,action:开关闹钟,alt:设置'],
  ['world',0,'世界时钟','切换 12 个城市，显示当地时间和日期。','left:上一城市,right:下一城市'],
  ['clock',0,'时钟与日期','显示本地时间和星期，一键切换 12／24 小时制。','action:切换制式'],
  ['calendar',0,'口袋日历','查看月历、标记今天，左右翻月并一键回到本月。','left:上一月,right:下一月,action:回到今天'],
  ['days',0,'纪念日倒数','设定目标日期，查看剩余或已经过去的天数。','left:－,right:＋,action:下一项,alt:设置'],
  ['tally',1,'计数器','快速加一、减一或清零，自动保留当前计数。','left:减一,action:加一,right:清零'],
  ['score',1,'双人记分牌','分别为两侧加分，支持撤销上一次加分和清零。','left:A 加分,right:B 加分,action:撤销,alt:清零'],
  ['goal',1,'目标进度','设置一个次数目标，逐次登记并查看完成比例。','left:减一次,right:目标＋5,action:记录一次,alt:设置目标'],
  ['water',1,'饮水记录','按毫升登记当日饮水，可撤销并调整每次饮水量。','left:撤销,right:加 50 mL,action:记录,alt:设置'],
  ['checklist',1,'随身清单','出门、工作、旅行三组清单，逐项勾选并保留进度。','left:上一项,right:下一项,action:勾选,alt:换清单'],
  ['habit',1,'七日打卡','为最近七天补记或取消打卡，显示本周进度。','left:前一天,right:后一天,action:打卡'],
  ['calculator',2,'计算器','基础四则与小数运算，触屏点键或用方向键选键。','left,right,up,down,action:选中'],
  ['convert',2,'单位换算','换算长度、重量、温度、速度和容量。','left:－,right:＋,action:反向换算,alt:换单位'],
  ['split',2,'AA 分账','输入总额、人数和可选服务费，计算人均金额。','left:－,right:＋,action:下一项'],
  ['discount',2,'折后价','输入原价与优惠比例，查看到手价和减免金额。','left:－,right:＋,action:下一项'],
  ['pace',2,'跑步配速','输入距离与用时，计算每公里配速和速度。','left:－,right:＋,action:下一项'],
  ['scale',2,'比例缩放','更改原宽、原高和缩放百分比，算出新尺寸。','left:－,right:＋,action:下一项'],
  ['radix',2,'进制换算','输入十进制整数，实时显示二进制和十六进制。','left:－,right:＋,action:换步长,alt:清零'],
  ['metro',3,'节拍器','设定 BPM 和每小节拍数，可用闪点或提示音跟拍。','left:－,right:＋,action:开始／停止,alt:设置'],
  ['tap',3,'敲拍测速','连续敲击测算 BPM，用近几拍的间隔平滑结果。','action:敲拍,left:清除'],
  ['light',3,'屏幕灯','屏幕发光，可调亮度并在暖白、冷白之间切换。','left:调暗,right:调亮,action:开关,alt:换色'],
  ['breath',3,'呼吸节奏','用光圈跟随吸气和呼气节奏，可切换节奏。','left:上一节奏,right:下一节奏,action:开始／暂停'],
  ['color',3,'RGB 调色','调整红绿蓝三路数值，查看实时颜色和 HEX 色号。','left:－,right:＋,action:换通道,alt:换步长']
];
export const toolItems=tools.map(([typeId,category,name,description,controls])=>({
  id:'tool:'+typeId,typeId,category,name,description,source:'tool',kind:'prototype',group:'tools',
  guide:description,
  image:'./assets/tool-covers/'+typeId+'.webp',
  controls:controls.split(',').map(spec=>{
    const [id,label]=spec.split(':');
    return {id,key:keys[id],label:label||({left:'左',right:'右',up:'上',down:'下'})[id]};
  })
}));
export const toolByType=new Map(toolItems.map(item=>[item.typeId,item]));
