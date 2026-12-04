const wrap=(value,count)=>(value+count)%count;
const randomIndex=(random,count)=>Math.floor(random()*count);
const render=(title,note='',extra={})=>({title,note,...extra});
const choose=(title,options,pick,note='',extra={})=>render(title,note,{options,pick,...extra});
const result=(title,note,extra={})=>render(title,note,{result:true,...extra});
const progress=(value,count)=>Array.from({length:count},(_,i)=>i<value?'●':'○').join(' ');
const daily=new Set(['color','weather','quest','capsule','cards','bottle']);
const palette=['晴空蓝','杏子橙','薄荷绿','奶油黄','晚霞粉','淡雾紫'];
const hues=['#73cde9','#ffc392','#8adac0','#ffe08a','#f7a7b0','#bdb1ea'];
const colorTasks=['抬头找一片喜欢的云','给今天留一点空白','出门留意一抹绿色','把喜欢的歌再听一遍','给朋友一句轻松的问候','给忙完的自己留杯热茶'];
const weather=['薄雾慢慢散','晴空有微风','晚霞正暖','阵雨会停'];
const weatherTip=['允许自己晚一点出发','为好心情留出一小段时间','想分享的话，现在就说','先完成手边的一件小事'];
const moods=['平静','起劲','温暖','有点累'];
const tasks=['拍一张天空','绕路走一小段','为自己倒杯水','听一首老歌','整理桌面一角','给人发个问候','窗边站一分钟','收好一件旧物'];
const badges=['橘尾','月鳞','蓝浪','星点','蜜糖','苔绿','珊瑚','银泡'];
const icons=['星','浪','叶','月','花','风'];
const cardLines=[
  ['带一点好奇','顺着节奏','慢一点','留一盏灯','打个招呼','换个角度'],
  ['走向熟悉的路','找一处新风景','做完手边的事','看一眼远方','把今天写下来','留一点余白'],
  ['给自己一句好话','就从五分钟开始','等一个晴天','给朋友捎句话','收进今天的口袋','可以明天再续']
];
const lunch=['热汤面','饭团','三明治','盖浇饭'];
const path=[['穿过老巷','沿河走','登上小坡'],['带相机','带点心','带纸笔'],['坐一会','留下记号','继续走']];
const pathLines=[['老巷路灯亮了','河面落满碎金','坡顶正好起风'],['拍下一角','分出一半点心','写下一句'],['坐到天色变蓝','给下次做个路标','沿亮光走回家']];
const questions=[
  ['休息时，你会？','出去走走','找地方坐坐'],
  ['遇到新事物？','先试试看','先观察一下'],
  ['忙完一天后？','约人聊聊','自己放松'],
  ['今天的小目标？','换点新花样','把一件事做细']
];
const portraits=['月影慢游鱼','泡泡珊瑚鱼','薄荷探路鱼','金浪冲锋鱼','阳光飞跃鱼'];
const portraitNotes=['今天喜欢安静，按自己的节奏来','慢慢熟悉环境，也给自己留点惊喜','一半想探索，一半想安静待着','好奇心上线，很愿意试新办法','行动力很足，想把好心情传出去'];
const symbols=['星星','浪花','月亮'];
const seeds=['红星','蓝浪','青叶'];
const stamps=['好运','平安','勇气','好眠','自在'];
const bottled=['今日已尽力','留一点时间给自己','先做一件小事','去看看天空','把好消息分享出去'];

function dateKey(now){
  const d=new Date(now);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map((n,i)=>i?String(n).padStart(2,'0'):String(n)).join('-');
}
function hash(text){
  let value=2166136261;
  for(const char of text)value=Math.imul(value^char.charCodeAt(0),16777619);
  return value>>>0;
}
const bounded=(value,limit)=>Number.isInteger(value)&&value>=0&&value<limit;

export function createKoi(type,{clock=Date.now,random=Math.random,read=()=>null,write=()=>{}}={}){
  let day,record,archive=[],bottle,session,timer;
  const pickDay=(label,count)=>hash(day+':'+type+':'+label)%count;
  const pickRandom=count=>randomIndex(random,count);
  const randPearl=previous=>{const n=1+pickRandom(8);return n>=previous?n+1:n;};
  const makePond=()=>Array.from({length:3},()=>pickRandom(seeds.length));
  function resetSession(){
    session={pick:0,step:0,round:0,score:0,trail:[],stage:'start'};
    timer=null;
    switch(type){
      case 'shells':session.hidden=pickRandom(3);break;
      case 'highlow':session.number=1+pickRandom(9);break;
      case 'warmer':session.hidden=pickRandom(9);session.pick=4;break;
      case 'flash':session.pulses=2+pickRandom(4);break;
      case 'pond':session.target=makePond();break;
    }
  }
  function load(){
    const stored=read();
    record=stored?.day===day&&stored.record&&typeof stored.record==='object'?stored.record:{};
    archive=(Array.isArray(stored?.archive)?stored.archive:[]).filter((n,i,all)=>bounded(n,badges.length)&&all.indexOf(n)===i);
    bottle=stored?.bottle&&bounded(stored.bottle.pick,bottled.length)&&/^\d{4}-\d{2}-\d{2}$/.test(stored.bottle.day)?stored.bottle:null;
  }
  function save(){write({day,record,archive,bottle});}
  function rollover(){
    const next=dateKey(clock());
    if(next===day)return;
    day=next;
    if(daily.has(type)){load();resetSession();}
  }
  rollover();
  if(!session)resetSession();

  const allOptions={weather:moods,shells:['左','中','右'],highlow:['更小','更大'],flash:['2','3','4','5'],warmer:Array.from({length:9},(_,i)=>String(i+1)),match:symbols,pond:seeds,seal:stamps,bottle:bottled};
  const elapsed=()=>timer===null?0:Math.max(0,clock()-timer);
  const capsBadge=()=>pickDay('badge',badges.length);
  const cards=()=>Array.from({length:3},(_,i)=>pickDay('card'+i,icons.length));
  function view(){
    rollover();
    const {pick,step,round,score,trail,stage}=session;
    switch(type){
      case 'color':{
        const id=pickDay('hue',palette.length);
        return record.revealed?result(palette[id],colorTasks[id],{color:hues[id]}):render('今日色卡','按下揭开');
      }
      case 'weather':
        return bounded(record.mood,moods.length)?result(weather[record.mood],weatherTip[record.mood],{mark:record.mood}):
          choose('现在的心情',moods,pick,'选一个最接近的',{mark:pick});
      case 'quest':{
        const task=tasks[pickDay('task',tasks.length)];
        if(record.done)return result('今天已盖章',task,{mark:2});
        return record.claimed?render(task,'做完再按一下',{mark:1}):render('今天做件小事','按下领取');
      }
      case 'capsule':{
        const turns=bounded(record.turns,4)?record.turns:0;
        return turns===3?result(badges[capsBadge()]+'锦鲤','图鉴 '+archive.length+' / '+badges.length,{mark:capsBadge(),meter:1,archive:[...archive]}):
          render('今日扭蛋','转动 '+turns+' / 3 · 图鉴 '+archive.length+' / '+badges.length,{mark:turns,meter:turns/3});
      }
      case 'cards':{
        const flipped=bounded(record.flipped,4)?record.flipped:0, faces=cards();
        return flipped===3?result(icons[faces[0]]+' · '+icons[faces[1]]+' · '+icons[faces[2]],faces.map((n,i)=>cardLines[i][n]).join('，'),{faces}):
          render('翻开锦鲤牌',progress(flipped,3),{faces:faces.slice(0,flipped)});
      }
      case 'shells':
        return stage==='done'?result('找到 '+score+' / 3 颗','再按一次重开',{mark:score}):
          stage==='reveal'?render(session.hit?'找到珍珠了':'珍珠在'+allOptions.shells[session.hidden]+'边','第 '+(round+1)+' / 3 轮 · 按键继续',{reveal:session.hidden,pick,options:allOptions.shells}):
          choose('贝壳里有什么？',allOptions.shells,pick,'第 '+(round+1)+' / 3 轮');
      case 'highlow':
        return stage==='done'?result('猜中 '+score+' / 3','再按一次重开',{mark:score}):
          stage==='reveal'?render(session.hit?'猜中了':'差一点','下一颗是 '+session.next+' · 按键继续',{number:session.next}) :
          choose('下一颗会变？',allOptions.highlow,pick,'当前大小 '+session.number+' · '+(round+1)+' / 3 轮',{number:session.number});
      case 'flash':
        if(stage==='done')return result(session.hit?'数得很准':'少看了星光？','实际闪了 '+session.pulses+' 次 · 按键重开',{mark:session.pulses});
        if(stage==='watch')return render('数一数星光','看完再作答',{lit:Math.floor(elapsed()/660)<session.pulses&&elapsed()%660<230});
        if(stage==='guess')return choose('闪了几次？',allOptions.flash,pick,'选中后按键确认');
        return render('星光快出现了','按一下开始');
      case 'comet':
        if(stage==='done')return result(session.title,session.note,{meter:session.aim});
        if(stage==='run')return render('瞄准光圈','滑到中央时按下',{comet:Math.min(1,elapsed()/1900)});
        return render('接住好运星','按一下启动小星');
      case 'warmer':
        if(stage==='done')return result(session.hit?'挖到宝贝了':'宝贝藏在 '+(session.hidden+1)+' 号','再按一次重开',{target:session.hidden,pick});
        return choose('宝物在哪里？',allOptions.warmer,pick,session.hint||'选沙格，按键挖',{target:null,dug:trail});
      case 'lunch':
        if(stage==='done')return result('今天吃'+lunch[trail[2]],'由你的三次选择决出',{mark:trail[2]});
        return choose(step===2?'午饭决赛':'午饭擂台',lunchPair().map(i=>lunch[i]),pick,'第 '+(step+1)+' / 3 轮');
      case 'path':
        if(stage==='done')return result(pathLines[0][trail[0]],pathLines[1][trail[1]]+'，'+pathLines[2][trail[2]],{mark:trail[0]});
        return choose(['往哪里走？','带上什么？','接下来呢？'][step],path[step],pick,progress(step,3),{mark:step});
      case 'quiz':
        if(stage==='done')return result(portraits[score],portraitNotes[score],{mark:score});
        return choose(questions[step][0],questions[step].slice(1),pick,(step+1)+' / 4',{mark:step});
      case 'match':
        if(stage==='done')return result('同步 '+score+' / 3 次','再按一次重新挑战',{mark:score});
        if(stage==='handoff')return render('换另一位玩家','把设备交出去，再按确认',{mark:round});
        if(stage==='reveal')return render(session.hit?'心有灵犀':'各有各的喜欢',symbols[session.first]+' ／ '+symbols[session.second]+' · 按键继续',{mark:round});
        return choose(stage==='second'?'第二位，请选':'第一位，请选',symbols,pick,'第 '+(round+1)+' / 3 轮',{mark:round});
      case 'pond':
        if(stage==='done')return result('锦鲤来访','三份鱼饵全对了',{fish:true});
        if(stage==='start')return render('记住鱼饵',session.target.map(i=>seeds[i]).join(' → '),{target:session.target});
        return choose('给锦鲤投食',seeds,pick,session.hint||progress(step,3),{fish:false});
      case 'lantern':
        if(stage==='done')return result('心愿已升空','把一点好心情留给自己',{flight:true});
        if(stage==='ready')return render('心愿灯亮了','按键放飞',{light:1});
        if(stage==='breathe'){
          const cycle=(elapsed()%6000)/6000;
          return render(cycle<.5?'慢慢吸气':'慢慢呼气','第 '+(1+Math.floor(elapsed()/6000))+' / 3 轮',{light:1-Math.abs(cycle*2-1)});
        }
        return render('点一盏心愿灯','按一下，跟着灯光呼吸');
      case 'seal':
        if(stage==='done')return result('口袋护身符',trail.map(i=>stamps[i]).join(' · '),{seals:trail});
        return choose('选一枚印记',stamps,pick,'已盖 '+step+' / 3',{seals:trail});
      case 'bottle':
        if(bottle?.opened)return result('给今天的你',bottled[bottle.pick]+' · 按键再写',{open:true});
        if(bottle&&bottle.day<day)return render('漂流瓶到了','按一下打开',{sealed:true});
        if(bottle)return render('瓶子在路上','明天就能打开',{sealed:true});
        return choose('留给明天一句话',bottled,pick,'选一句再封存');
      default:return render('');
    }
  }
  function lunchPair(){return session.step===2?session.trail:[session.step*2,session.step*2+1];}
  function tick(){
    rollover();
    if(type==='flash'&&session.stage==='watch'&&elapsed()>=session.pulses*660+300){session.stage='guess';timer=null;}
    if(type==='comet'&&session.stage==='run'&&elapsed()>=1900)catchComet(1);
    if(type==='lantern'&&session.stage==='breathe'&&elapsed()>=18000){session.stage='ready';timer=null;}
  }
  function catchComet(position){
    const distance=Math.abs(position-.5)*2,percent=Math.round((1-distance)*100);
    Object.assign(session,{stage:'done',title:percent>=82?'接住好运星':percent>=50?'擦到星星了':'小星划走了',note:'接近圆心 '+percent+'% · 按键重开',aim:1-distance});
    timer=null;
  }
  function press(key){
    const wasDone=session.stage==='done';
    tick();
    const s=session;
    if(!wasDone&&s.stage==='done')return;
    const options=view().options;
    if(key==='left'||key==='right'){
      if(options&&s.stage!=='reveal')s.pick=wrap(s.pick+(key==='left'?-1:1),options.length);
      return;
    }
    if(key!=='action')return;
    if(s.stage==='done'){resetSession();return;}
    switch(type){
      case 'color':if(!record.revealed){record.revealed=true;save();}break;
      case 'weather':if(!bounded(record.mood,moods.length)){record.mood=s.pick;save();}break;
      case 'quest':
        if(!record.claimed){record.claimed=true;save();}
        else if(!record.done){record.done=true;save();}
        break;
      case 'capsule':
        if(record.turns===3)break;
        record.turns=(bounded(record.turns,3)?record.turns:0)+1;
        if(record.turns===3&&!archive.includes(capsBadge()))archive.push(capsBadge());
        save();
        break;
      case 'cards':
        if(record.flipped!==3){record.flipped=(bounded(record.flipped,3)?record.flipped:0)+1;save();}
        break;
      case 'shells':
        if(s.stage==='reveal'){advanceRound();s.hidden=pickRandom(3);}
        else check(s.pick===s.hidden);
        break;
      case 'highlow':
        if(s.stage==='reveal'){s.number=s.next;advanceRound();}
        else{s.next=randPearl(s.number);check(s.pick===(s.next>s.number?1:0));}
        break;
      case 'flash':
        if(s.stage==='start'){s.stage='watch';timer=clock();}
        else if(s.stage==='guess'){s.hit=s.pick+2===s.pulses;s.stage='done';}
        break;
      case 'comet':
        if(s.stage==='run')catchComet(Math.min(1,elapsed()/1900));
        else{s.stage='run';timer=clock();}
        break;
      case 'warmer':{
        if(s.trail.includes(s.pick)){s.hint='这里已经挖过';break;}
        s.trail.push(s.pick);
        const distance=Math.abs(s.pick%3-s.hidden%3)+Math.abs(Math.floor(s.pick/3)-Math.floor(s.hidden/3));
        if(distance===0||s.trail.length===4){s.hit=distance===0;s.stage='done';}
        else s.hint=(distance===1?'很热':distance===2?'温温的':'有点冷')+' · 还可挖 '+(4-s.trail.length)+' 次';
        break;
      }
      case 'lunch':
        s.trail.push(lunchPair()[s.pick]);nextStep(3);break;
      case 'path':
      case 'seal':s.trail.push(s.pick);nextStep(3);break;
      case 'quiz':s.score+=1-s.pick;nextStep(4);break;
      case 'match':
        if(s.stage==='reveal'){advanceRound();s.first=null;s.second=null;}
        else if(s.stage==='handoff'){s.stage='second';}
        else if(s.stage==='second'){s.second=s.pick;check(s.first===s.second);}
        else{s.first=s.pick;s.pick=0;s.stage='handoff';}
        break;
      case 'pond':
        if(s.stage==='start'){s.stage='feeding';break;}
        if(s.pick!==s.target[s.step]){s.stage='start';s.step=0;s.pick=0;s.hint='';break;}
        s.hint='';nextStep(3);break;
      case 'lantern':
        if(s.stage==='start'){s.stage='breathe';timer=clock();}
        else if(s.stage==='ready'){s.stage='done';}
        break;
      case 'bottle':
        if(bottle?.opened){bottle=null;resetSession();save();}
        else if(!bottle){bottle={day,pick:s.pick,opened:false};save();}
        else if(bottle.day<day){bottle.opened=true;save();}
        break;
    }
  }
  function nextStep(total){session.step++;session.pick=0;if(session.step===total)session.stage='done';}
  function advanceRound(){session.round++;session.pick=0;session.stage=session.round===3?'done':'start';}
  function check(hit){session.hit=hit;session.score+=Number(hit);session.stage='reveal';}
  function touch(index){
    tick();
    if(!bounded(index,view().options?.length??0)||session.stage==='reveal')return;
    session.pick=index;
    press('action');
  }
  function pauseFor(ms){if(timer!==null)timer+=ms;}
  function restart(){
    if(type==='bottle'&&bottle?.opened){bottle=null;save();}
    resetSession();
  }
  return {view,press,touch,tick,pauseFor,restart,reload:load,animating:()=>timer!==null,daily:daily.has(type)};
}
