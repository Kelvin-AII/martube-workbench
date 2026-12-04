const pi=Math.PI;
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const easeOut=t=>1-(1-t)**3;

export const faceNames={flat:'平面朝上',round:'凸面朝上'};
const outcomes={
  mixed:{label:'圣杯',description:'一平一凸',meaning:'表示应允',interpretation:'按传统掷杯的说法，这一掷表示应允，对所问的事给出肯定的回应。'},
  flat:{label:'笑杯',description:'两片平面朝上',meaning:'笑而未答',interpretation:'按传统掷杯的说法，这是笑而未答。问事的人通常会把问题说得更清楚，再掷一次。'},
  round:{label:'阴杯',description:'两片凸面朝上',meaning:'未获应允',interpretation:'按传统掷杯的说法，这一掷表示未获应允，通常理解为所问的事暂且不宜进行。'}
};
const startingPose=[{x:-.31,y:0,roll:pi,yaw:-.50},{x:.31,y:0,roll:pi,yaw:.48}];
const landingFace=roll=>Math.cos(roll)<0?'flat':'round';

export function startToss(random=Math.random){
  const bodies=startingPose.map((start,i)=>{
    const side=i===0?-1:1;
    const flight=.91+random()*.20;
    const delay=i*.062;
    const bounce=.46+random()*.12;
    const rotation=side*(3.2+random()*3.5)*pi;
    const impactRoll=start.roll+rotation;
    return {side,start,delay,flight,bounce,rotation,impactRoll,finalRoll:Math.round(impactRoll/pi)*pi,
      lift:.79+random()*.22,spread:.44+random()*.13,drift:(random()-.5)*.28,
      turn:side*(.5+random()*.97)};
  });
  return {bodies,duration:Math.max(...bodies.map(body=>body.delay+body.flight+body.bounce))};
}

function poseAt(body,time){
  const {side,start,delay,flight,bounce,rotation,impactRoll,finalRoll,lift,spread,drift,turn}=body;
  const seen=Math.max(0,time-delay);
  if(seen<flight){
    const t=seen/flight;
    return {x:lerp(start.x,side*spread,t),y:drift*t,roll:start.roll+rotation*t,yaw:start.yaw+turn*t,
      height:4*lift*t*(1-t),landed:false,impact:0,leaving:t>0};
  }
  const landed=time>=delay+flight+bounce;
  const t=landed?1:clamp((seen-flight)/bounce);
  const hop=t<.60?.18*Math.sin(pi*t/.60):.055*Math.sin(pi*(t-.60)/.40);
  return {x:side*(spread+.045*easeOut(t)),y:lerp(drift,drift+.055,easeOut(t)),
    roll:lerp(impactRoll,finalRoll,easeOut(t))+side*.2*Math.sin(2*pi*t)*(1-t),
    yaw:start.yaw+turn+side*.30*easeOut(t),height:Math.max(0,hop),landed,
    impact:clamp(1-t*1.8),leaving:true};
}
export function tossView(toss,time=0){
  if(!toss)return {phase:'ready',poses:startingPose.map(pose=>({...pose,height:0,landed:false,impact:0,leaving:false})),faces:[],outcome:null};
  const poses=toss.bodies.map(body=>poseAt(body,time));
  if(!poses.every(pose=>pose.landed))return {phase:'tossing',poses,faces:[],outcome:null};
  const faces=poses.map(pose=>landingFace(pose.roll));
  return {phase:'settled',poses,faces,outcome:outcomes[faces[0]===faces[1]?faces[0]:'mixed']};
}
