(async()=>{
 const notify=window.martubeNotify;
 const slug=new URLSearchParams(location.search).get('game');
 if(!/^[a-z0-9-]+$/.test(slug||''))throw Error('Invalid game');
 const script=document.createElement('script');script.src=`./${slug}.js`;
 await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)});
 const authoredUpdate=window.update;
 // Keep game logic intact; disable optional GPU filters, demo replay and external audio.
 window.options={...(window.options||{}),theme:window.options?.theme==='dark'?'dark':'simple',isReplayEnabled:false,isRewindEnabled:false,isCapturing:false,isMinifying:false,isPlayingBgm:false,isSoundEnabled:false};
 const size=window.options.viewSize||{x:100,y:100};let keyPos={x:size.x/2,y:size.y/2},wasKeys=false,lastScore=-1,drawn=0;
 window.frameState=state=>state;
 const originalEnd=window.end,originalComplete=window.complete;
 window.end=(message)=>{originalEnd(message);notify('finish',{score:window.score,win:false})};
 window.rewind=()=>window.end();
 window.complete=(message)=>{originalComplete(message);notify('finish',{score:window.score,win:true})};
 window.play=(kind)=>{if(window.martubeSound)notify('sound',{kind})};
 window.update=()=>{
  const keys=window.martubeKeys;
  const moving=['left','right','up','down'].some(k=>keys.has(k));
  if(moving){if(!wasKeys)keyPos={x:input.pos.x,y:input.pos.y};keyPos.x=Math.max(0,Math.min(size.x,keyPos.x+(keys.has('right')-keys.has('left'))*1.2));keyPos.y=Math.max(0,Math.min(size.y,keyPos.y+(keys.has('down')-keys.has('up'))*1.2));wasKeys=true;}
  if(wasKeys)input.pos.set(keyPos);
  authoredUpdate();drawn++;window.martubeFrameCount=drawn;
  if(window.score!==lastScore){lastScore=window.score;notify('score',{score:lastScore})}
 };
 document.addEventListener('pointermove',()=>{wasKeys=false});document.addEventListener('touchmove',()=>{wasKeys=false});
 // The two game-owned title flows keep their own menus.
 if(slug!=='skygolf'){window.title='';window.description='';}
 window.martubePaused=false;onLoad();window.martubePaused=true;
 notify('ready');
})().catch(e=>window.martubeNotify('error',{message:String(e)}));
