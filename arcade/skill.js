import {P,W,H,clamp,rand,irand,dist,roundRect,rect,circle,line,text,background,DIRS,ARROWS,ACTION} from './shared.js';

const one=(label='行动')=>[{...ACTION,label}];
const lr=(label='确认')=>[{id:'left',label:'向左',key:'ArrowLeft'},{id:'right',label:'向右',key:'ArrowRight'},{...ACTION,label}];
const five=label=>[...ARROWS.map(c=>({...c})),{...ACTION,label}];
const holes=['KeyA','KeyS','KeyD','KeyF','KeyG'].map((key,i)=>({id:String(i),label:`洞位 ${i+1}`,key,repeat:false}));
const lanes=['KeyA','KeyS','KeyD','KeyF'].map((key,i)=>({id:String(i),label:`轨道 ${i+1}`,key,repeat:false}));
const defs=[
 ['whack','打地鼠','skill','地鼠冒头时，按下对应洞位的按键。','A / S / D / F / G 对应五个洞。打中地鼠加 10 分，避开炸弹；30 秒争取 150 分。',holes,'Whack-a-mole'],
 ['rhythm','节奏落键','skill','在音符落到判定线时按下对应轨道。','A / S / D / F 对应四轨。错过或空按会失误，累计 6 次失误结束；目标 300 分。',lanes,'Rhythm games / Piano Tiles'],
 ['reaction','反应测试','skill','等待灯变绿，再尽快按下按键。','按空格开始每轮等待，绿灯亮起后再按。抢按不计成绩；完成 5 次有效测试。',one('准备 / 反应'),'Reaction time test'],
 ['simon','记忆灯阵','skill','记住闪灯顺序，再按相同顺序复现。','四个方向对应四盏灯。先看演示，随后输入；记住 6 轮即可完成，按错结束。',ARROWS.map(c=>({...c,repeat:false})),'Simon'],
 ['knife','飞刀挑战','skill','把飞刀插入旋转木盘，避开已插入的刀。','空格发射一把飞刀。木盘会改变转速，成功插入 12 把即可完成，撞刀结束。',one('投刀'),'Knife Hit'],
 ['pins','见缝插针','skill','将细针插入转动圆盘的空隙。','空格插入一根针。圆盘会周期反转，插入 15 根即可完成，针与针相碰结束。',one('插针'),'aa'],
 ['target','移动靶场','skill','当移动靶经过准星时果断射击。','空格射击固定准星。共 10 发，靶心距离决定得分；目标 150 分。',one('射击'),'Shooting gallery'],
 ['archery','弓箭手','sport','调整角度和力度，让箭落在靶心。','左右调整角度，按住空格蓄力，松开射箭。共 8 支箭，目标 150 分。',lr('蓄力 / 射箭'),'Archery'],
 ['basketball','投篮高手','sport','控制出手力度，让篮球沿弧线落入篮筐。','按住空格蓄力、松开投篮。篮球从上方落入篮筐才算进球；8 次投篮争取 3 球。',one('蓄力 / 投篮'),'Basketball shooting'],
 ['golf','迷你高尔夫','sport','绕过障碍，把球送进小洞。','左右瞄准，按住空格蓄力、松开击球。球停稳后可再次击球；8 杆内入洞。',lr('蓄力 / 击球'),'Mini Golf'],
 ['bowling','保龄球','sport','选择出球位置，击倒成排的球瓶。','左右调整出球位置，按住空格蓄力、松开滚球。5 轮，每轮最多两球；目标 35 瓶。',lr('蓄力 / 滚球'),'Bowling'],
 ['penalty','点球大战','sport','观察守门员，选择空档射门。','左右移动落点，空格射门。共 7 次机会，进 5 球即可完成。',lr('射门'),'Penalty Shootout'],
 ['fishing','钓鱼时光','skill','抛下鱼钩，等鱼儿咬钩再收竿。','空格抛竿，出现「咬钩」后再次按下收竿。过早或太慢会失手；8 次内钓到 5 条。',one('抛竿 / 收竿'),'Fishing'],
 ['baseball','棒球挥击','sport','在球到达击球区时挥动球棒。','空格挥棒。击球区在左侧发光圆圈，过早或过晚会挥空；8 球争取 100 分。',one('挥棒'),'Baseball batting'],
 ['boxing','闪避拳击','sport','看清对手预告，躲闪后抓住空档反击。','左右闪避，空格出拳。红色预告后向相反方向躲闪；对手收拳时才能重击。',lr('出拳'),'Boxing'],
 ['volleyball','沙滩排球','sport','移动接球并跳起，把球送过球网。','左右移动，空格跳跃，身体触球自动回击。球落在对方半场得分；先到 5 分获胜。',lr('跳跃'),'Volleyball'],
 ['curling','冰壶','sport','掌握推壶力度，让冰壶停在圆心。','左右瞄准，按住空格蓄力、松开推出。已停下的冰壶可被撞开；5 壶争取 25 分。',lr('蓄力 / 推壶'),'Curling'],
 ['darts','飞镖','sport','控制晃动的准星，瞄准靶盘投镖。','四方向移动准星，空格投掷。靶心 50 分，外圈按扇区计分；9 镖争取 180 分。',five('投镖'),'Darts'],
 ['shuffleboard','桌上推盘','sport','让圆盘滑到高分区，又不要滑过头。','左右调整方向，按住空格蓄力、松开推盘。共 5 盘，越靠近尽头分越高；目标 12 分。',lr('蓄力 / 推盘'),'Shuffleboard'],
 ['balance','平衡木','skill','微调板面的倾斜，保持小球不掉落。','按住左或右调整板面。风会扰动小球，连续保持 30 秒即可完成。',[{id:'left',label:'左倾',key:'ArrowLeft'},{id:'right',label:'右倾',key:'ArrowRight'}],'Balance ball'],
 ['stack','叠高塔','skill','让移动方块与下面的方块对齐。','空格落下方块。超出部分会被切掉，完全错开即结束；叠到 12 层。',one('落下'),'Stack'],
 ['bottleflip','翻瓶子','skill','蓄力翻转瓶子，让它直立落在右侧桌面。','按住空格蓄力、松开发射。力度影响飞行和旋转，绿色力度带更容易成功；5 次争取 3 次直立。',one('蓄力 / 翻瓶'),'Bottle Flip'],
 ['jumprope','跳绳','sport','绳子贴近脚下时跳起，保持节奏。','空格跳跃。绳子变为橘色时即将经过脚下；跳过 20 次完成，绊绳 3 次结束。',one('跳跃'),'Jump rope'],
 ['hammer','精准敲钉','skill','抓住力度指针进入绿色区间的瞬间。','空格敲下一锤。绿色区间重击、黄色区间轻击、红色会伤木板；完成 5 根钉子。',one('敲锤'),'Hammering timing games'],
 ['slice','节奏切片','skill','食材经过切线时切下，避开石头。','空格切一刀。切到食材加分，切到石头会损伤刀；30 秒争取 150 分。',one('切下'),'Perfect Slices / Slice Master'],
 ['bubblewrap','捏泡泡','skill','移动光标，把一整张泡泡纸按下去。','四方向选择泡泡，空格按压。没有倒计时，按完 30 个泡泡即可完成。',five('按压'),'Bubble wrap / Pop it'],
 ['spinner','指尖陀螺','skill','一下一下加速，让陀螺转得更久。','空格推动陀螺，每次增加转速。30 秒内累计旋转 50 圈即可完成。',one('推动'),'Fidget Spinner'],
 ['claw','抓娃娃','skill','把夹爪移到娃娃正上方，再按下抓取。','四方向移动夹爪，空格抓取。夹爪与娃娃中心越近越稳；6 次机会争取 3 个。',five('抓取'),'Claw machine'],
 ['coinpusher','推金币','skill','选择落点，借推板把金币挤出前沿。','空格投币，投币口会左右移动。共有 15 枚币，等待金币相互推动，推出 10 枚即可完成。',one('投币'),'Coin pusher'],
 ['plinko','弹珠落盘','skill','选择释放位置，看弹珠穿过钉阵落入得分槽。','左右移动投放口，空格放下弹珠。共 5 颗，中央槽得分最高；目标 200 分。',lr('放球'),'Plinko']
];
export const games=defs.map(([id,title,category,description,instructions,controls,reference])=>({id,title,category,description,instructions,controls,reference}));

const TAU=Math.PI*2;
const normalize=a=>(a%TAU+TAU)%TAU;
const angular=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function session(api,target=null,seconds=null){
 const g={api,score:0,target,time:seconds,t:0,note:'',ended:false,flash:0};
 g.sound=(type='tap',pitch=440)=>api.sound?.(type,pitch);
 g.end=(win,message)=>{if(g.ended)return;g.ended=true;g.note=message;api.finish({win,score:Math.round(g.score),message});};
 g.sync=()=>api.hud({score:Math.round(g.score),goal:target==null?'慢慢来':target,time:g.time==null?'不限时':Math.max(0,Math.ceil(g.time)),message:g.note});
 g.build=spec=>{g.sync();return{
  update(dt,held){if(g.ended)return;g.t+=dt;g.flash=Math.max(0,g.flash-dt);if(g.time!=null)g.time-=dt;spec.update?.(dt,held);if(g.time!=null&&g.time<=0&&!g.ended)g.end(g.score>=(target??0),`时间到，获得 ${Math.round(g.score)} 分。`);g.sync();},
  draw(ctx){ctx.save();background(ctx,spec.bg||P.bg);spec.draw(ctx);if(g.note)text(ctx,g.note,320,420,14,P.muted,'center',500);ctx.restore();},
  press(key){if(!g.ended){spec.press?.(key);g.sync();}},
  release(key){if(!g.ended){spec.release?.(key);g.sync();}},
  destroy(){spec.destroy?.();}
 };};
 return g;
}
function powerbar(ctx,p,label='力度',good=null){const x=220,y=378,w=200;text(ctx,label,x-16,y+8,13,P.muted,'right');roundRect(ctx,x,y,w,16,8,P.line);if(good)rect(ctx,x+good[0]*w,y,(good[1]-good[0])*w,16,P.sage,6);roundRect(ctx,x,y,Math.max(3,clamp(p,0,1)*w),16,8,P.gold);line(ctx,x+clamp(p,0,1)*w,y-3,x+clamp(p,0,1)*w,y+19,P.ink,3);}
function sprite(api,ctx,name,x,y,size){api.sprite(ctx,name,x-size/2,y-size/2,size,size);}
function crosshair(ctx,x,y,r=17,color=P.ink){circle(ctx,x,y,r,null,color);line(ctx,x-r-6,y,x+r+6,y,color,2);line(ctx,x,y-r-6,x,y+r+6,color,2);}
function aimLine(ctx,x,y,a,len=65){ctx.save();ctx.setLineDash([5,6]);line(ctx,x,y,x+Math.cos(a)*len,y+Math.sin(a)*len,P.ink,2);ctx.restore();}

function whack(api){
 const g=session(api,150,30),moles=Array(5).fill(null),flashes=Array(5).fill(0);let spawn=.4;
 g.note='看洞位下方的按键，避开红色炸弹。';
 return g.build({bg:'#e9eddf',update(dt){spawn-=dt;for(let i=0;i<5;i++){flashes[i]=Math.max(0,flashes[i]-dt);if(moles[i]&&(moles[i].life-=dt)<=0)moles[i]=null;}if(spawn<=0){spawn=rand(.45,.8);const free=moles.map((m,i)=>m?null:i).filter(i=>i!==null);if(free.length)moles[free[irand(0,free.length-1)]]={life:rand(1.1,1.7),bomb:Math.random()<.18};}},
 draw(ctx){text(ctx,'每个洞位对应一个按键',320,52,20,P.ink,'center');for(let i=0;i<5;i++){const x=80+i*120;ctx.beginPath();ctx.ellipse(x,285,48,18,0,0,TAU);ctx.fillStyle='#bcc7aa';ctx.fill();if(moles[i]){sprite(api,ctx,moles[i].bomb?'bomb':'mole',x,250,86);if(moles[i].bomb)circle(ctx,x,210,7,P.red);}if(flashes[i]>0)circle(ctx,x,250,48,null,P.gold);roundRect(ctx,x-28,325,56,39,12,flashes[i]>0?P.gold:P.white);text(ctx,['A','S','D','F','G'][i],x,345,18,P.ink,'center');}},
 press(k){const i=Number(k);if(!Number.isInteger(i)||i<0||i>4)return;flashes[i]=.22;if(moles[i]){const bad=moles[i].bomb;g.score=Math.max(0,g.score+(bad?-15:10));moles[i]=null;g.note=bad?'碰到炸弹了，扣 15 分。':'打中了，继续看看其他洞位。';g.sound(bad?'tap':'pop',bad?180:600);}else{g.score=Math.max(0,g.score-1);g.note='这个洞现在没有地鼠。';}}
 });
}
function rhythm(api){
 const g=session(api,300,30),notes=[],glow=Array(4).fill(0);let spawn=.3,miss=0,combo=0;
 g.note='音符进入横线附近时，按对应轨道。';
 function mistake(){miss++;combo=0;g.note=`失误 ${miss} / 6`;if(miss>=6)g.end(false,'失误达到 6 次，再试一次节奏吧。');}
 return g.build({update(dt){spawn-=dt;if(spawn<=0){spawn=rand(.43,.7);notes.push({lane:irand(0,3),y:38});}for(const n of notes)n.y+=185*dt;for(let i=notes.length-1;i>=0;i--)if(notes[i].y>390){notes.splice(i,1);mistake();}for(let i=0;i<4;i++)glow[i]=Math.max(0,glow[i]-dt);},
 draw(ctx){for(let i=0;i<4;i++){roundRect(ctx,135+i*95,35,85,355,14,glow[i]>0?'#e5d1ae':'#e9eddf');text(ctx,['A','S','D','F'][i],177+i*95,370,18,P.ink,'center');}line(ctx,130,330,515,330,P.coral,4);for(const n of notes)roundRect(ctx,147+n.lane*95,n.y-12,61,24,9,[P.sage,P.blue,P.purple,P.coral][n.lane]);text(ctx,`连击 ${combo} · 失误 ${miss}/6`,320,17,13,P.muted,'center');},
 press(k){const lane=Number(k);if(!Number.isInteger(lane)||lane<0||lane>3)return;glow[lane]=.16;const candidates=notes.filter(n=>n.lane===lane),n=candidates.sort((a,b)=>Math.abs(a.y-330)-Math.abs(b.y-330))[0];if(n&&Math.abs(n.y-330)<32){const perfect=Math.abs(n.y-330)<14;notes.splice(notes.indexOf(n),1);g.score+=perfect?20:10;combo++;g.note=perfect?'正好踩上节拍！':'接住了，再稳一点。';g.sound('pop',400+lane*90);}else mistake();}
 });
}
function reaction(api){
 const g=session(api,5),times=[];let phase='idle',delay=0,elapsed=0,cool=0;
 g.note='按一下准备，等绿灯后再次按下。';
 return g.build({update(dt){if(phase==='wait'){delay-=dt;if(delay<=0){phase='green';elapsed=0;g.note='现在！';g.sound('soft',700);}}else if(phase==='green')elapsed+=dt;else if(phase==='result')cool-=dt;},
 draw(ctx){const c=phase==='green'?P.sage:phase==='wait'?P.coral:P.light;roundRect(ctx,130,80,380,255,30,c);text(ctx,phase==='green'?'现在按！':phase==='wait'?'等待变绿':phase==='result'?`${Math.round(times.at(-1)||0)} ms`:'准备好了吗？',320,192,40,P.ink,'center');text(ctx,phase==='result'?'按一下，开始下一轮':phase==='wait'?'不要抢按':`${times.length} / 5 次有效测试`,320,256,18,P.ink,'center');if(times.length)text(ctx,`最快 ${Math.min(...times)} ms`,320,365,18,P.muted,'center');},
 press(k){if(k!=='action')return;if(phase==='idle'||(phase==='result'&&cool<=0)){phase='wait';delay=rand(1.4,3.6);g.note='等绿灯，不要提前按。';}else if(phase==='wait'){phase='idle';g.note='抢按了。这次不计成绩，按一下重新准备。';}else if(phase==='green'){const ms=Math.round(elapsed*1000);times.push(ms);g.score=times.length;phase='result';cool=.25;g.note=`本次 ${ms} 毫秒`;g.sound('pop',700);if(times.length===5)g.end(true,`平均 ${Math.round(times.reduce((a,b)=>a+b,0)/5)} ms，最快 ${Math.min(...times)} ms。`);}}
 });
}
function simon(api){
 const g=session(api,6),seq=[irand(0,3)],keys=['up','right','down','left'],col=[P.sage,P.gold,P.blue,P.purple];let phase='show',clock=-.5,input=0,lit=-1,litTime=0;
 g.note='先看闪灯的顺序。';
 return g.build({update(dt){if(phase==='show'){clock+=dt;if(clock<0){lit=-1;return;}const i=Math.floor(clock/.72);if(i>=seq.length){phase='input';input=0;lit=-1;g.note='轮到你了，按方向键复现。';}else lit=clock%.72<.47?seq[i]:-1;}else{litTime-=dt;if(litTime<=0)lit=-1;}},
 draw(ctx){const pos=[[320,100],[435,215],[320,330],[205,215]];pos.forEach(([x,y],i)=>{roundRect(ctx,x-48,y-43,96,86,22,lit===i?col[i]:P.light);text(ctx,['↑','→','↓','←'][i],x,y,30,lit===i?P.ink:P.muted,'center');});text(ctx,`第 ${seq.length} 轮`,320,215,18,P.ink,'center');},
 press(k){const i=keys.indexOf(k);if(i<0||phase!=='input')return;lit=i;litTime=.22;g.sound('pop',300+i*100);if(i!==seq[input]){g.end(false,`顺序记错了，完成 ${g.score} 轮。`);return;}input++;if(input===seq.length){g.score=seq.length;if(g.score===6){g.end(true,'连续记住 6 轮，记忆力满格！');return;}seq.push(irand(0,3));phase='show';clock=-.8;g.note='下一轮多一盏灯，继续观察。';}}
 });
}
function knife(api){
 const g=session(api,12);let angle=0,stuck=[0,2.5],shot=null,apple=.9;
 g.note='看准木盘边缘的空位再投刀。';
 return g.build({update(dt){angle+=dt*(1.1+.55*Math.sin(g.t*.8));if(shot!==null){shot-=760*dt;if(shot<=252){const a=normalize(Math.PI/2-angle);if(stuck.some(v=>angular(v,a)<.19)){g.end(false,'飞刀碰到了已经插入的刀。');return;}stuck.push(a);g.score++;shot=null;g.sound('pop',480);if(g.score>=12)g.end(true,'12 把飞刀全部插入！');}}},
 draw(ctx){circle(ctx,320,174,78,'#d2b18d');circle(ctx,320,174,61,null,'#b28d65');circle(ctx,320,174,41,null,'#b28d65');for(const a of stuck){const u=a+angle,x=320+Math.cos(u)*76,y=174+Math.sin(u)*76;line(ctx,x,y,x+Math.cos(u)*53,y+Math.sin(u)*53,P.ink,5);line(ctx,x,y,x+Math.cos(u)*27,y+Math.sin(u)*27,P.white,9);}const ax=320+Math.cos(apple+angle)*65,ay=174+Math.sin(apple+angle)*65;sprite(api,ctx,'apple',ax,ay,30);line(ctx,320,shot??385,320,(shot??385)-42,P.ink,5);line(ctx,320,(shot??385)-20,320,(shot??385)-42,P.white,9);text(ctx,`还剩 ${12-g.score} 把`,320,32,17,P.muted,'center');},
 press(k){if(k==='action'&&shot===null)shot=390;}
 });
}
function pins(api){
 const g=session(api,15);let angle=0,pins=[0,Math.PI],flash=0;
 g.note='空格插针；留意圆盘突然反向。';
 return g.build({update(dt){const dir=Math.floor(g.t/3)%2?-1:1;angle+=dir*dt*(.8+g.score*.035);flash=Math.max(0,flash-dt);},
 draw(ctx){circle(ctx,320,174,50,P.ink);text(ctx,15-g.score,320,174,30,P.white,'center');pins.forEach((a,i)=>{const u=a+angle,x=320+Math.cos(u)*122,y=174+Math.sin(u)*122;line(ctx,320+Math.cos(u)*45,174+Math.sin(u)*45,x,y,P.ink,3);circle(ctx,x,y,10,P.ink);text(ctx,i+1,x,y,11,P.white,'center');});line(ctx,320,370,320,335,flash>0?P.coral:P.sage,3);circle(ctx,320,380,13,flash>0?P.coral:P.sage);text(ctx,'下一根',350,376,14,P.muted);},
 press(k){if(k!=='action')return;const a=normalize(Math.PI/2-angle);flash=.18;if(pins.some(v=>angular(a,v)<.2)){g.end(false,'针尖碰到了相邻的针。');return;}pins.push(a);g.score++;g.sound('tap',520);if(g.score>=15)g.end(true,'所有细针都稳稳插好了。');}
 });
}
function target(api){
 const g=session(api,150);let shots=0,mark=null,cool=0;const targetPos=()=>({x:320+205*Math.sin(g.t*1.5),y:220+85*Math.sin(g.t*3)});
 g.note='靶经过中央准星时，按空格射击。';
 return g.build({update(dt){cool=Math.max(0,cool-dt);},draw(ctx){rect(ctx,40,70,560,310,'#e9eddf',22);const p=targetPos();[45,30,15].forEach((r,i)=>circle(ctx,p.x,p.y,r,[P.white,P.coral,P.gold][i]));crosshair(ctx,320,220,23);if(mark&&cool>0){circle(ctx,mark.x,mark.y,9,P.ink);text(ctx,`+${mark.points}`,320,120,26,P.ink,'center');}text(ctx,`已用 ${shots} / 10 发`,320,38,17,P.muted,'center');},
 press(k){if(k!=='action'||cool>0)return;const p=targetPos(),d=dist(p.x,p.y,320,220),points=d<15?50:d<30?25:d<46?10:0;g.score+=points;shots++;mark={x:320,y:220,points};cool=.3;g.note=points?`命中！获得 ${points} 分。`:'落空了，再等靶靠近中心。';g.sound(points?'pop':'tap',points?600:180);if(shots===10)g.end(g.score>=150,`10 发结束，共 ${g.score} 分。`);}
 });
}
function archery(api){
 const g=session(api,150);let angle=-.67,charging=false,power=0,arrow=null,shots=0,cool=0,targetY=210,hit=null;
 g.note='左右瞄准，按住空格蓄力，松开射箭。';
 function complete(points){g.score+=points;shots++;g.note=points?`靶上 ${points} 分！`:'这一箭落空了。';hit=arrow;arrow=null;cool=.7;g.sound(points?'pop':'tap',points?600:180);if(shots>=8)g.end(g.score>=150,`8 支箭结束，共 ${g.score} 分。`);}
 return g.build({update(dt,held){cool=Math.max(0,cool-dt);if(!arrow&&cool===0){if(held.has('left'))angle=clamp(angle-dt*.6,-1.25,-.12);if(held.has('right'))angle=clamp(angle+dt*.6,-1.25,-.12);}if(charging)power=Math.min(1,power+dt*.65);if(arrow){const oldX=arrow.x;arrow.vy+=330*dt;arrow.x+=arrow.vx*dt;arrow.y+=arrow.vy*dt;if(oldX<520&&arrow.x>=520){const d=Math.abs(arrow.y-targetY);complete(d<12?50:d<27?25:d<55?10:0);}else if(arrow.y>390||arrow.x>620||arrow.y<-80)complete(0);}},
 draw(ctx){rect(ctx,35,365,570,26,P.light,10);line(ctx,520,130,520,365,'#b69b7e',7);ctx.save();ctx.translate(520,targetY);ctx.scale(.4,1);[60,42,23,10].forEach((r,i)=>circle(ctx,0,0,r,[P.white,P.blue,P.coral,P.gold][i]));ctx.restore();line(ctx,70,290,70,350,P.ink,5);aimLine(ctx,78,325,angle,90);if(arrow){const a=Math.atan2(arrow.vy,arrow.vx);line(ctx,arrow.x-Math.cos(a)*27,arrow.y-Math.sin(a)*27,arrow.x,arrow.y,P.ink,3);}text(ctx,`第 ${shots+1} / 8 支箭`,320,36,16,P.muted,'center');powerbar(ctx,power);},
 press(k){if(k==='action'&&!arrow&&cool===0){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;const speed=270+power*360;arrow={x:78,y:325,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};power=0;}}
 });
}
function basketball(api){
 const g=session(api,3);let charging=false,power=0,b=null,shots=0,cool=0,scored=false;
 g.note='按住蓄力，松开投篮；从上方落入才算进。';
 function doneShot(){shots++;b=null;charging=false;power=0;cool=.65;if(g.score>=3)g.end(true,`投进 3 球！用了 ${shots} 次出手。`);else if(shots>=8)g.end(false,`8 次出手，共投进 ${g.score} 球。`);}
 return g.build({update(dt){cool=Math.max(0,cool-dt);if(charging)power=Math.min(1,power+dt*.55);if(b){const oldY=b.y;b.vy+=370*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(!scored&&oldY<205&&b.y>=205&&b.vy>0&&Math.abs(b.x-478)<26){scored=true;g.score++;g.note='空心入网！';g.sound('pop',700);}if(b.y>360||b.x>620)doneShot();}},
 draw(ctx){rect(ctx,35,356,570,30,'#e6d6bc',8);line(ctx,525,110,525,357,P.muted,6);rect(ctx,504,126,8,90,P.white,3);line(ctx,449,205,507,205,P.coral,5);for(let i=0;i<5;i++)line(ctx,450+i*13,208,463+i*8,253,'#b1b6a8',1.5);line(ctx,463,253,495,253,'#b1b6a8',1.5);sprite(api,ctx,'basketball',b?.x??110,b?.y??330,36);text(ctx,`已投 ${shots} / 8 次`,320,37,16,P.muted,'center');if(charging||!b)powerbar(ctx,power,'力度',[.49,.55]);},
 press(k){if(k==='action'&&!b&&cool===0){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;const v=240+power*380,a=-.91;b={x:110,y:330,vx:Math.cos(a)*v,vy:Math.sin(a)*v};scored=false;}}
 });
}

function golf(api){
 const g=session(api,1),ball={x:90,y:325,vx:0,vy:0},hole={x:546,y:104},walls=[{x:252,y:165,w:42,h:180},{x:390,y:80,w:35,h:160}];let angle=-.5,charging=false,power=0,strokes=0,rest=0;
 g.note='绕过两道障碍；球停稳后再击球。';
 const moving=()=>Math.hypot(ball.vx,ball.vy)>8;
 return g.build({bg:'#e0e9d2',update(dt,held){if(!moving()){ball.vx=ball.vy=0;if(held.has('left'))angle-=dt*1.7;if(held.has('right'))angle+=dt*1.7;}if(charging)power=Math.min(1,power+dt*.65);if(moving()){const old={x:ball.x,y:ball.y};ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.vx*=Math.exp(-1.35*dt);ball.vy*=Math.exp(-1.35*dt);if(ball.x<49||ball.x>591){ball.x=clamp(ball.x,49,591);ball.vx*=-.72;}if(ball.y<55||ball.y>377){ball.y=clamp(ball.y,55,377);ball.vy*=-.72;}for(const w of walls)if(ball.x>w.x-9&&ball.x<w.x+w.w+9&&ball.y>w.y-9&&ball.y<w.y+w.h+9){if(old.x<=w.x-9||old.x>=w.x+w.w+9){ball.x=old.x;ball.vx*=-.7;}else{ball.y=old.y;ball.vy*=-.7;}}if(dist(ball.x,ball.y,hole.x,hole.y)<15&&Math.hypot(ball.vx,ball.vy)<150){ball.x=hole.x;ball.y=hole.y;g.score=1;g.end(true,`${strokes} 杆入洞，漂亮！`);}rest=0;}else if(strokes>=8){rest+=dt;if(rest>.6)g.end(false,'8 杆用完了，下次试试沿球场边缘绕行。');}},
 draw(ctx){roundRect(ctx,38,44,564,344,24,'#cbdcba',P.sage);for(const w of walls)roundRect(ctx,w.x,w.y,w.w,w.h,8,'#afbf9f');circle(ctx,hole.x,hole.y,14,P.ink);line(ctx,hole.x,hole.y,hole.x,hole.y-46,P.ink,3);ctx.beginPath();ctx.moveTo(hole.x,hole.y-46);ctx.lineTo(hole.x+27,hole.y-37);ctx.lineTo(hole.x,hole.y-28);ctx.fillStyle=P.coral;ctx.fill();sprite(api,ctx,'ball',ball.x,ball.y,21);if(!moving())aimLine(ctx,ball.x,ball.y,angle,85);text(ctx,`${strokes} / 8 杆`,70,67,15,P.ink);if(charging)powerbar(ctx,power);},
 press(k){if(k==='action'&&!moving()&&strokes<8){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;const speed=100+power*600;ball.vx=Math.cos(angle)*speed;ball.vy=Math.sin(angle)*speed;strokes++;g.sound('tap',460);}}
 });
}
function bowling(api){
 const g=session(api,35),pins=[];let x=320,b=null,charging=false,power=0,round=1,throwInRound=0,cool=0;
 function rack(){pins.length=0;for(let r=0;r<4;r++)for(let c=0;c<=r;c++)pins.push({x:320+(c-r/2)*29,y:110-r*24,up:true,tilt:0});}rack();
 g.note='左右选择出球位置，松开空格滚球。';
 function settle(){b=null;cool=.8;throwInRound++;if(!pins.some(p=>p.up)||throwInRound>=2){round++;throwInRound=0;if(round<=5)rack();}if(round>5)g.end(g.score>=35,`5 轮共击倒 ${g.score} 个球瓶。`);}
 return g.build({update(dt,held){cool=Math.max(0,cool-dt);if(!b&&!charging&&cool===0){if(held.has('left'))x-=190*dt;if(held.has('right'))x+=190*dt;x=clamp(x,225,415);}if(charging)power=Math.min(1,power+dt*.7);if(b){b.y-=b.speed*dt;for(const p of pins)if(p.up&&dist(p.x,p.y,b.x,b.y)<28){p.up=false;g.score++;g.sound('pop',430);for(const q of pins)if(q.up&&q.y<p.y+4&&dist(q.x,q.y,p.x,p.y)<64&&Math.abs(q.x-b.x)<52){q.up=false;g.score++;}}if(b.y<-15)settle();}},
 draw(ctx){roundRect(ctx,183,28,274,365,20,'#ead7b7');for(let i=0;i<10;i++)line(ctx,200+i*25,33,200+i*25,390,'#ddc6a2',1);line(ctx,205,310,435,310,P.muted,3);pins.forEach(p=>{if(p.up)sprite(api,ctx,'pin',p.x,p.y,29);else{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(1.2);sprite(api,ctx,'pin',0,0,27);ctx.restore();}});circle(ctx,b?.x??x,b?.y??348,17,P.purple);circle(ctx,(b?.x??x)-5,(b?.y??348)-5,2,P.ink);circle(ctx,(b?.x??x)+5,(b?.y??348)-5,2,P.ink);text(ctx,`第 ${Math.min(round,5)} / 5 轮 · 第 ${throwInRound+1} 球`,320,16,14,P.muted,'center');if(charging)powerbar(ctx,power);},
 press(k){if(k==='action'&&!b&&cool===0){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;b={x,y:348,speed:180+power*320};power=0;}}
 });
}
function penalty(api){
 const g=session(api,5);let aim=320,keeper=320,ball=null,shots=0,cool=0,last='';
 g.note='瞄准守门员两侧的空档。';
 return g.build({bg:'#e0e8d3',update(dt,held){cool=Math.max(0,cool-dt);keeper=320+135*Math.sin(g.t*1.5);if(!ball){if(held.has('left'))aim-=210*dt;if(held.has('right'))aim+=210*dt;aim=clamp(aim,151,489);}else{ball.t+=dt;if(ball.t>=.62){const save=Math.abs(ball.tx-keeper)<49;shots++;if(!save){g.score++;g.note='球进了！';g.sound('pop',680);}else{g.note='被守门员扑到了。';g.sound('tap',170);}last=save?'扑出':'进球';ball=null;cool=.65;if(g.score>=5)g.end(true,`${shots} 次射门攻入 5 球！`);else if(shots>=7)g.end(false,`7 次机会结束，共进 ${g.score} 球。`);}}},
 draw(ctx){roundRect(ctx,126,68,388,173,5,P.white,P.ink);for(let i=0;i<13;i++)line(ctx,130+i*32,73,130+i*32,237,P.line,1);for(let i=0;i<6;i++)line(ctx,130,73+i*32,510,73+i*32,P.line,1);sprite(api,ctx,'player',keeper,203,75);line(ctx,70,359,570,359,P.white,3);if(ball){const p=clamp(ball.t/.62,0,1);sprite(api,ctx,'ball',320+(ball.tx-320)*p,359-205*p-Math.sin(p*Math.PI)*35,30-12*p);}else sprite(api,ctx,'ball',320,356,31);crosshair(ctx,aim,145,17,P.coral);text(ctx,`已射 ${shots} / 7 次${last?' · '+last:''}`,320,28,16,P.muted,'center');},press(k){if(k==='action'&&!ball&&cool===0)ball={t:0,tx:aim};}
 });
}
function fishing(api){
 const g=session(api,5);let phase='ready',wait=0,bite=0,tries=0,cool=0,fishX=120;
 g.note='空格抛竿，等到鱼咬钩再收竿。';
 function result(ok){tries++;phase='result';cool=.6;if(ok){g.score++;g.note='钓到一条！再按空格继续。';g.sound('pop',650);}else g.note='鱼儿跑掉了，按空格重新抛竿。';if(g.score>=5)g.end(true,`用了 ${tries} 次，钓到了 5 条鱼。`);else if(tries>=8)g.end(false,`8 次机会结束，钓到 ${g.score} 条。`);}
 return g.build({bg:'#e8eff0',update(dt){cool=Math.max(0,cool-dt);fishX=320+180*Math.sin(g.t*.7);if(phase==='wait'){wait-=dt;if(wait<=0){phase='bite';bite=.85;g.note='咬钩了！现在收竿！';g.sound('soft',720);}}else if(phase==='bite'){bite-=dt;if(bite<=0)result(false);}},
 draw(ctx){rect(ctx,0,175,640,230,'#bcd7db');for(let r=0;r<4;r++){ctx.beginPath();for(let x=0;x<=640;x+=8){const y=187+r*53+Math.sin(x*.027+g.t*1.5+r)*4;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle='#d3e5e5';ctx.lineWidth=2;ctx.stroke();}line(ctx,110,163,230,75,'#aa8c69',7);if(phase==='wait'||phase==='bite'){line(ctx,230,75,345,phase==='bite'?235+Math.sin(g.t*35)*12:210,P.muted,2);circle(ctx,345,phase==='bite'?235+Math.sin(g.t*35)*12:210,8,P.coral);}sprite(api,ctx,'fish',fishX,300+Math.sin(g.t)*20,72);text(ctx,phase==='bite'?'咬钩！':phase==='wait'?'静静等待…':'按空格抛竿',410,100,26,phase==='bite'?P.coral:P.ink,'center');text(ctx,`抛竿 ${tries} / 8 次`,320,36,16,P.muted,'center');},press(k){if(k!=='action')return;if((phase==='ready'||phase==='result')&&cool===0){phase='wait';wait=rand(1.3,3.8);g.note='浮漂还没动，耐心等一下。';}else if(phase==='bite')result(true);else if(phase==='wait')result(false);}
 });
}
function baseball(api){
 const g=session(api,100);let phase='wait',clock=.8,ball={x:550,y:145},pitch=0,swing=0,flight=null;
 g.note='球进入左侧圆圈时挥棒。';
 function next(hit){pitch++;if(hit){g.score+=hit;g.note=`击中了！+${hit} 分`;g.sound('pop',650);}else g.note='挥空了，等球再靠近一点。';phase='result';clock=hit?1.2:.6;if(pitch>=8)g.end(g.score>=100,`8 球结束，共 ${g.score} 分。`);}
 return g.build({bg:'#e4ebd8',update(dt){swing=Math.max(0,swing-dt);if(phase==='wait'||phase==='result'){clock-=dt;if(flight){flight.x+=flight.vx*dt;flight.y+=flight.vy*dt;flight.vy+=180*dt;}if(clock<=0){phase='pitch';ball={x:550,y:145};flight=null;}}else if(phase==='pitch'){ball.x-=250*dt;ball.y=145+(550-ball.x)*.37;if(ball.x<72)next(0);}},
 draw(ctx){ctx.beginPath();ctx.moveTo(90,345);ctx.lineTo(495,92);ctx.lineTo(585,260);ctx.lineTo(180,393);ctx.closePath();ctx.fillStyle='#e7d5b5';ctx.fill();circle(ctx,125,302,31,null,P.sage);sprite(api,ctx,'player',80,318,85);const a=swing>0?-1.3+(.28-swing)*9:-.4;line(ctx,100,305,100+Math.cos(a)*65,305+Math.sin(a)*65,'#a27b51',9);if(phase==='pitch')sprite(api,ctx,'ball',ball.x,ball.y,22);if(flight)sprite(api,ctx,'ball',flight.x,flight.y,22);text(ctx,`第 ${Math.min(pitch+1,8)} / 8 球`,320,35,16,P.muted,'center');},
 press(k){if(k!=='action'||phase!=='pitch')return;swing=.28;const d=dist(ball.x,ball.y,125,302);if(d<43){flight={x:ball.x,y:ball.y,vx:390,vy:-240};next(d<20?40:25);}else next(0);}
 });
}
function boxing(api){
 const g=session(api,8);let phase='ready',timer=1.0,attackSide=1,dodge=0,dodgeTimer=0,punch=0,hp=3,enemy=8;
 g.note='观察红色拳头预告，向相反方向闪避。';
 return g.build({update(dt){dodgeTimer-=dt;if(dodgeTimer<=0)dodge=0;punch=Math.max(0,punch-dt);timer-=dt;if(timer<=0){if(phase==='ready'){phase='windup';timer=.85;attackSide=Math.random()<.5?-1:1;g.note=attackSide<0?'对手左拳预告：向右躲！':'对手右拳预告：向左躲！';}else if(phase==='windup'){phase='attack';timer=.2;if(dodge!==-attackSide){hp--;g.note='被击中了，留意出拳方向。';if(hp<=0)g.end(false,'体力耗尽，试试提前一点闪避。');}else{g.note='躲开了！对手正在收拳，快反击。';g.sound('soft',620);}}else if(phase==='attack'){phase='recover';timer=.8;}else{phase='ready';timer=.8;}}},
 draw(ctx){roundRect(ctx,70,85,500,300,25,'#e2e7d8');for(const y of [110,148,186])line(ctx,70,y,570,y,P.white,4);sprite(api,ctx,'player',320,180,115);sprite(api,ctx,'player',320+dodge*75,330,105);circle(ctx,275,211,22,phase==='windup'&&attackSide<0?P.red:P.coral);circle(ctx,365,211,22,phase==='windup'&&attackSide>0?P.red:P.coral);if(punch>0)circle(ctx,320+dodge*25,265-punch*130,23,P.sage);if(phase==='attack')circle(ctx,320+attackSide*55,300,28,P.red);text(ctx,`你的体力 ${hp} / 3`,145,49,16,P.ink);text(ctx,`对手体力 ${enemy} / 8`,390,49,16,P.ink);},
 press(k){if(k==='left'||k==='right'){dodge=k==='left'?-1:1;dodgeTimer=.55;}else if(k==='action'&&punch===0){punch=.28;if(phase==='recover'){enemy--;g.score++;phase='ready';timer=.65;g.note='反击命中！';g.sound('pop',550);if(enemy<=0)g.end(true,'8 次精准反击，赢下比赛！');}else g.note='对手还在防守，等待收拳空档。';}}
 });
}
function volleyball(api){
 const g=session(api,5),p={x:180,y:355,vy:0},ai={x:480,y:355,vy:0};let b={x:200,y:90,vx:140,vy:0},other=0,cool=0,lastTouch='';
 g.note='用身体接住球，空格跳跃争取更高击点。';
 function point(side){if(side==='player')g.score++;else other++;g.note=side==='player'?'对方落地，你得分！':'己方落地，对手得分。';g.sound('pop',side==='player'?650:200);cool=.9;b={x:side==='player'?190:450,y:100,vx:side==='player'?130:-130,vy:0};lastTouch='';if(g.score>=5||other>=5)g.end(g.score>=5,`比赛结束：${g.score} 比 ${other}。`);}
 return g.build({bg:'#f4e7cf',update(dt,held){if(held.has('left'))p.x-=220*dt;if(held.has('right'))p.x+=220*dt;p.x=clamp(p.x,55,287);p.vy+=700*dt;p.y+=p.vy*dt;if(p.y>=355){p.y=355;p.vy=0;}ai.x+=clamp((b.x-15)-ai.x,-125*dt,125*dt);ai.x=clamp(ai.x,354,585);if(cool>0){cool-=dt;return;}b.vy+=330*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<25||b.x>615){b.x=clamp(b.x,25,615);b.vx*=-1;}if(b.y<20){b.y=20;b.vy=Math.abs(b.vy);}if(Math.abs(b.x-320)<21&&b.y>240){b.x=b.x<320?298:342;b.vx*=-.82;}for(const [body,id] of [[p,'p'],[ai,'ai']])if(dist(b.x,b.y,body.x,body.y-20)<45&&lastTouch!==id){b.vx=id==='p'?rand(150,230):-rand(100,190);b.vy=-rand(300,350);lastTouch=id;g.sound('tap',400);}if(b.y<240)lastTouch='';if(b.y>383)point(b.x<320?'ai':'player');},
 draw(ctx){line(ctx,25,388,615,388,'#d7bc8c',4);line(ctx,320,240,320,388,P.ink,5);rect(ctx,315,240,10,6,P.white);sprite(api,ctx,'player',p.x,p.y,80);sprite(api,ctx,'player',ai.x,ai.y,80);sprite(api,ctx,'ball',b.x,b.y,30);text(ctx,`你 ${g.score} : ${other} 对手`,320,39,23,P.ink,'center');},press(k){if(k==='action'&&p.y>=354){p.vy=-330;g.sound('soft',400);}}
 });
}
function curling(api){
 const g=session(api,25),stones=[];let angle=-Math.PI/2,charging=false,power=0,moving=null,shots=0,cool=0;
 g.note='停在圆心附近得高分；可撞开前一壶。';
 function settle(){const d=dist(moving.x,moving.y,320,117),points=d<22?10:d<48?6:d<79?3:0;g.score+=points;g.note=`这一壶 ${points} 分`;stones.push(moving);moving=null;shots++;cool=.55;if(shots>=5)g.end(g.score>=25,`5 壶结束，获得 ${g.score} 分。`);}
 return g.build({bg:'#e9f0ed',update(dt,held){cool=Math.max(0,cool-dt);if(!moving){if(held.has('left'))angle=clamp(angle-dt*.8,-2.1,-1.04);if(held.has('right'))angle=clamp(angle+dt*.8,-2.1,-1.04);}if(charging)power=Math.min(1,power+dt*.5);if(moving){moving.x+=moving.vx*dt;moving.y+=moving.vy*dt;moving.vx*=Math.exp(-1.45*dt);moving.vy*=Math.exp(-1.45*dt);if(moving.x<133||moving.x>507){moving.x=clamp(moving.x,133,507);moving.vx*=-.5;}if(moving.y<32){moving.y=32;moving.vy*=-.4;}for(const s of stones){const d=dist(moving.x,moving.y,s.x,s.y);if(d>0&&d<30){const nx=(s.x-moving.x)/d,ny=(s.y-moving.y)/d,over=30-d;s.x=clamp(s.x+nx*over,135,505);s.y=clamp(s.y+ny*over,30,390);moving.vx*=.72;moving.vy*=.72;moving.x-=nx*over*.4;moving.y-=ny*over*.4;}}if(Math.hypot(moving.vx,moving.vy)<8)settle();}},
 draw(ctx){roundRect(ctx,116,22,408,374,20,P.white);[83,57,28].forEach((r,i)=>circle(ctx,320,117,r,[P.blue,P.white,P.coral][i]));circle(ctx,320,117,9,P.white);line(ctx,125,290,515,290,P.coral,2);for(const s of stones){circle(ctx,s.x,s.y,15,P.sage);line(ctx,s.x-7,s.y,s.x+7,s.y,P.white,4);}if(moving){circle(ctx,moving.x,moving.y,15,P.ink);line(ctx,moving.x-7,moving.y,moving.x+7,moving.y,P.white,4);}else{circle(ctx,320,356,15,P.ink);aimLine(ctx,320,356,angle,65);}text(ctx,`${shots} / 5 壶`,550,70,15,P.muted,'center');if(charging)powerbar(ctx,power,'力度',[.62,.75]);},
 press(k){if(k==='action'&&!moving&&cool===0){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;const v=120+power*400;moving={x:320,y:356,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v};}}
 });
}
function darts(api){
 const g=session(api,180),hits=[],nums=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];let aim={x:320,y:208},cool=0;
 g.note='准星轻微晃动；瞄准中央红点得 50 分。';
 const actual=()=>({x:aim.x+Math.sin(g.t*4.1)*9,y:aim.y+Math.cos(g.t*3.3)*8});
 return g.build({update(dt,held){cool=Math.max(0,cool-dt);for(const k in DIRS)if(held.has(k)){aim.x+=DIRS[k][0]*150*dt;aim.y+=DIRS[k][1]*150*dt;}aim.x=clamp(aim.x,145,495);aim.y=clamp(aim.y,35,380);},draw(ctx){for(let i=0;i<20;i++){const a=-Math.PI/2+i*TAU/20;ctx.beginPath();ctx.moveTo(320,208);ctx.arc(320,208,151,a,a+TAU/20);ctx.closePath();ctx.fillStyle=i%2?P.light:P.white;ctx.fill();text(ctx,nums[i],320+Math.cos(a+Math.PI/20)*169,208+Math.sin(a+Math.PI/20)*169,12,P.ink,'center');}circle(ctx,320,208,150,null,P.ink);circle(ctx,320,208,115,null,P.coral);circle(ctx,320,208,73,null,P.sage);circle(ctx,320,208,24,P.sage);circle(ctx,320,208,11,P.coral);for(const h of hits){circle(ctx,h.x,h.y,4,P.ink);line(ctx,h.x,h.y,h.x+13,h.y-18,P.ink,2);}const p=actual();crosshair(ctx,p.x,p.y,12);text(ctx,`${hits.length} / 9 镖`,71,55,17,P.muted,'center');},
 press(k){if(k!=='action'||cool>0)return;const p=actual(),d=dist(p.x,p.y,320,208),a=normalize(Math.atan2(p.y-208,p.x-320)+Math.PI/2),sector=Math.floor(a/TAU*20);let pts=d<11?50:d<24?25:d<=151?nums[sector]*(d>137?2:d>68&&d<80?3:1):0;hits.push(p);g.score+=pts;cool=.25;g.note=`这一镖 ${pts} 分`;g.sound('pop',400+pts*5);if(hits.length>=9)g.end(g.score>=180,`9 镖结束，共 ${g.score} 分。`);}
 });
}
function shuffleboard(api){
 const g=session(api,12),pucks=[];let angle=-Math.PI/2,charging=false,power=0,moving=null,shots=0,cool=0;
 g.note='停入前端的得分区；滑过顶线会得零分。';
 function settle(){let points=0;if(moving.y>=42&&moving.y<84)points=4;else if(moving.y<131&&moving.y>=84)points=3;else if(moving.y<181&&moving.y>=131)points=2;else if(moving.y<231&&moving.y>=181)points=1;g.score+=points;shots++;g.note=`第 ${shots} 盘：${points} 分`;pucks.push(moving);moving=null;cool=.4;if(shots>=5)g.end(g.score>=12,`5 盘总分 ${g.score}。`);}
 return g.build({bg:'#efe6d8',update(dt,held){cool=Math.max(0,cool-dt);if(!moving){if(held.has('left'))angle=clamp(angle-dt*.6,-1.95,-1.19);if(held.has('right'))angle=clamp(angle+dt*.6,-1.95,-1.19);}if(charging)power=Math.min(1,power+dt*.55);if(moving){moving.x+=moving.vx*dt;moving.y+=moving.vy*dt;moving.vx*=Math.exp(-1.25*dt);moving.vy*=Math.exp(-1.25*dt);if(moving.x<202||moving.x>438){moving.x=clamp(moving.x,202,438);moving.vx*=-.6;}for(const p of pucks){const d=dist(p.x,p.y,moving.x,moving.y);if(d>0&&d<30){const nx=(p.x-moving.x)/d,ny=(p.y-moving.y)/d;p.x+=nx*(30-d);p.y+=ny*(30-d);moving.vx*=.65;moving.vy*=.65;}}if(moving.y<22){moving.y=20;moving.vx=moving.vy=0;}if(Math.hypot(moving.vx,moving.vy)<8)settle();}},
 draw(ctx){roundRect(ctx,180,20,280,380,14,'#d9bb8d');rect(ctx,194,34,252,350,'#ead3b0',8);for(let i=0;i<4;i++){const y=34+i*49;rect(ctx,194,y,252,49,i%2?'#e5d0ad':'#f4e4c8');text(ctx,4-i,320,y+25,22,'#a88a61','center');}line(ctx,194,34,446,34,P.red,3);for(const p of pucks)circle(ctx,p.x,p.y,15,P.sage);if(moving)circle(ctx,moving.x,moving.y,15,P.ink);else{circle(ctx,320,365,15,P.ink);aimLine(ctx,320,365,angle,60);}text(ctx,`${shots} / 5 盘`,510,65,17,P.muted,'center');if(charging)powerbar(ctx,power,'力度',[.53,.69]);},
 press(k){if(k==='action'&&!moving&&cool===0){charging=true;power=0;}},release(k){if(k==='action'&&charging){charging=false;const v=160+power*360;moving={x:320,y:365,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v};}}
 });
}

function balance(api){
 const g=session(api,30,30);let angle=0,angularV=0,x=0,v=0;
 g.note='左右轻轻调整，不要一直向同一侧压。';
 return g.build({update(dt,held){let force=0;if(held.has('left'))force-=1;if(held.has('right'))force+=1;angularV+=(force*.9+Math.sin(g.t*1.7)*.13-angle*.7)*dt;angularV*=Math.exp(-1.8*dt);angle=clamp(angle+angularV*dt,-.48,.48);v+=(Math.sin(angle)*250+Math.sin(g.t*.9)*10)*dt;v*=Math.exp(-.2*dt);x+=v*dt;g.score=Math.min(30,g.t);if(Math.abs(x)>213)g.end(false,`小球滑落了，坚持 ${g.t.toFixed(1)} 秒。`);},
 draw(ctx){ctx.beginPath();ctx.moveTo(280,370);ctx.lineTo(320,261);ctx.lineTo(360,370);ctx.closePath();ctx.fillStyle=P.light;ctx.fill();ctx.save();ctx.translate(320,262);ctx.rotate(angle);roundRect(ctx,-222,-7,444,18,8,'#b59c78');sprite(api,ctx,'ball',x,-25,34);ctx.restore();text(ctx,`${Math.floor(g.t)} / 30 秒`,320,83,28,P.ink,'center');line(ctx,143,383,497,383,P.line,3);text(ctx,'轻按调节，松开让板面稳定',320,126,16,P.muted,'center');}
 });
}
function stack(api){
 const g=session(api,12),placed=[{x:220,w:200}];let x=110,w=200,dir=1,cool=0;
 g.note='对齐下面的方块，再按空格落下。';
 return g.build({update(dt){cool=Math.max(0,cool-dt);if(cool===0){x+=dir*(160+g.score*8)*dt;if(x<45||x+w>595){x=clamp(x,45,595-w);dir*=-1;}}},draw(ctx){const offset=Math.max(0,placed.length-6);placed.forEach((p,i)=>{const y=358-(i-offset)*34;if(y>390||y<100)return;roundRect(ctx,p.x,y,p.w,30,5,[P.sage,P.coral,P.blue,P.purple][i%4]);});const y=358-(placed.length-offset)*34;roundRect(ctx,x,y,w,30,5,P.gold);text(ctx,`${g.score} / 12 层`,320,49,23,P.ink,'center');line(ctx,145,391,495,391,P.line,3);},
 press(k){if(k!=='action'||cool>0)return;const last=placed.at(-1),left=Math.max(x,last.x),right=Math.min(x+w,last.x+last.w);if(right<=left){g.end(false,`没有叠到塔上，完成 ${g.score} 层。`);return;}if(Math.abs(x-last.x)<9){x=last.x;w=last.w;g.note='完美对齐，没有损失！';}else{x=left;w=right-left;g.note=`剩余宽度 ${Math.round(w)}，慢慢对齐。`;}placed.push({x,w});g.score++;g.sound('pop',400+g.score*30);if(g.score>=12){g.end(true,'12 层小塔，稳稳搭好了。');return;}x=dir>0?45:595-w;cool=.15;}
 });
}
function bottleflip(api){
 const g=session(api,3);let charging=false,power=0,b=null,tries=0,cool=0,land=null;
 g.note='蓄力到绿色区间附近，松开翻转。';
 return g.build({update(dt){cool=Math.max(0,cool-dt);if(charging)power=Math.min(1,power+dt*.55);if(b){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=580*dt;b.angle+=TAU/1.25*dt;if(b.y>=326&&b.vy>0){const upright=angular(b.angle,0)<.45&&b.x>=367&&b.x<=548;tries++;if(upright){g.score++;g.note='直立落地！';g.sound('pop',650);b.angle=0;}else g.note='差一点，调整一点力度再试。';land={x:clamp(b.x,60,580),angle:upright?0:1.3};b=null;cool=.8;if(g.score>=3)g.end(true,`${tries} 次尝试，成功直立 3 次。`);else if(tries>=5)g.end(false,`5 次尝试，共成功 ${g.score} 次。`);}}},
 draw(ctx){rect(ctx,62,359,165,18,'#bfa986',4);rect(ctx,355,359,214,18,'#bfa986',4);for(const x of [80,201,376,546])rect(ctx,x,377,9,27,'#a18b6d');const item=b||{x:land&&cool>0?land.x:145,y:326,angle:land&&cool>0?land.angle:0};ctx.save();ctx.translate(item.x,item.y);ctx.rotate(item.angle);sprite(api,ctx,'bottle',0,0,68);ctx.restore();text(ctx,`${tries} / 5 次 · 成功 ${g.score}`,320,54,19,P.ink,'center');if(charging||!b)powerbar(ctx,power,'力度',[.36,.47]);},
 press(k){if(k==='action'&&!b&&cool===0){charging=true;power=0;land=null;}},release(k){if(k==='action'&&charging){charging=false;b={x:145,y:325,vx:230,vy:-(280+power*200),angle:0};power=0;}}
 });
}
function jumprope(api){
 const g=session(api,20);let y=338,vy=0,phase=.6,lastPhase=.6,miss=0,flash=0;
 g.note='绳子快到脚下时，按空格跳过。';
 return g.build({update(dt){flash=Math.max(0,flash-dt);vy+=900*dt;y+=vy*dt;if(y>338){y=338;vy=0;}lastPhase=phase;phase=normalize(phase+dt*(4.2+g.score*.025));if(lastPhase>5&&phase<1){if(y<305){g.score++;g.note=`跳过 ${g.score} 次`;g.sound('pop',520);}else{miss++;flash=.3;g.note=`绊绳 ${miss} / 3 次`;g.sound('tap',180);}if(g.score>=20)g.end(true,'连续挑战完成，跳过 20 次！');else if(miss>=3)g.end(false,`绊绳 3 次，共成功跳过 ${g.score} 次。`);}},
 draw(ctx){const impending=phase>4.5;ctx.save();ctx.translate(320,240);ctx.beginPath();ctx.ellipse(0,Math.cos(phase)*30,133,Math.max(12,Math.abs(Math.sin(phase))*128),0,0,TAU);ctx.strokeStyle=impending?P.coral:P.sage;ctx.lineWidth=5;ctx.stroke();ctx.restore();sprite(api,ctx,'player',320,y-26,109);circle(ctx,244,y-35,6,P.ink);circle(ctx,396,y-35,6,P.ink);line(ctx,180,382,460,382,flash>0?P.coral:P.line,3);text(ctx,`成功 ${g.score} / 20 · 绊绳 ${miss} / 3`,320,47,20,P.ink,'center');},press(k){if(k==='action'&&y>=337)vy=-360;}
 });
}
function hammer(api){
 const g=session(api,5);let depth=0,damage=0,hammerTime=0,center=.52,hitText='';
 g.note='力度指针进入绿色区域时敲下一锤。';
 const indicator=()=>.5+.48*Math.sin(g.t*(3.5+g.score*.15));
 return g.build({update(dt){hammerTime=Math.max(0,hammerTime-dt);},draw(ctx){roundRect(ctx,100,281,440,100,15,'#d1b48c');for(let i=0;i<6;i++)line(ctx,111,298+i*13,529,298+i*13,'#bd9b70',1);const nailY=195+depth*.7;line(ctx,320,nailY,320,319,P.muted,7);line(ctx,305,nailY,335,nailY,P.ink,8);ctx.save();ctx.translate(375,147);ctx.rotate(hammerTime>0?-.8+hammerTime*7:-.6);roundRect(ctx,-6,0,13,115,5,'#a88d66');roundRect(ctx,-32,-9,64,25,5,P.muted);ctx.restore();roundRect(ctx,155,62,330,22,11,'#e6c9bf');rect(ctx,155+(center-.17)*330,62,.34*330,22,'#ead18a',5);rect(ctx,155+(center-.065)*330,62,.13*330,22,P.sage,4);line(ctx,155+indicator()*330,55,155+indicator()*330,91,P.ink,4);text(ctx,`完成 ${g.score} / 5 根 · 木板损伤 ${damage} / 5`,320,115,17,P.ink,'center');if(hitText)text(ctx,hitText,320,350,20,P.ink,'center');},
 press(k){if(k!=='action'||hammerTime>0)return;hammerTime=.2;const d=Math.abs(indicator()-center);if(d<.065){depth+=36;hitText='精准重击';g.sound('pop',500);}else if(d<.17){depth+=15;hitText='轻轻敲进';g.sound('tap',370);}else{damage++;hitText='敲偏了';g.sound('tap',160);}if(depth>=100){depth=0;g.score++;center=rand(.27,.73);g.note='一根钉子完成，看看新的绿色区间。';if(g.score>=5)g.end(true,'5 根钉子都敲稳了。');}if(damage>=5)g.end(false,'木板损伤过多，试着慢一点看准绿色区间。');}
 });
}
function slice(api){
 const g=session(api,150,30),items=[];let spawn=.3,blade=0,damage=0;
 g.note='食材在切线下方时切下，石头要放过。';
 return g.build({update(dt){blade=Math.max(0,blade-dt);spawn-=dt;if(spawn<=0){spawn=rand(.6,.95);items.push({x:25,y:275,stone:Math.random()<.19,cut:false});}for(const p of items)p.x+=170*dt;while(items[0]?.x>660)items.shift();},
 draw(ctx){roundRect(ctx,25,253,590,99,20,'#d6c3a3');for(let i=0;i<15;i++)line(ctx,25+(i*45+g.t*170)%590,258,25+(i*45+g.t*170)%590,346,'#bfa888',2);for(const p of items){if(p.cut){sprite(api,ctx,'apple',p.x-12,p.y+14,25);sprite(api,ctx,'apple',p.x+12,p.y+23,25);}else sprite(api,ctx,p.stone?'rock':'apple',p.x,p.y+18,52);}line(ctx,320,195,320,345,P.coral,2);roundRect(ctx,302,blade>0?213:115,36,100,5,'#c7d4d3');rect(ctx,302,blade>0?187:89,36,35,P.ink,5);text(ctx,`刀具损伤 ${damage} / 3`,320,48,18,P.ink,'center');},
 press(k){if(k!=='action'||blade>0)return;blade=.15;const p=items.filter(x=>!x.cut).sort((a,b)=>Math.abs(a.x-320)-Math.abs(b.x-320))[0];if(p&&Math.abs(p.x-320)<31){if(p.stone){damage++;g.note='切到石头了。';g.sound('tap',160);if(damage>=3)g.end(false,'刀具损伤 3 次，注意避开石头。');}else{p.cut=true;g.score+=10;g.note='切好了，下一块马上来。';g.sound('pop',520);}}else g.note='空切了一刀，等食材再靠近一点。';}
 });
}
function bubblewrap(api){
 const g=session(api,30),popped=new Set();let row=0,col=0,flash=0;
 g.note='方向键移动光标，空格把泡泡按下去。';
 return g.build({update(dt){flash=Math.max(0,flash-dt);},draw(ctx){roundRect(ctx,101,42,438,351,27,P.light);for(let r=0;r<5;r++)for(let c=0;c<6;c++){const x=143+c*70,y=83+r*68,pressed=popped.has(r*6+c);const grad=ctx.createRadialGradient(x-10,y-12,3,x,y,27);grad.addColorStop(0,pressed?'#9ead90':'#eaf0de');grad.addColorStop(1,pressed?'#bccbab':r>2?'#dcb79c':'#aec299');circle(ctx,x,y,27,grad);if(pressed)circle(ctx,x,y,20,null,'#91a17f');if(row===r&&col===c){ctx.save();ctx.lineWidth=3;circle(ctx,x,y,32,null,flash>0?P.coral:P.ink);ctx.restore();}}},press(k){if(DIRS[k]){col=clamp(col+DIRS[k][0],0,5);row=clamp(row+DIRS[k][1],0,4);}else if(k==='action'){const i=row*6+col;if(!popped.has(i)){popped.add(i);g.score=popped.size;flash=.16;g.sound('pop',rand(220,430));if(popped.size===30)g.end(true,'30 个泡泡全部按完，呼一口气。');}}}
 });
}
function spinner(api){
 const g=session(api,50,30);let angle=0,speed=0,total=0,glow=0;
 g.note='每按一下都会增加转速，松手后会慢慢停下。';
 return g.build({update(dt){glow=Math.max(0,glow-dt);speed*=Math.exp(-.24*dt);const delta=speed*dt;angle+=delta;total+=Math.abs(delta);g.score=Math.floor(total/TAU);if(g.score>=50)g.end(true,'陀螺累计旋转 50 圈，完成！');},draw(ctx){circle(ctx,320,220,145,null,P.line);ctx.save();ctx.translate(320,220);ctx.rotate(angle);for(let i=0;i<3;i++){const a=i*TAU/3;line(ctx,0,0,Math.cos(a)*84,Math.sin(a)*84,P.sage,35);circle(ctx,Math.cos(a)*84,Math.sin(a)*84,40,glow>0?P.gold:P.light);circle(ctx,Math.cos(a)*84,Math.sin(a)*84,22,P.ink);circle(ctx,Math.cos(a)*84,Math.sin(a)*84,13,P.bg);}circle(ctx,0,0,37,P.ink);circle(ctx,0,0,22,P.sage);ctx.restore();text(ctx,`${g.score} 圈`,320,51,27,P.ink,'center');text(ctx,`转速 ${(speed/TAU).toFixed(1)} 圈 / 秒`,320,382,16,P.muted,'center');},press(k){if(k==='action'){speed=Math.min(31,speed+6.5);glow=.13;g.sound('soft',300+speed*10);}}
 });
}
function claw(api){
 const g=session(api,3),toys=[];for(let i=0;i<9;i++)toys.push({x:160+(i%3)*155+rand(-14,14),y:148+Math.floor(i/3)*83+rand(-10,10),name:i%3===0?'plush':i%3===1?'bird':'frog'});let x=320,y=222,phase='move',clock=0,pick=null,tries=0;
 g.note='夹爪中心对准娃娃，再按空格抓取。';
 return g.build({bg:'#f0e4da',update(dt,held){if(phase==='move'){for(const k in DIRS)if(held.has(k)){x+=DIRS[k][0]*155*dt;y+=DIRS[k][1]*155*dt;}x=clamp(x,111,529);y=clamp(y,103,350);}else{clock+=dt;if(clock>=1.15){tries++;if(pick){g.score++;toys.splice(toys.indexOf(pick),1);g.note='抓到了！瞄准下一只。';g.sound('pop',680);}else g.note='夹爪没对准，下一次再靠近中心。';phase='move';clock=0;pick=null;if(g.score>=3)g.end(true,`${tries} 次抓取，收获 3 只娃娃。`);else if(tries>=6)g.end(false,`6 次机会结束，抓到 ${g.score} 只。`);}}},
 draw(ctx){roundRect(ctx,74,61,492,334,25,'#d9cbbb',P.muted);roundRect(ctx,92,83,456,287,19,'#f5ede2');for(const t of toys){if(phase==='grab'&&t===pick){const rise=Math.max(0,clock-.5)*75;sprite(api,ctx,t.name,t.x,t.y-rise,75+rise*.1);}else sprite(api,ctx,t.name,t.x,t.y,76);}const close=phase==='grab'?Math.min(1,clock*2):0;circle(ctx,x,y,25*(1-close*.4),null,P.ink);for(let i=0;i<3;i++){const a=i*TAU/3-.5;line(ctx,x+Math.cos(a)*12,y+Math.sin(a)*12,x+Math.cos(a)*(38-close*20),y+Math.sin(a)*(38-close*20),P.muted,5);}line(ctx,x-10,y,x+10,y,P.coral,2);line(ctx,x,y-10,x,y+10,P.coral,2);text(ctx,`抓取 ${tries} / 6 次`,320,30,18,P.ink,'center');},press(k){if(k==='action'&&phase==='move'){pick=toys.filter(t=>dist(t.x,t.y,x,y)<32).sort((a,b)=>dist(a.x,a.y,x,y)-dist(b.x,b.y,x,y))[0]||null;phase='grab';clock=0;}}
 });
}
function coinpusher(api){
 const g=session(api,10,60),coins=[];for(let r=0;r<6;r++)for(let c=0;c<12;c++)coins.push({x:86+c*42+(r%2?13:0),y:176+r*35,vx:0,vy:0});let remaining=15,cool=0,settle=0;const dropX=()=>320+210*Math.sin(g.t*1.3);
 g.note='等投币口对准密集处，再按空格投币。';
 return g.build({bg:'#e9e3d6',update(dt){cool=Math.max(0,cool-dt);const edge=141+Math.sin(g.t*2)*22;for(const c of coins){c.x+=c.vx*dt;c.y+=c.vy*dt;c.vx*=Math.exp(-6*dt);c.vy*=Math.exp(-5*dt);if(c.y<edge+18){c.y=edge+18;c.vy=Math.max(c.vy,25);}if(c.x<73||c.x>567){c.x=clamp(c.x,73,567);c.vx*=-.3;}}for(let pass=0;pass<3;pass++)for(let i=0;i<coins.length;i++)for(let j=i+1;j<coins.length;j++){const a=coins[i],b=coins[j],d=dist(a.x,a.y,b.x,b.y);if(d>0&&d<37){const nx=(b.x-a.x)/d,ny=(b.y-a.y)/d,over=(37-d)*.51;a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(closing>0){const impulse=closing*.6;a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;}}}for(let i=coins.length-1;i>=0;i--)if(coins[i].y>385){coins.splice(i,1);g.score++;g.sound('pop',rand(500,750));}if(g.score>=10)g.end(true,'推出了 10 枚金币！');if(remaining===0){settle+=dt;if(settle>4)g.end(g.score>=10,`15 枚币已用完，推出 ${g.score} 枚。`);}},
 draw(ctx){roundRect(ctx,52,39,536,360,20,'#c4b9a4');rect(ctx,69,111,502,274,'#e9d8ae',8);const edge=141+Math.sin(g.t*2)*22;rect(ctx,69,94,502,edge-94,'#b5b2a3',4);line(ctx,69,edge,571,edge,P.white,3);for(const c of coins)sprite(api,ctx,'coin',c.x,c.y,36);rect(ctx,62,387,516,8,P.ink,3);roundRect(ctx,dropX()-26,47,52,34,10,P.ink);circle(ctx,dropX(),65,11,P.gold);text(ctx,`剩余 ${remaining} 枚`,320,19,16,P.ink,'center');},press(k){if(k==='action'&&remaining>0&&cool===0){coins.push({x:dropX(),y:145,vx:0,vy:240});for(const c of coins)if(Math.abs(c.x-dropX())<55&&c.y>185)c.vy+=80*(1-Math.abs(c.x-dropX())/70);remaining--;cool=.45;g.sound('tap',520);}}
 });
}
function plinko(api){
 const g=session(api,200),pegs=[],values=[10,20,50,100,50,20,10];for(let r=0;r<7;r++)for(let c=0;c<9;c++){const x=80+c*60+(r%2?30:0);if(x<590)pegs.push({x,y:95+r*38});}let x=320,b=null,shots=0,cool=0;
 g.note='选择一个入口，看看弹珠会弹到哪里。';
 return g.build({bg:'#ece4d5',update(dt,held){cool=Math.max(0,cool-dt);if(!b){if(held.has('left'))x-=210*dt;if(held.has('right'))x+=210*dt;x=clamp(x,65,575);}else{b.vy+=530*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<56||b.x>584){b.x=clamp(b.x,56,584);b.vx*=-.75;}for(const p of pegs){const d=dist(b.x,b.y,p.x,p.y);if(d>0&&d<16){const nx=(b.x-p.x)/d,ny=(b.y-p.y)/d;b.x=p.x+nx*16.2;b.y=p.y+ny*16.2;const dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=1.65*dot*nx;b.vy-=1.65*dot*ny;}if(Math.abs(b.vx)<12)b.vx+=rand(-42,42);}}b.vx=clamp(b.vx,-240,240);b.vy=clamp(b.vy,-240,360);if(b.y>373){const bin=clamp(Math.floor((b.x-50)/540*7),0,6),pts=values[bin];g.score+=pts;shots++;g.note=`落进 ${pts} 分槽！`;g.sound('pop',350+pts*3);b=null;cool=.6;if(shots>=5)g.end(g.score>=200,`5 颗弹珠，共得到 ${g.score} 分。`);}}},
 draw(ctx){roundRect(ctx,41,30,558,367,20,'#f7edda',P.line);for(const p of pegs)circle(ctx,p.x,p.y,6,P.sage);for(let i=0;i<7;i++){const bx=50+i*540/7;roundRect(ctx,bx+2,360,540/7-4,32,5,i===3?P.coral:P.light);text(ctx,values[i],bx+540/14,377,16,P.ink,'center');}sprite(api,ctx,'ball',b?.x??x,b?.y??55,23);if(!b){line(ctx,x-14,29,x+14,29,P.ink,4);line(ctx,x,29,x,45,P.ink,3);}text(ctx,`${shots} / 5 颗`,320,15,14,P.muted,'center');},press(k){if(k==='action'&&!b&&cool===0)b={x,y:55,vx:rand(-9,9),vy:15};}
 });
}

const factories={whack,rhythm,reaction,simon,knife,pins,target,archery,basketball,golf,bowling,penalty,fishing,baseball,boxing,volleyball,curling,darts,shuffleboard,balance,stack,bottleflip,jumprope,hammer,slice,bubblewrap,spinner,claw,coinpusher,plinko};
export function createGame(id,api){const factory=factories[id];if(!factory)throw new Error(`Unknown skill game: ${id}`);return factory(api);}
