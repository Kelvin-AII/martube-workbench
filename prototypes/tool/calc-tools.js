import {clamp,cycle,duration} from './time-tools.js';
const compact=(v,places=3)=>Number.isFinite(v)?String(Number(v.toFixed(places))):'无法计算';
const field=(key,label,min,max,step=1)=>({key,label,min,max,step});
export function changeField(state,field,direction){
  const max=typeof field.max==='function'?field.max(state):field.max;
  const min=typeof field.min==='function'?field.min(state):field.min;
  state[field.key]=clamp(Number((state[field.key]+direction*(field.step||1)).toFixed(6)),min,max);
}
function numericTool(initial,fields,calculate){
  return {
    create:()=>({...initial,index:0}),
    press(s,key){
      if(key==='action'){s.index=cycle(s.index+1,fields.length);return;}
      changeField(s,fields[s.index],key==='left'?-1:1);
    },
    view(s){return {...calculate(s),fields:fields.map(field=>({label:field.label,value:s[field.key]})),index:s.index};}
  };
}
const keypad=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+','清除','退格','(',')'];
const precedences={'+':1,'−':1,'×':2,'÷':2};
export function evaluateExpression(expression){
  const tokens=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)|[+−×÷()]/g)||[];
  if(tokens.join('')!==expression)throw Error('输入不完整');
  let index=0;
  function primary(){
    const token=tokens[index++];
    if(token==='−')return -primary();
    if(token==='+')return primary();
    if(token==='('){const result=read(0);if(tokens[index++]!==')')throw Error('缺少括号');return result;}
    if(token===undefined||!/^\d|^\.\d/.test(token))throw Error('输入不完整');
    return Number(token);
  }
  function read(minimum){
    let value=primary();
    while((precedences[tokens[index]]||0)>minimum){
      const symbol=tokens[index++],right=read(precedences[symbol]);
      if(symbol==='+')value+=right;
      if(symbol==='−')value-=right;
      if(symbol==='×')value*=right;
      if(symbol==='÷')value/=right;
    }
    return value;
  }
  const value=read(0);
  if(index!==tokens.length)throw Error('输入不完整');
  if(!Number.isFinite(value))throw Error('不能除以零');
  return value;
}
const calculator={
  create:()=>({expr:'',result:'',index:0,complete:false}),
  touch(s,index){s.index=index;this.type(s,keypad[index]);},
  type(s,token){
    if(!keypad.includes(token))return false;
    if(token==='清除'){s.expr='';s.result='';s.complete=false;}
    else if(token==='退格'){s.expr=s.expr.slice(0,-1);s.result='';s.complete=false;}
    else if(token==='='){
      try{
        const value=evaluateExpression(s.expr);
        s.result=Math.abs(value)>=1e12||Math.abs(value)>0&&Math.abs(value)<.000001?value.toExponential(5):compact(value,8);s.complete=true;
      }catch(error){s.result=error.message;}
    }else{
      if(s.complete){s.expr=precedences[token]&&!/[eE]/.test(s.result)?s.result.replace('-','−'):'';s.complete=false;}
      if(s.expr.length<48)s.expr+=token;
      s.result='';
    }
    return true;
  },
  press(s,key){
    if(key==='action'){this.type(s,keypad[s.index]);return;}
    const x=s.index%4,y=Math.floor(s.index/4);
    const dx=key==='left'?-1:key==='right'?1:0,dy=key==='up'?-1:key==='down'?1:0;
    s.index=cycle(x+dx,4)+cycle(y+dy,5)*4;
  },
  view:s=>({value:s.result||s.expr||'0',note:s.result?s.expr:'',grid:{keys:keypad,index:s.index}})
};
const conversions=[
  ['公里','英里',n=>n/1.609344,n=>n*1.609344,1],['厘米','英寸',n=>n/2.54,n=>n*2.54,1],
  ['公斤','磅',n=>n/.45359237,n=>n*.45359237,1],['克','盎司',n=>n/28.349523125,n=>n*28.349523125,10],
  ['°C','°F',n=>n*1.8+32,n=>(n-32)/1.8,1],['km/h','mph',n=>n/1.609344,n=>n*1.609344,1],
  ['升','美制加仑',n=>n/3.785411784,n=>n*3.785411784,1],['毫升','美制液盎司',n=>n/29.5735295625,n=>n*29.5735295625,10]
];
const convert={
  create:()=>({index:0,value:10,reverse:false}),
  press(s,key){
    if(key==='alt'){s.index=cycle(s.index+1,conversions.length);return;}
    if(key==='action'){s.reverse=!s.reverse;return;}
    const step=conversions[s.index][4];s.value=clamp(s.value+(key==='left'?-step:step),-100000,100000);
  },
  view(s){
    const [a,b,to,from]=conversions[s.index],input=s.reverse?b:a,output=s.reverse?a:b;
    return {value:compact((s.reverse?from:to)(s.value))+' '+output,note:s.value+' '+input+' → '+output};
  }
};
const split=numericTool({total:100,people:3,service:0},[
  field('total','总额',0,100000,.5),field('people','人数',1,99),field('service','服务费 %',0,100)
],s=>{
  const cents=Math.round(s.total*(1+s.service/100)*100);
  const base=Math.floor(cents/s.people),extra=cents%s.people;
  return {value:(base/100).toFixed(2)+' / 人',note:extra?extra+' 人需多付 0.01':'含服务费 '+s.service+'%'};
});
const discount=numericTool({price:100,off:20},[field('price','原价',0,100000,.5),field('off','优惠 %',0,100)],s=>{
  const saved=Math.round(s.price*s.off)/100;
  return {value:(s.price-saved).toFixed(2),note:'减免 '+saved.toFixed(2)};
});
const pace=numericTool({km:5,minutes:30,seconds:0},[field('km','距离 km',.1,500,.1),field('minutes','分钟',0,999),field('seconds','秒',0,59)],s=>{
  const seconds=s.minutes*60+s.seconds;
  return {value:seconds?duration(seconds/s.km*1000,Math.round)+' / km':'— / km',note:seconds?compact(s.km*3600/seconds,2)+' km/h':'输入用时'};
});
const scale=numericTool({width:320,height:240,rate:75},[field('width','原宽',1,9999),field('height','原高',1,9999),field('rate','缩放 %',1,400)],s=>({
  value:Math.max(1,Math.round(s.width*s.rate/100))+' × '+Math.max(1,Math.round(s.height*s.rate/100)),note:'新尺寸'
}));
const radix={
  create:()=>({value:42,step:0}),
  press(s,key){
    if(key==='alt')s.value=0;
    else if(key==='action')s.step=cycle(s.step+1,4);
    else s.value=clamp(s.value+(key==='left'?-1:1)*10**s.step,0,65535);
  },
  view(s){return {value:String(s.value),note:'十进制 · 步长 '+10**s.step,fields:[{label:'BIN',value:s.value.toString(2)},{label:'HEX',value:s.value.toString(16).toUpperCase()}]};}
};
export const calcTools={calculator,convert,split,discount,pace,scale,radix};
