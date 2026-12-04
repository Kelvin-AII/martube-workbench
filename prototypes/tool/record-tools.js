import {clamp,cycle,localDay} from './time-tools.js';
const tally={
  create:()=>({count:0}),
  press(s,key){s.count=key==='right'?0:clamp(s.count+(key==='action'?1:-1),0,999999);},
  view:s=>({value:String(s.count),note:'次'})
};
const score={
  create:()=>({a:0,b:0,history:[]}),
  press(s,key){
    if(key==='action'){
      const last=s.history.pop();if(last)s[last]--;
    }else if(key==='alt'){s.a=0;s.b=0;s.history=[];}
    else{
      const team=key==='left'?'a':'b';
      if(s[team]<999){s[team]++;s.history.push(team);}
    }
  },
  view:s=>({value:s.a+' : '+s.b,note:'A 队                    B 队'})
};
const goal={
  create:()=>({count:0,target:20}),
  press(s,key,now,api){
    if(key==='alt'){api.edit([{key:'target',label:'目标次数',min:1,max:9999}]);return;}
    if(key==='right')s.target=clamp(s.target+5,1,9999);
    else s.count=clamp(s.count+(key==='left'?-1:1),0,99999);
  },
  view:s=>({value:s.count+' / '+s.target,note:s.count>=s.target?'目标达成':'还差 '+(s.target-s.count)+' 次',progress:s.count/s.target})
};
const water={
  create:()=>({log:{},serving:200}),
  press(s,key,now,api){
    const day=localDay(now);
    const readings=s.log[day]||[];
    if(key==='alt'){api.edit([{key:'serving',label:'每次 / mL',min:25,max:1000,step:25}]);return;}
    if(key==='action'&&readings.length<100)readings.push(s.serving);
    if(key==='left')readings.pop();
    if(key==='right'&&readings.length<100)readings.push(50);
    s.log[day]=readings;
    for(const date of Object.keys(s.log))if(Number(date)<day-30)delete s.log[date];
  },
  view(s,now){
    const total=(s.log[localDay(now)]||[]).reduce((sum,n)=>sum+n,0);
    return {value:total+' mL',note:'今日 · 每次 '+s.serving+' mL'};
  }
};
const lists=[['出门',['手机','钥匙','钱包','交通卡','耳机']],['工作',['电脑','充电器','工牌','水杯','笔记本']],['旅行',['证件','充电线','换洗衣物','雨伞','车票']]];
const checklist={
  create:()=>({list:0,index:0,checked:lists.map(([,labels])=>labels.map(()=>false))}),
  press(s,key){
    if(key==='alt'){s.list=cycle(s.list+1,lists.length);s.index=0;}
    if(key==='left'||key==='right')s.index=cycle(s.index+(key==='left'?-1:1),lists[s.list][1].length);
    if(key==='action')s.checked[s.list][s.index]=!s.checked[s.list][s.index];
  },
  view(s){
    const [title,labels]=lists[s.list],checks=s.checked[s.list];
    return {list:{title:title+'  '+checks.filter(Boolean).length+'/'+labels.length,rows:labels.map((label,i)=>({label,checked:checks[i]})),index:s.index}};
  }
};
const habit={
  create:()=>({offset:0,days:{}}),
  press(s,key,now){
    if(key==='action'){
      const day=localDay(now)+s.offset;
      if(s.days[day])delete s.days[day];else s.days[day]=true;
      for(const date of Object.keys(s.days))if(Number(date)<localDay(now)-31)delete s.days[date];
    }else s.offset=clamp(s.offset+(key==='left'?-1:1),-6,0);
  },
  view(s,now){
    const day=localDay(now),marks=Array.from({length:7},(_,i)=>Boolean(s.days[day+i-6]));
    const date=new Date((day+s.offset)*86400000);
    return {value:marks.filter(Boolean).length+' / 7',note:(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日',marks,index:s.offset+6};
  }
};
export const recordTools={tally,score,goal,water,checklist,habit};
