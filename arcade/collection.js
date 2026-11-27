const response=await fetch(new URL('./collection/catalog.json',import.meta.url));
if(!response.ok)throw Error('游戏目录加载失败');
export const games=await response.json();
export function createGame(id,api){
 const game=games.find(g=>g.id===id);if(!game)throw Error('Unknown game');
 const iframe=document.createElement('iframe');iframe.className='collection-frame';iframe.title=game.title;iframe.src=`./arcade/collection/frame.html?game=${encodeURIComponent(game.slug)}`;
 iframe.setAttribute('sandbox','allow-scripts allow-same-origin');
 let ready=false,disposed=false;
 const send=(type,data={})=>iframe.contentWindow?.postMessage({source:'martube-host',type,...data},location.origin);
 const listener=e=>{if(disposed||e.source!==iframe.contentWindow||e.origin!==location.origin||e.data?.source!=='martube-game')return;const m=e.data;
  if(m.type==='ready'){ready=true;clearTimeout(deadline);send('sound',{value:api.soundEnabled()});api.hud({goal:'挑战最高分',message:''});api.ready?.();}
  if(m.type==='score')api.hud({score:m.score});
  if(m.type==='finish')api.finish({score:m.score,win:m.win,message:m.win?'挑战完成！':'再试一次，挑战更高分。'});
  if(m.type==='interaction')api.start?.();if(m.type==='pause')api.pause?.();
  if(m.type==='sound')api.sound('tap',m.kind==='coin'?660:440);
  if(m.type==='error'){clearTimeout(deadline);api.error?.(new Error(m.message));}
 };
 window.addEventListener('message',listener);document.querySelector('.canvas-wrap').append(iframe);
 api.hud({goal:'加载中',message:'正在加载游戏…'});
 const deadline=setTimeout(()=>{if(!ready&&!disposed)api.error?.(new Error('Game load timeout'));},15000);
 return {external:true,get ready(){return ready},draw(){},press(key){send('key',{key,down:true})},release(key){send('key',{key,down:false})},resume(){send('resume')},pause(){send('pause')},setSound(value){send('sound',{value})},destroy(){disposed=true;clearTimeout(deadline);window.removeEventListener('message',listener);iframe.remove()}};
}
