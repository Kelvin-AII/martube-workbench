import {clamp,cycle} from './time-tools.js';
const metro={
  create:()=>({bpm:96,beats:4,started:0}),
  interval:s=>s.started?32:0,
  press(s,key,now,api){
    if(key==='alt'){api.edit([{key:'bpm',label:'速度 BPM',min:30,max:260},{key:'beats',label:'每小节拍数',min:1,max:8}]);return;}
    if(key==='action'){s.started=s.started?0:now;return;}
    s.bpm=clamp(s.bpm+(key==='left'?-1:1),30,260);
    if(s.started)s.started=now;
  },
  reset(s){s.started=0;},
  view(s,now){
    const beat=s.started?Math.floor((now-s.started)*s.bpm/60000):-1;
    return {value:s.bpm+' BPM',note:s.beats+' 拍 / 小节',marks:Array(s.beats).fill(false),
      index:beat<0?-1:cycle(beat,s.beats),beat,active:!!s.started};
  }
};
const tap={
  create:()=>({taps:[]}),
  press(s,key,now){
    if(key==='left'){s.taps=[];return;}
    if(s.taps.length&&now-s.taps.at(-1)>3500)s.taps=[];
    if(s.taps.length&&now-s.taps.at(-1)<120)return;
    s.taps=[...s.taps,now].slice(-7);
  },
  view(s){
    const bpm=s.taps.length>1?Math.round(60000*(s.taps.length-1)/(s.taps.at(-1)-s.taps[0])):0;
    return {value:bpm?bpm+' BPM':'— BPM',note:bpm?'按当前节奏继续敲':s.taps.length?'再敲一次':'连续敲两次以上'};
  }
};
const light={
  create:()=>({on:false,level:2,warm:false}),
  press(s,key){
    if(key==='action'){s.on=!s.on;return;}
    if(key==='alt'){s.warm=!s.warm;return;}
    s.level=clamp(s.level+(key==='left'?-1:1),0,3);
  },
  reset(s){s.on=false;},
  view(s){return {value:s.warm?'暖白':'冷白',note:'亮度 '+(s.level+1)+' / 4',lamp:s.on?(s.warm?['#68533d','#ab8a66','#e9c799','#fff0ce']:['#3f5c72','#7598b2','#bad6eb','#f5fbff'])[s.level]:null};}
};
const patterns=[[4,6],[4,4],[3,5]];
const breath={
  create:()=>({pattern:0,since:0,elapsed:0}),
  interval:s=>s.since?40:0,
  reset(s){s.since=0;s.elapsed=0;},
  press(s,key,now){
    if(key==='action'){
      if(s.since){s.elapsed+=now-s.since;s.since=0;}else s.since=now;
    }else{s.pattern=cycle(s.pattern+(key==='left'?-1:1),patterns.length);this.reset(s);}
  },
  view(s,now){
    const [inhale,exhale]=patterns[s.pattern],total=inhale+exhale;
    const offset=((s.elapsed+(s.since?now-s.since:0))/1000)%total,progress=offset<inhale?offset/inhale:1-(offset-inhale)/exhale;
    return {breath:progress,value:s.since?(offset<inhale?'吸气':'呼气'):'准备',note:inhale+' 秒吸气 · '+exhale+' 秒呼气'};
  }
};
const color={
  create:()=>({channels:[86,198,232],channel:0,step:0}),
  press(s,key){
    if(key==='action'){s.channel=cycle(s.channel+1,3);return;}
    if(key==='alt'){s.step=1-s.step;return;}
    const amount=s.step?16:1;s.channels[s.channel]=clamp(s.channels[s.channel]+(key==='left'?-amount:amount),0,255);
  },
  view(s){
    const hex='#'+s.channels.map(value=>value.toString(16).padStart(2,'0')).join('').toUpperCase();
    return {value:hex,note:'步长 '+(s.step?16:1),swatch:hex,fields:s.channels.map((value,i)=>({label:['R','G','B'][i],value})),index:s.channel};
  }
};
export const pocketTools={metro,tap,light,breath,color};
