import {functionItems} from './function-items.js?v=xiaomark1';
import {sensoryItems} from './sensory-catalog.js';
export const groups = [
 {id:'games',name:'素材库',en:'PLAY',icon:'game',color:'#d4ef76',description:'经典小游戏、像素游戏，以及你已有的吉蛙和 Pingu 玩法。',href:'#library/games',count:300},
 {id:'functions',name:'功能模块',en:'LITTLE RITUALS',icon:'spark',color:'#ead8b9',description:'抽签、答案之书、敲木鱼，还有日常的小选择。'},
 {id:'interaction',name:'解压库',en:'TOUCH',icon:'touch',color:'#f3c8e6',description:'100 个市场灵感新互动，探索切削、清洁、剥离、收纳与物理玩具。'},
 {id:'music',name:'音乐与歌词',en:'RHYTHM',icon:'music',color:'#c6b8fa',description:'让旋律有形状，让每一句歌词动起来。'},
 {id:'worlds',name:'场景与生态',en:'WORLDS',icon:'world',color:'#b7dfda',description:'一扇小小的窗，装下一个缓慢生长的世界。'},
 {id:'life',name:'生活与情感',en:'EVERYDAY',icon:'heart',color:'#bcd0fa',description:'日常提醒、情绪表达，还有想送给你的话。'},
 {id:'visual',name:'视觉组件',en:'VISUALS',icon:'spark',color:'#d1d1e9',description:'材质、边框、转场，让内容拥有自己的风格。'}
];
// Every entry is a working procedural demo, rather than a claimed downloadable asset pack.
const rows = [
 ['music','spectrum','音乐动效','跟随节拍变化的图形；上传音乐后使用真实音频频谱。',['律动音柱','轨道光环','星尘节奏'],'spectrum'],
 ['music','lyrics','歌词动效','原创示例歌词，可编辑文本或导入带时间戳的 LRC。',['逐字点亮','漂浮歌词','打字机'],'lyrics'],
 ['music','stage','音乐舞台','用不同的舞台布景呈现一段旋律。',['卧室唱片','迷你演唱会','口袋 DJ'],'stage'],
 ['music','voice','声音可视化角色','角色、花朵和小鱼随声音能量改变动作。',['会唱歌的小怪兽','节奏花朵','鼓点鱼群'],'voice'],
 ['worlds','scene','氛围场景','适合放在桌上慢慢观看的循环动态画面。',['雨天窗边','星夜露营','海边日落'],'scene'],
 ['worlds','ecology','微型生态','用一个按键，让小世界继续生长。',['发光蘑菇林','口袋水族箱','一粒种子的旅程'],'ecology'],
 ['interaction','squish','捏捏球','按住揉捏、拖动拉伸，松开后软软地弹回原样。',['蜜桃软团子','薄荷兔兔球','星光软糖球'],'squish'],
 ['interaction','sand','重力流沙','在玻璃圆盘上拖动改变重力方向，或翻转沙盘。支持手机重力感应。',['日落流沙','薄荷海岸','星河流沙'],'sand'],
 ['interaction','trigger','触发互动','以屏幕按钮模拟实体玩具的触发信号。',['摇一摇星星','拍醒小伙伴','长按蓄力'],'trigger'],
 ['interaction','mechanism','电子机关','触发、等待、揭晓，给每一次点击一个小仪式。',['星球扭蛋机','翻牌小惊喜','迷你保险箱'],'mechanism'],
 ['interaction','fidget','解压反馈','不同的形变、节奏和触碰反馈。',['果冻按压','泡泡消消乐','弹簧小宇宙'],'fidget'],
 ['functions','random','抽签与随机惊喜','随机选择，无预测含义；可以输入自己的备选项。',['好运小转盘','今天吃什么 · 午餐选择器','口袋小挑战'],'random'],
 ['interaction','easter','隐藏彩蛋','尝试连续点击或输入屏幕上的按键序列。',['星星暗号','敲门小访客','午夜小礼物'],'easter'],
 ['interaction','drawing','像素画与创作','在小屏上画一幅属于自己的图，支持导出。',['像素涂鸦','星星印章','表情拼贴'],'drawing'],
 ['interaction','duo','双机互动','两个虚拟屏幕演示双机配合，未连接实体设备。',['隔空传爱心','朋友打招呼','口袋合奏'],'duo'],
 ['life','tools','生活小工具','可操作的时钟、专注倒计时与提醒倒计时。',['像素时钟','口袋专注钟','喝水小提醒'],'tools'],
 ['life','mood','情绪表达','把此刻的心情，放在小屏幕上。',['社交电量','今天的心情','脑内加载中'],'mood'],
 ['life','ritual','鼓励与仪式','为开始、完成和告别，准备一小段专属画面。',['出门打气','完成小庆祝','睡前晚安'],'ritual'],
 ['life','message','留言与传情','编辑一句话，再用一段动效把它送出来。',['星光信封','爱心电报','角色递信'],'message'],
 ['life','memory','纪念与回忆','上传本机照片或设置日期，做一份私人纪念。',['口袋照片框','纪念日倒数','回忆胶片'],'memory'],
 ['life','breathing','呼吸与放松','跟着舒缓的视觉节奏，给自己一小段休息时间。',['花朵呼吸','潮汐呼吸','气球呼吸'],'breathing'],
 ['visual','material','材质与物理动效','可叠加使用的程序化动态纹理。',['流动水波','微光流沙','轻盈烟雾'],'material'],
 ['visual','frame','屏幕边框与装饰','把同一份内容装进不同的小窗口。',['复古小电视','宇航舷窗','口袋相框'],'frame'],
 ['visual','transition','转场与揭晓','点击重播，观察完整进入、揭晓和退出过程。',['舞台拉幕','星光散开','翻页时刻'],'transition'],
 ['visual','device','开关机与状态','把设备的每一个状态也做成有趣的画面。',['开机欢迎','充电小宇宙','困了就休眠'],'device']
];
const originalCategories = rows.map(([group,id,name,description,titles,kind])=>({group,id,name,description,kind,items:titles.map((name,variant)=>({id:`${id}-${variant}`,category:id,group,kind,name,variant,duration:kind==='tools'?60:12,loop:!['mechanism','transition','theater','easter','random'].includes(kind)}))}));
const replaced=new Set(['squish-0','squish-1','squish-2','fidget-0','fidget-1']);
const collectedCategories=[{id:'function-tools',group:'functions',name:'日常小功能',description:'抽签、翻书和敲击计数。',kind:'functional',items:functionItems},...originalCategories.map(c=>({...c,items:c.items.filter(i=>!replaced.has(i.id))})).filter(c=>c.items.length),...sensoryItems.map(i=>({id:i.category,group:i.group,name:i.family,description:i.description,kind:i.kind,items:[i]}))];
export const categories=[...collectedCategories.reduce((map,c)=>{if(map.has(c.id))map.get(c.id).items.push(...c.items);else map.set(c.id,{...c,items:[...c.items]});return map},new Map()).values()];
export const items=categories.flatMap(c=>c.items);
export const recipes=[
 {id:'pet',name:'口袋音乐宠物',description:'角色会跟着音乐跳舞，歌词在星空里慢慢亮起。',background:'stars',character:true,lyrics:true,visualizer:true,color:'#c6b8fa'},
 {id:'calm',name:'口袋解压机',description:'按一下，小团子弹跳；粒子和声音一起回应。',background:'plain',character:true,lyrics:false,visualizer:false,color:'#f3c8e6'},
 {id:'world',name:'口袋小世界',description:'雨天的小房间，住着一个慢慢呼吸的伙伴。',background:'rain',character:true,lyrics:false,visualizer:false,color:'#b7dfda'},
 {id:'friend',name:'口袋情绪搭子',description:'用角色和一句话，表达今天的心情。',background:'plain',character:true,lyrics:true,visualizer:false,color:'#ffc1a7'},
 {id:'gift',name:'口袋纪念礼物',description:'把一句留言、一片星空和一个日期放进口袋。',background:'stars',character:false,lyrics:true,visualizer:false,color:'#bcd0fa'},
 {id:'show',name:'口袋迷你剧场',description:'让角色在小舞台上，演一段自己的故事。',background:'sunset',character:true,lyrics:false,visualizer:true,color:'#f4db94'}
];
