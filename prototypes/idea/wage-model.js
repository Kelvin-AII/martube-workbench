export const wageStorageKey='martube:wage-booster:v1';
export const sampleWage=Object.freeze({start:'09:00',end:'18:00',cents:30000});
const timePattern=/^([01]\d|2[0-3]):([0-5]\d)$/;
const labels={before:'还没上班',working:'上班中',after:'已下班'};
const seconds=ms=>Math.floor(ms/1000);
const pad=n=>String(n).padStart(2,'0');
const formatAmount=(n,digits)=>n.toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits});

function minuteOfDay(value){
  const time=timePattern.exec(value);
  return time?Number(time[1])*60+Number(time[2]):null;
}
function atTime(date,minutes,dayOffset=0){
  return new Date(date.getFullYear(),date.getMonth(),date.getDate()+dayOffset,Math.floor(minutes/60),minutes%60);
}
function dateText(date){return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate());}
function timeText(date){return [date.getHours(),date.getMinutes(),date.getSeconds()].map(pad).join(':');}
export function localDateTime(date){return dateText(date)+'T'+timeText(date);}
export function parseLocalDateTime(value){
  const date=new Date(value);
  const normalized=value.length===16?value+':00':value;
  return Number.isFinite(date.getTime())&&localDateTime(date)===normalized?date.getTime():null;
}

export function validateWage(input){
  if(!input||typeof input!=='object')return null;
  const {start,end,cents}=input;
  if(typeof start!=='string'||typeof end!=='string'||minuteOfDay(start)===null||minuteOfDay(end)===null||start===end)return null;
  return Number.isInteger(cents)&&cents>0&&cents<=99999999?{start,end,cents}:null;
}
export function wageCents(value){
  const text=value.trim();
  if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(text))return null;
  const [yuan,jiaoFen='']=text.split('.');
  const cents=Number(yuan)*100+Number(jiaoFen.padEnd(2,'0'));
  return cents||null;
}
export function readWage(){
  try{return validateWage(JSON.parse(localStorage.getItem(wageStorageKey)));}catch{return null;}
}
export function storeWage(config){
  try{localStorage.setItem(wageStorageKey,JSON.stringify(config));return true;}catch{return false;}
}
export function wagesAt(config,now=Date.now()){
  const current=new Date(now),from=minuteOfDay(config.start),to=minuteOfDay(config.end);
  const overnight=to<from;
  const dayOffset=overnight&&current.getHours()*60+current.getMinutes()<from?-1:0;
  const start=atTime(current,from,dayOffset),end=atTime(current,to,dayOffset+Number(overnight));
  const total=Math.max(1,seconds(end-start));
  const elapsed=Math.min(total,Math.max(0,seconds(now-start)));
  const phase=now<start?'before':now>=end?'after':'working';
  const remaining=phase==='before'?Math.ceil((start-now)/1000):phase==='working'?Math.ceil((end-now)/1000):0;
  const daily=config.cents/100,rate=daily/total;
  const earned=daily*elapsed/total;
  return {phase,label:labels[phase],start,end,overnight,elapsed,total,remaining,daily,rate,earned,progress:elapsed/total,
    clock:timeText(current),date:dateText(current),
    earnedText:'¥'+formatAmount(earned,4),rateText:'¥'+formatAmount(rate,rate<.0001?8:6),
    hourlyText:'¥'+formatAmount(rate*3600,2)};
}
export function countdown(secondsLeft){
  const hours=Math.floor(secondsLeft/3600),minutes=Math.floor(secondsLeft/60)%60;
  return (hours?hours+' 小时 ':'')+minutes+' 分 '+(secondsLeft%60)+' 秒';
}
