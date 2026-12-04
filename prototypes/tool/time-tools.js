export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export const cycle=(value,size)=>(value%size+size)%size;
export const pad=value=>String(value).padStart(2,'0');
const chunks=seconds=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
export function duration(milliseconds,round=Math.ceil){
  const [hours,minutes,seconds]=chunks(Math.max(0,round(milliseconds/1000)));
  return hours?[hours,minutes,seconds].map(pad).join(':'):pad(minutes)+':'+pad(seconds);
}
const epochDay=(y,m,d)=>Date.UTC(y,m-1,d)/86400000;
export const localDay=time=>{const d=new Date(time);return epochDay(d.getFullYear(),d.getMonth()+1,d.getDate());};
export const localParts=time=>{const d=new Date(time);return [d.getFullYear(),d.getMonth()+1,d.getDate()];};
const dateLabel=time=>new Intl.DateTimeFormat('zh-Hans',{month:'long',day:'numeric',weekday:'short'}).format(time);
const minuteFormatter=new Intl.DateTimeFormat('zh-Hans',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const number=(key,label,min,max,step=1)=>({key,label,min,max,step});
const nextInstant=(h,m,time)=>{
  const d=new Date(time);d.setHours(h,m,0,0);
  if(+d<=time)d.setDate(d.getDate()+1);
  return +d;
};
function timer(mode,defaults,fields){
  const segmented=mode==='focus'||mode==='interval';
  function phaseLength(s){
    if(mode==='interval')return (s.phase==='rest'?s.restSeconds:s.workSeconds)*1000;
    if(mode==='focus'&&s.phase==='rest')return s.rest*60000;
    return s.minutes*60000+(mode==='countdown'?s.seconds*1000:0);
  }
  const phaseName=s=>segmented?(s.phase==='rest'?'休息':mode==='focus'?'专注':'运动'):s.done?'时间到':s.deadline?'计时中':s.remaining===null?'待开始':'已暂停';
  const clear=s=>{
    s.deadline=0;s.remaining=null;s.phase='work';s.round=0;s.done=false;
  };
  function update(s,now,api){
    if(!s.deadline||now<s.deadline)return;
    if(mode==='countdown'){
      s.deadline=0;s.remaining=0;s.done=true;
    }else if(mode==='repeat'){
      const length=phaseLength(s),passed=Math.floor((now-s.deadline)/length)+1;
      s.round+=passed;s.deadline+=passed*length;
    }else{
      // A suspended tab can miss several stages. Preserve the original schedule.
      if(mode==='focus'&&s.phase==='work'){
        const cycleLength=(s.minutes+s.rest)*60000;
        const skipped=Math.floor((now-s.deadline)/cycleLength);
        s.deadline+=skipped*cycleLength;s.round+=skipped;
      }
      while(s.deadline&&now>=s.deadline){
        if(s.phase==='work')s.round++;
        if(mode==='interval'&&s.round>=s.rounds){
          s.deadline=0;s.remaining=0;s.done=true;break;
        }
        s.phase=s.phase==='work'?'rest':'work';s.deadline+=phaseLength(s);
      }
    }
    api.alert();api.save();
  }
  return {
    create:()=>({...defaults,deadline:0,remaining:null,phase:'work',round:0,done:false}),
    tick:update,
    interval:s=>s.deadline?160:0,
    press(s,key,now,api){
      if(key==='alt'){
        if(!s.deadline)api.edit(fields,()=>clear(s));return;
      }
      if(key==='action'){
        update(s,now,api);
        if(s.deadline){s.remaining=s.deadline-now;s.deadline=0;}
        else{
          if(s.done)clear(s);
          const length=s.remaining??phaseLength(s);
          if(length>0)s.deadline=now+length;
        }
      }else if(!s.deadline&&['left','right'].includes(key)){
        const go=key==='left'?-1:1;
        if(mode==='countdown'){
          const total=clamp(s.minutes*60+s.seconds+go*60,1,5999);
          s.minutes=Math.floor(total/60);s.seconds=total%60;
        }else if(mode==='interval')s.workSeconds=clamp(s.workSeconds+5*go,1,3600);
        else s.minutes=clamp(s.minutes+go,1,99);
        clear(s);
      }
    },
    reset:clear,
    view(s,now){
      const length=phaseLength(s),left=s.deadline?Math.max(0,s.deadline-now):s.remaining??length;
      const note=s.done?'时间到':segmented?phaseName(s)+' · '+s.round+(mode==='interval'?'/'+s.rounds+' 组':' 轮'):mode==='repeat'?'已提醒 '+s.round+' 次':phaseName(s);
      return {value:duration(left),note,progress:length?left/length:0,active:!!s.deadline};
    }
  };
}
const countdown=timer('countdown',{minutes:5,seconds:0},[number('minutes','分钟',0,99),number('seconds','秒',0,59)]);
const focus=timer('focus',{minutes:25,rest:5},[number('minutes','专注 / 分钟',1,99),number('rest','休息 / 分钟',1,30)]);
const interval=timer('interval',{workSeconds:30,restSeconds:15,rounds:4},[number('workSeconds','运动 / 秒',1,3600),number('restSeconds','休息 / 秒',1,3600),number('rounds','训练组数',1,20)]);
const repeat=timer('repeat',{minutes:15},[number('minutes','间隔 / 分钟',1,99)]);
const elapsed=(s,now)=>s.elapsed+(s.since?Math.max(0,now-s.since):0);
const lapFormat=value=>duration(value,Math.floor)+'.'+Math.floor(value%1000/100);
const stopwatch={
  create:()=>({elapsed:0,since:0,lapStart:0,laps:[],lapCount:0,index:-1}),
  interval:s=>s.since?100:0,
  reset(s){Object.assign(s,this.create());},
  press(s,key,now){
    if(key==='action'){
      if(s.since){s.elapsed=elapsed(s,now);s.since=0;}else{s.since=now;}
      s.index=-1;
    }
    if(key==='left'){
      if(s.since){
        const total=elapsed(s,now);
        s.laps.unshift({n:++s.lapCount,time:total-s.lapStart});s.laps=s.laps.slice(0,12);s.lapStart=total;s.index=0;
      }else this.reset(s);
    }
    if(key==='right'&&s.laps.length)s.index=cycle(s.index+2,s.laps.length+1)-1;
  },
  view(s,now){
    const lap=s.laps[s.index],last=lap||s.laps[0];
    return {value:lapFormat(elapsed(s,now)),note:last?'第 '+last.n+' 段 · '+lapFormat(last.time):s.since?'计时中':'秒表',active:!!s.since};
  }
};
const alarm={
  create:()=>({hours:7,minutes:30,at:0,rang:false}),
  interval:s=>s.at?500:0,
  tick(s,now,api){
    if(s.at&&now>=s.at){s.at=0;s.rang=true;api.alert();api.save();}
  },
  press(s,key,now,api){
    if(key==='alt'){api.edit([number('hours','小时',0,23),number('minutes','分钟',0,59)],()=>{if(s.at)s.at=nextInstant(s.hours,s.minutes,now);s.rang=false;});}
    if(key==='action'){s.at=s.at||s.rang?0:nextInstant(s.hours,s.minutes,now);s.rang=false;}
    if(['left','right'].includes(key)){
      const offset=key==='left'?-5:5,minutes=cycle(s.hours*60+s.minutes+offset,1440);
      s.hours=Math.floor(minutes/60);s.minutes=minutes%60;s.rang=false;
      if(s.at)s.at=nextInstant(s.hours,s.minutes,now);
    }
  },
  view(s){return {value:pad(s.hours)+':'+pad(s.minutes),note:s.rang?'闹钟已响':s.at?'闹钟已开启':'闹钟未开启',active:!!s.at};}
};
const cities=[
 ['香港','Asia/Hong_Kong'],['北京','Asia/Shanghai'],['东京','Asia/Tokyo'],['新加坡','Asia/Singapore'],
 ['悉尼','Australia/Sydney'],['迪拜','Asia/Dubai'],['伦敦','Europe/London'],['巴黎','Europe/Paris'],
 ['纽约','America/New_York'],['洛杉矶','America/Los_Angeles'],['多伦多','America/Toronto'],['檀香山','Pacific/Honolulu']
].map(([name,timeZone])=>({name,format:new Intl.DateTimeFormat('zh-Hans',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),date:new Intl.DateTimeFormat('zh-Hans',{timeZone,month:'long',day:'numeric'})}));
const world={
  create:()=>({city:0}),interval:()=>1000,
  press(s,key){s.city=cycle(s.city+(key==='left'?-1:1),cities.length);},
  view(s,now){
    const city=cities[s.city];return {value:city.format.format(now),note:city.name+' · '+city.date.format(now)};
  }
};
const twelveHour=new Intl.DateTimeFormat('zh-Hans',{hour:'numeric',minute:'2-digit',hour12:true});
const clock={
  create:()=>({twelve:false}),interval:()=>1000,
  press(s){s.twelve=!s.twelve;},
  view(s,now){return {value:(s.twelve?twelveHour:minuteFormatter).format(now),note:dateLabel(now)};}
};
const calendar={
  create:()=>({shift:0}),
  press(s,key){s.shift=key==='action'?0:clamp(s.shift+(key==='left'?-1:1),-1200,1200);},
  view(s,now){
    const today=new Date(now),d=new Date(today.getFullYear(),today.getMonth()+s.shift,1);
    const length=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),start=cycle(d.getDay()-1,7);
    return {calendar:{label:d.getFullYear()+'年'+(d.getMonth()+1)+'月',length,start,today:s.shift===0?today.getDate():0}};
  }
};
const days={
  create(now){const date=new Date(now);date.setDate(date.getDate()+30);const [year,month,day]=localParts(+date);return {year,month,day};},
  interval:()=>1000,
  press(s,key,now,api){
    api.edit([number('year','年份',1900,2199),number('month','月份',1,12),number('day','日期',1,state=>new Date(state.year,state.month,0).getDate())]);
    if(key==='left'||key==='right')api.editPress(key);
  },
  view(s,now){
    const day=Math.min(s.day,new Date(s.year,s.month,0).getDate());
    const distance=epochDay(s.year,s.month,day)-localDay(now);
    return {value:(distance>=0?'剩余 ':'已过 ')+Math.abs(distance)+' 天',note:s.year+'-'+pad(s.month)+'-'+pad(day)};
  }
};
export const timeTools={countdown,stopwatch,focus,interval,repeat,alarm,world,clock,calendar,days};
