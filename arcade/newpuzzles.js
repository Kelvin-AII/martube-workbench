import {P,background,rect,roundRect,circle,line,text,clamp,irand,shuffle} from './shared.js';
const key=(id,label,code)=>({id,label,key:code,repeat:false});
const L=key('left','向左','ArrowLeft'),R=key('right','向右','ArrowRight'),A=key('action','确认','Space');
const entries=[
 ['binarylight','二进制灯箱','点亮五盏位值灯，拼出目标数字。','左右选灯，空格开关；灯的数值相加等于目标就过关。完成 5 题。',[L,R,{...A,label:'切换'}],'puzzle'],
 ['hourglasses','双沙漏计时','用 7 秒和 11 秒沙漏量出 15 秒。','左键翻转7秒沙漏，右键翻转11秒沙漏；开始后15秒附近按空格确认。画面只显示沙漏剩余量。',[{...L,label:'翻7秒'},{...R,label:'翻11秒'},{...A,label:'确认时间'}],'puzzle'],
 ['elevatorpost','电梯邮差','把乘客送到他们指定的楼层。','上下控制电梯，空格接送；一次一人，60秒内送达6人。',[key('up','上楼','ArrowUp'),key('down','下楼','ArrowDown'),{...A,label:'接送'}],'skill'],
 ['crosssignal','十字路口信号','轮流放行两个方向的车流。','空格切换绿灯；保持45秒畅通，任一方向积压8辆即结束。',[{...A,label:'切换绿灯'}],'skill'],
 ['teatemper','温茶时刻','把水温保持在目标区间。','长按空格加热，松开自然冷却；每个目标保持3秒，完成3杯。',[{...A,label:'加热'}],'relax'],
 ['drawbridge','伸桥过河','量好距离，把桥搭到对岸。','长按空格伸长桥，松开落桥；桥头落在对岸平台内才可通过，连续通过6座桥。',[{...A,label:'伸桥／落桥'}],'skill'],
 ['numbermachine','数字机器','用三种运算把起点变成目标。','左键加3，右键乘2，空格减1。每题最多8步，完成5题；目标由可行运算生成。',[{...L,label:'加3'},{...R,label:'乘2'},{...A,label:'减1'}],'puzzle'],
 ['scalepacking','天平装箱','把不同重量的货物分到左右两边。','左右键把当前货物放上天平。全部8件放完，两侧重量相等即完成；每题保证可平分。',[{...L,label:'放左侧'},{...R,label:'放右侧'}],'puzzle'],
 ['riverkeeper','河岸摆渡','把狼、羊和菜安全送过河。','左右选乘客（含空船），空格渡河。船只带一项；无人看守时，狼吃羊、羊吃菜。',[L,R,{...A,label:'渡河'}],'puzzle'],
 ['lockrings','三环密码锁','让三道转环停在绿色缺口。','圆点经过绿色区域时按空格，逐环锁定；三次失误结束。',[{...A,label:'锁定'}],'skill'],
 ['parcelsort','奇偶分拣台','在包裹落地前送到正确传送带。','左键接收奇数，右键接收偶数；正确分拣20件完成，最多允许3次失误。',[{...L,label:'奇数'},{...R,label:'偶数'}],'skill'],
 ['mooncalendar','月相日历','从八种月相中找到指定的那一轮。','左右切换月相，空格确认与目标名称相符的图案。完成8题，无计时。',[L,R,A],'puzzle'],
 ['runwayqueue','机场排队员','让油量将尽的飞机优先落地。','左右选择飞机，空格降落；跑道每次需3秒清空，降落12架即完成。',[L,R,{...A,label:'安排降落'}],'skill']
];
export const games=entries.map(([id,title,description,instructions,controls,category])=>({id,title,description,instructions,controls,category,reference:'原创小游戏'}));
export function createGame(id,api){
 let score=0,ended=false,elapsed=0,selected=0,round=0,mistakes=0,message='',state={};
 const spec=games.find(g=>g.id===id);if(!spec)throw Error('Unknown game');
 const note=(m)=>{message=m;api.hud({score,goal:spec.description,message:m})};
 const finish=(win,m)=>{if(ended)return;ended=true;note(m);api.finish({score,win,message:m})};
 const next=()=>{
  if(id==='binarylight'){state={bits:[0,0,0,0,0],target:irand(1,31)};selected=0;}
  if(id==='numbermachine'){let start=irand(1,7),target=start;for(let i=0;i<4;i++)target=[target+3,target*2,Math.max(0,target-1)][irand(0,2)];if(target===start)target+=3;state={start,n:start,target,steps:0};}
  if(id==='mooncalendar'){state.target=(round*3+2)%8;selected=0;}
  note(`第 ${round+1} 题`);
 };
 if(['binarylight','numbermachine','mooncalendar'].includes(id))next();
 if(id==='hourglasses')state={a:0,b:0,started:false};
 if(id==='elevatorpost')state={floor:0,carrying:null,people:Array.from({length:6},(_,i)=>({at:i%5,to:(i%5+irand(1,4))%5,done:false}))};
 if(id==='crosssignal')state={green:0,queues:[1,1],spawn:0,pass:0};
 if(id==='teatemper')state={heat:20,target:50,stable:0};
 if(id==='drawbridge')state={length:0,growing:false,platform:irand(170,300),width:65,flash:0};
 if(id==='scalepacking'){const a=Array.from({length:4},()=>irand(1,8));state={weights:shuffle([...a,...a]),left:[],right:[],index:0};}
 if(id==='riverkeeper')state={side:0,items:[0,0,0],moves:0};
 if(id==='lockrings')state={angles:[0,2,4],targets:[-1.5,.7,2.5],locked:0};
 if(id==='parcelsort')state={n:irand(1,99),y:70};
 if(id==='runwayqueue')state={planes:[{fuel:15,id:1},{fuel:21,id:2},{fuel:27,id:3}],next:4,busy:0,spawn:0};
 note(message||spec.instructions);
 const passRound=(total)=>{score++;round++;api.sound('success',600);if(round>=total)finish(true,'全部完成！');else next()};
 const failAttempt=(m)=>{mistakes++;api.sound('soft',180);note(m);if(mistakes>=3)finish(false,'本轮结束，再试一次。')};
 const press=k=>{
  if(ended)return;
  if(id==='binarylight'){if(k==='left')selected=(selected+4)%5;if(k==='right')selected=(selected+1)%5;if(k==='action'){state.bits[selected]^=1;const n=state.bits.reduce((s,b,i)=>s+b*2**(4-i),0);if(n===state.target)passRound(5);else note(`当前 ${n}，目标 ${state.target}`)}}
  if(id==='hourglasses'){if(!state.started){state.started=true;elapsed=0;}if(k==='left')state.a=7-state.a;if(k==='right')state.b=11-state.b;if(k==='action'){score=Math.max(0,100-Math.round(Math.abs(elapsed-15)*20));finish(Math.abs(elapsed-15)<=.65,`测得 ${elapsed.toFixed(1)} 秒，目标 15 秒。`)}}
  if(id==='elevatorpost'){if(k==='up')state.floor=Math.min(4,state.floor+1);if(k==='down')state.floor=Math.max(0,state.floor-1);if(k==='action'){if(state.carrying){if(state.carrying.to===state.floor){state.carrying.done=true;state.carrying=null;score++;note('送达！');if(score===6)finish(true,'所有乘客已送达。')}else note(`请前往 ${state.carrying.to+1} 楼`)}else{state.carrying=state.people.find(p=>!p.done&&p.at===state.floor)||null;note(state.carrying?`前往 ${state.carrying.to+1} 楼`:'本层没有乘客')}}}
  if(id==='crosssignal'&&k==='action')state.green=1-state.green;
  if(id==='drawbridge'&&k==='action'&&!state.flash){state.growing=true;state.length=0;}
  if(id==='numbermachine'){state.n=k==='left'?state.n+3:k==='right'?state.n*2:Math.max(0,state.n-1);state.steps++;if(state.n===state.target)passRound(5);else if(state.steps>=8){state.n=state.start;state.steps=0;note('8步用完，已回到本题起点。')}else note(`还剩 ${8-state.steps} 步`)}
  if(id==='scalepacking'){state[k==='left'?'left':'right'].push(state.weights[state.index++]);if(state.index===8){const a=state.left.reduce((a,b)=>a+b,0),b=state.right.reduce((a,b)=>a+b,0);score=Math.max(0,100-10*Math.abs(a-b));finish(a===b,`左 ${a} · 右 ${b}`)}}
  if(id==='riverkeeper'){if(k==='left')selected=(selected+3)%4;if(k==='right')selected=(selected+1)%4;if(k==='action'){if(selected&&state.items[selected-1]!==state.side){note('这位乘客不在当前岸边。');return;}state.side=1-state.side;if(selected)state.items[selected-1]=state.side;state.moves++;const [w,g,c]=state.items;if((w===g&&g!==state.side)||(g===c&&g!==state.side)){finish(false,'岸上不能留下无人照看的捕食组合。');return;}score=state.items.filter(x=>x===1).length;note(`已渡河 ${state.moves} 次`);if(state.items.every(x=>x===1))finish(true,`安全渡河，共 ${state.moves} 次。`)}}
  if(id==='lockrings'&&k==='action'){const i=state.locked,d=Math.abs(Math.atan2(Math.sin(state.angles[i]-state.targets[i]),Math.cos(state.angles[i]-state.targets[i])));if(d<.3){state.locked++;score++;api.sound('success',600);if(state.locked===3)finish(true,'三道锁全部打开。')}else failAttempt('没有对准绿色缺口。')}
  if(id==='parcelsort'){const correct=(state.n%2===1&&k==='left')||(state.n%2===0&&k==='right');if(correct){score++;note('分拣正确。')}else failAttempt('分拣错误。');state.n=irand(1,99);state.y=70;if(score>=20)finish(true,'20件包裹全部分拣完成。')}
  if(id==='mooncalendar'){if(k==='left')selected=(selected+7)%8;if(k==='right')selected=(selected+1)%8;if(k==='action'){if(selected===state.target)passRound(8);else note('再看看月亮亮起的部分。')}}
  if(id==='runwayqueue'){const n=state.planes.length;if(k==='left'&&n)selected=(selected+n-1)%n;if(k==='right'&&n)selected=(selected+1)%n;if(k==='action'&&n){if(state.busy>0){note('跑道清理中，请稍等。');return;}state.planes.splice(selected,1);selected=0;state.busy=3;score++;note('安全落地。');if(score>=12)finish(true,'12架飞机全部安全降落。')}}
  api.hud({score});
 };
 const release=k=>{if(id!=='drawbridge'||k!=='action'||ended||!state.growing)return;state.growing=false;const landing=130+state.length;if(landing>=state.platform&&landing<=state.platform+state.width){score++;state.flash=.8;api.sound('success',650);if(score===6)finish(true,'六座桥全部通过。')}else finish(false,'桥头没有落在平台上。');api.hud({score})};
 const update=(dt,held)=>{
  if(ended)return;elapsed+=dt;
  if(id==='hourglasses'&&state.started){state.a=Math.max(0,state.a-dt);state.b=Math.max(0,state.b-dt)}
  if(id==='elevatorpost'){api.hud({time:60-elapsed});if(elapsed>=60)finish(false,'送达时间结束。')}
  if(id==='crosssignal'){state.spawn+=dt;state.pass+=dt;if(state.spawn>=1.2){state.spawn-=1.2;state.queues[irand(0,1)]++;}if(state.pass>=.55){state.pass-=.55;if(state.queues[state.green]>0){state.queues[state.green]--;score++;}}if(state.queues.some(n=>n>=8))finish(false,'路口堵住了。');else if(elapsed>=45)finish(true,'路口保持畅通！');api.hud({score,time:45-elapsed})}
  if(id==='teatemper'){state.heat=clamp(state.heat+dt*(held.has('action')?16:-7),20,100);if(Math.abs(state.heat-state.target)<4)state.stable+=dt;else state.stable=0;if(state.stable>=3){score++;state.stable=0;if(score===3)finish(true,'三杯温茶都准备好了。');else state.target=[50,70,40][score]}api.hud({score})}
  if(id==='drawbridge'){if(state.growing)state.length=Math.min(420,state.length+dt*125);if(state.flash>0){state.flash-=dt;if(state.flash<=0){state.length=0;state.platform=irand(190,400);state.width=55;}}}
  if(id==='lockrings'){const i=state.locked;if(i<3)state.angles[i]+=dt*(1.2+i*.7)}
  if(id==='parcelsort'){state.y+=dt*(65+score*2);if(state.y>=350){failAttempt('包裹错过了分拣台。');state.n=irand(1,99);state.y=70}}
  if(id==='runwayqueue'){state.busy=Math.max(0,state.busy-dt);state.spawn+=dt;state.planes.forEach(p=>p.fuel-=dt);if(state.spawn>=4){state.spawn-=4;state.planes.push({fuel:irand(17,26),id:state.next++})}if(state.planes.some(p=>p.fuel<=0))finish(false,'有飞机油量耗尽了。');api.hud({score})}
 };
 const label=(c,t,x,y,size=22,color=P.ink)=>text(c,t,x,y,size,color,'center');
 const box=(c,t,x,y,w=90,active=false)=>{roundRect(c,x-w/2,y-30,w,60,12,active?P.gold:P.light);label(c,t,x,y)};
 const draw=c=>{
  background(c);label(c,spec.title,320,30,20);label(c,ended?message:(id==='hourglasses'?'目标 15 秒':`得分 ${score}`),320,402,16,P.muted);
  if(id==='binarylight'){label(c,`目标 ${state.target}`,320,115,32);state.bits.forEach((b,i)=>{box(c,b?'亮':'灭',120+i*100,210,80,i===selected);label(c,2**(4-i),120+i*100,270,25,b?P.ink:P.muted)})}
  if(id==='hourglasses'){[state.a,state.b].forEach((v,i)=>{const x=210+i*220,cap=i?11:7;roundRect(c,x-60,100,120,220,20,P.light);rect(c,x-45,300-v/cap*180,90,v/cap*180,P.gold);label(c,`${cap}秒沙漏`,x,345,20);label(c,v<=0?'流尽':v.toFixed(1),x,130)})}
  if(id==='elevatorpost'){for(let i=0;i<5;i++){const y=340-i*60;line(c,100,y+25,540,y+25);label(c,`${i+1}楼`,100,y);state.people.filter(p=>!p.done&&p!==state.carrying&&p.at===i).forEach((p,j)=>box(c,`→${p.to+1}`,200+j*70,y,58));}box(c,state.carrying?`送${state.carrying.to+1}楼`:'电梯',480,340-state.floor*60,90,true)}
  if(id==='crosssignal'){[0,1].forEach((v,i)=>{const y=160+i*110;circle(c,100,y,24,state.green===i?P.sage:P.red);label(c,i?'纵向':'横向',100,y-45,16);for(let n=0;n<state.queues[i];n++)roundRect(c,150+n*48,y-18,39,36,7,P.blue);});label(c,`${Math.ceil(45-elapsed)} 秒`,320,340)}
  if(id==='teatemper'){roundRect(c,140,130,360,160,25,P.white);rect(c,170,245,300*(state.heat-20)/80,20,P.coral);const x=170+300*(state.target-20)/80;rect(c,x-15,235,30,40,P.sage);label(c,`${state.heat.toFixed(0)}° / 目标 ${state.target}°`,320,185,28);label(c,`稳定 ${state.stable.toFixed(1)} / 3 秒`,320,330)}
  if(id==='drawbridge'){rect(c,30,300,100,80,P.sage);rect(c,state.platform,300,state.width,80,P.sage);if(state.growing)rect(c,124,300-state.length,6,state.length,P.ink);else rect(c,130,294,state.length,6,P.ink);circle(c,110,284,12,P.coral);label(c,'桥头需要落在绿色平台内',320,90,18)}
  if(id==='numbermachine'){label(c,`目标 ${state.target}`,320,120,28);box(c,state.n,320,220,180,true);label(c,`剩余 ${8-state.steps} 步`,320,315)}
  if(id==='scalepacking'){const l=state.left.reduce((a,b)=>a+b,0),r=state.right.reduce((a,b)=>a+b,0);const tilt=clamp(l-r,-10,10)*4;line(c,320,190,320,335,P.ink,8);line(c,150,230+tilt,490,230-tilt,P.ink,6);box(c,l,150,270+tilt,110);box(c,r,490,270-tilt,110);label(c,`待放：${state.weights.slice(state.index).join(' · ')}`,320,110,24)}
  if(id==='riverkeeper'){rect(c,260,80,120,275,P.blue);rect(c,80,80,170,275,P.light);rect(c,390,80,170,275,P.light);['狼','羊','菜'].forEach((t,i)=>label(c,t,state.items[i]?470:160,140+i*60));box(c,'船',state.side?390:250,330,70,true);label(c,`乘客：${['空船','狼','羊','菜'][selected]}`,320,60,22)}
  if(id==='lockrings'){for(let i=0;i<3;i++){const x=140+i*180;circle(c,x,220,65,P.light);c.beginPath();c.arc(x,220,65,state.targets[i]-.3,state.targets[i]+.3);c.lineWidth=12;c.strokeStyle=P.sage;c.stroke();circle(c,x+Math.cos(state.angles[i])*65,220+Math.sin(state.angles[i])*65,10,i<state.locked?P.sage:P.coral);label(c,i<state.locked?'已锁定':i===state.locked?'当前':'等待',x,325,18)}label(c,`失误 ${mistakes}/3`,320,90)}
  if(id==='parcelsort'){line(c,320,90,320,350,P.line,90);box(c,state.n,320,state.y,80,true);box(c,'奇数',150,340,130);box(c,'偶数',490,340,130);label(c,`失误 ${mistakes}/3`,510,90,18)}
  if(id==='mooncalendar'){const names=['新月','娥眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'];label(c,`寻找：${names[state.target]}`,320,100,28);circle(c,320,230,70,P.ink);c.save();c.beginPath();c.arc(320,230,70,0,Math.PI*2);c.clip();if(selected===4)circle(c,320,230,70,P.gold);else if(selected!==0){circle(c,320,230,70,P.gold);circle(c,320+(selected<4?-1:1)*[0,25,70,110,0,110,70,25][selected],230,70,P.ink)}c.restore();label(c,`${selected+1} / 8`,320,340)}
  if(id==='runwayqueue'){state.planes.forEach((p,i)=>{const x=100+(i%5)*110,y=150+Math.floor(i/5)*85;box(c,`航班${p.id}`,x,y,100,i===selected);label(c,`${Math.ceil(p.fuel)}秒`,x,y+40,15,p.fuel<7?P.red:P.muted)});label(c,state.busy?`跑道清理 ${state.busy.toFixed(1)}秒`:'跑道空闲',320,340,22)}
 };
 return {press,release,update,draw};
}
