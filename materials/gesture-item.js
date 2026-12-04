export const gestures=[
  {id:'palm',model:'Open_Palm',name:'张开手掌',effect:'开彩虹',symbol:'✋',key:'Digit1'},
  {id:'fist',model:'Closed_Fist',name:'握拳',effect:'云朵缩成球',symbol:'✊',key:'Digit2'},
  {id:'victory',model:'Victory',name:'剪刀手',effect:'放星星烟花',symbol:'✌️',key:'Digit3'},
  {id:'thumb',model:'Thumb_Up',name:'竖起拇指',effect:'飘出爱心',symbol:'👍',key:'Digit4'},
  {id:'point',model:'Pointing_Up',name:'食指向上',effect:'引路星跟手移动',symbol:'☝️',key:'Digit5'}
];
export const gestureItem={
  id:'idea:gesture',typeId:'gesture',kind:'prototype',source:'idea',group:'interaction',
  name:'小马克手势实验',
  description:'用手势触发彩虹、星星和爱心。点按可模拟，也能开启摄像头识别。',
  guide:'用左右键选手势，按确认预览。食指可以带着星星移动。',
  image:'./assets/brand/gesture-lab.webp',
  controls:[
    {id:'left',key:'ArrowLeft',label:'上一手势'},
    {id:'right',key:'ArrowRight',label:'下一手势'},
    {id:'action',key:'Space',label:'触发效果'},
    {id:'camera',key:'KeyC',label:'开关摄像头'}
  ]
};
