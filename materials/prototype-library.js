import {wageItem} from './wage-item.js?v=wage1';
import {koiItems} from './koi-items.js?v=koi1';
import {tossItem} from './pairing-item.js?v=toss1';
import {gestureItem} from './gesture-item.js?v=idea1';
import {toolItems} from './tool-items.js?v=tools1';
import {webItems} from './web-challenges.js?v=watch1';
import {pixelGames} from './pixel-index.js';
import {pinguItem,pinguMaterials} from './pingu/player.js';

const directionKeys = {
  up: {key:'ArrowUp',label:'上'},
  down: {key:'ArrowDown',label:'下'},
  left: {key:'ArrowLeft',label:'左'},
  right: {key:'ArrowRight',label:'右'},
};
const directions = Object.keys(directionKeys);
const direction = (id,label) => ({id,...directionKeys[id],...(label ? {label} : {})});
const action = label => ({id:'action',label,key:'Space'});

const jiwaControls = [
  {id:'a',label:'选择',key:'KeyA'},
  {id:'b',label:'确认',key:'Space'},
  {id:'c',label:'返回',key:'KeyD'},
];
const camera = {id:'photo',label:'拍照',key:'KeyP'};
const frogItems = [
  ['room','吉蛙的小周末','在家读书、逛逛或进入投喂与睡眠。'],
  ['drink','吉蛙调饮小店','按配方挑原料，摇一杯饮料，出售后获得金币。'],
  ['pond','吉蛙荷塘跳跳','按确认跳荷叶，每跳四片获得金币。'],
  ['shop','吉蛙抽卡商店','花金币抽取食物和装饰，打开卡片即可查看奖励。'],
  ['feed','吉蛙喂食厨房','摘草莓、烤饼干、冲茶，再把食物递给吉蛙。'],
  ['wardrobe','吉蛙衣橱','试穿从卡池抽到的帽子、耳机与衣服。'],
  ['map','吉蛙出门地图','从小镇地图选择调饮店、商店、荷塘或回家。'],
  ['sleep','吉蛙睡觉','守着吉蛙在床上休息，点屏幕或按确认叫醒。'],
  ['album','吉蛙周末相册','查看在工作台为吉蛙拍的照片。本次浏览会话中随各功能共享。'],
  ['stats','吉蛙档案','查看吉蛙的精力、饱食、快乐和金币。'],
];
const pinguEntries = [
  ['sand','Pingu 重力流沙','拖动屏幕或按方向键，让流沙沿着重力滚动。','interaction',directions.map(id=>direction(id)),'./assets/devices/pingu-sand.jpg'],
  ['food','Pingu 今天吃什么','点击小企鹅或按机身按钮，转出今天的菜单。','interaction',[action('转动')],'./prototypes/pingu/assets/pingu-spinner.webp'],
  ['wallpaper','Pingu 换壁纸','保留原来的三张壁纸和时钟，滑动屏幕或按左右键换图。','worlds',[direction('left','上一张'),direction('right','下一张')],'./prototypes/pingu/assets/pingu-kitchen.webp'],
  ['volume','Pingu 音量设置','拖动音量滑杆，也可用机身按钮降低、提高音量或静音。','interaction',[direction('left','降低'),direction('right','提高'),action('静音')],'./assets/devices/pingu-volume.jpg'],
];
const prototype = (source,id,name,description,options) => ({
  id:source+':'+id, typeId:id, source, kind:'prototype', name, description,
  guide:description, ...options,
});
export const prototypeItems = [
  ...webItems,
  ...toolItems,
  ...koiItems,
  gestureItem,
  tossItem,
  wageItem,
  ...pixelGames.map(({id,title,description,keys,action:label})=>prototype('pixel',id,title,description,{
    group:'games', controls:keys.map(key=>key==='action'?action(label):direction(key)),
    image:'./prototypes/pixel/covers/'+id+'.jpg',
  })),
  ...frogItems.map(([id,title,description])=>prototype('jiwa',id,title,description,{
    group:'games',controls:id==='room'?[...jiwaControls,camera]:jiwaControls,
    image:'./prototypes/jiwa/covers/'+id+'.jpg',
  })),
  ...pinguEntries.map(([id,title,description,group,controls,image])=>prototype('pingu',id,title,description,{
    group,controls,image,
  })),
];

export const pinguBallItems = [pinguItem,...pinguMaterials.map(material=>({
  ...pinguItem,id:'pingu-ball:'+material.id,material:material.id,name:material.name,
  description:material.description,image:material.image
}))];

export const isGameItem = item => item?.group === 'games';
export const isFrameItem = item => item?.kind === 'game' || item?.kind === 'prototype';

export function prototypeFrameUrl(item) {
  if(item.id===wageItem.id)return './prototypes/idea/wage.html?embed=1';
  if(item.id===tossItem.id)return './prototypes/idea/pairing.html?embed=1';
  const base='./prototypes/'+item.source+'/index.html';
  if(item.source==='pixel')return base+'?embed=1#'+encodeURIComponent(item.typeId);
  return base+'?embed=1&component='+encodeURIComponent(item.typeId);
}
