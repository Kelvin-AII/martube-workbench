export const modelOptions = [
  ['martube-round','MarTUBE 圆形主机'],
  ['martube-square','MarTUBE 方形主机'],
  ['jiwa','审美吉蛙方屏机'],
  ['pingu-classic','Pingu 经典捏捏机'],
  ['pingu-round','Pingu 圆形捏捏机'],
  ['pocket','口袋机'],['console','迷你掌机'],['apple','苹果壳'],['pebble','鹅卵石']
];

export const featuredModels = [
  {id:'martube-round',name:'MarTUBE 圆形主机',shape:'round',asset:'./assets/devices/martube-round.png',form:'圆润挂件外壳'},
  {id:'martube-square',name:'MarTUBE 方形主机',shape:'square',asset:'./assets/devices/martube-square.png',form:'奶油面板、方屏'},
  {id:'jiwa',name:'审美吉蛙方屏机',shape:'square',asset:'./prototypes/jiwa/assets/shell.png',form:'粉、黄、蓝三键'},
];
export const preferredShape = id => featuredModels.find(model=>model.id===id)?.shape ||
  ({'pingu-round':'round','pingu-classic':'round','console':'wide'}[id]);
