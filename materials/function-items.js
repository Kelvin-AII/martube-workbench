import {drawMark,drawMarkStage,markPalette} from './xiaomark.js?v=xiaomark1';
export const functionItems=[
 {id:'function:lot',name:'抽签',description:'摇出一支小签，也可以写下自己的备选项。',functionType:'lot',image:'./assets/functions/lot.webp?v=xiaomark1',action:'抽一支签'},
 {id:'function:answers',name:'答案之书',description:'想好一个问题，翻开一页，收下一句回答。',functionType:'answers',image:'./assets/functions/answers.webp?v=xiaomark1',action:'翻开答案'},
 {id:'function:woodfish',name:'敲木鱼',description:'轻敲一下，给忙碌的思绪留一点安静。',functionType:'woodfish',image:'./assets/functions/woodfish.webp?v=xiaomark1',action:'敲一下'}
].map((item,variant)=>({...item,group:'functions',category:'function-tools',kind:'functional',variant,duration:12,loop:true}));
const answers=['先迈出一小步','给自己一点时间','相信你的判断','换一个角度看看','现在就可以开始','先休息，再决定','把想法说出来','值得认真尝试','不必急着回答','听听内心的声音','简单一点就好','顺其自然'];
const lots=['今日宜放松','大胆试一次','好事在路上','慢慢来也很好','给自己一点勇气','留一点时间给喜欢的事'];
export function interactFunction(item,state,index=0,options={}){
 if(index===1){state.count=0;state.result='';return}
 if(item.functionType==='woodfish'){state.result='功德 +1';return}
 const custom=String(options.text||'').split('\n').map(s=>s.trim()).filter(Boolean);
 const choices=custom.length?custom:item.functionType==='answers'?answers:lots;
 const alternatives=choices.filter(s=>s!==state.result);
 const candidates=alternatives.length?alternatives:choices;
 state.result=candidates[Math.floor(Math.random()*candidates.length)];
}
const text=(c,value,x,y,size,color)=>{c.fillStyle=color;c.font=`500 ${size}px "PingFang SC",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(value),x,y,270)};
const shape=(c,x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
export function drawFunction(c,item,t,state){
 c.save();c.setTransform(c.canvas.width/320,0,0,c.canvas.height/320,0,0);
 drawMarkStage(c,1);const age=t-(state.at??-99),pulse=state.count?Math.max(0,1-age/.5):0;
 const pose={lot:3,answers:4,woodfish:5}[item.functionType];
 c.save();c.translate(160,145);c.rotate(item.functionType==='lot'?Math.sin(age*24)*pulse*.045:item.functionType==='answers'?pulse*.04:0);c.scale(1+pulse*.025,1-pulse*.03);drawMark(c,-143,-126,286,250,pose);c.restore();
 shape(c,22,264,276,41,14,'#fffdf3ed');
 if(item.functionType==='woodfish'){text(c,String(state.count||0),160,284,25,markPalette.ink);if(pulse)text(c,'功德 +1',160,42-pulse*8,16,markPalette.ink)}
 else text(c,state.result||(item.functionType==='lot'?'今天会抽到什么呢？':'带着一个问题，轻轻翻开'),160,284,state.result?17:13,markPalette.ink);
 c.restore();
}
