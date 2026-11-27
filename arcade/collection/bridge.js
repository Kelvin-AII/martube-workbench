(()=>{
// Host lifecycle bridge. Only the selected, visible game is scheduled.
window.martubePaused=true;
window.martubeSound=false;
window.martubeKeys=new Set();
const notify=window.martubeNotify=(type,data={})=>parent.postMessage({source:'martube-game',type,...data},location.origin);
const nativeRaf=window.requestAnimationFrame.bind(window);
let waitingFrame=null,frameToken=0;
window.requestAnimationFrame=callback=>{
 const token=++frameToken;
 const run=t=>{if(window.martubePaused||document.hidden){waitingFrame={callback,token};return;}callback(t)};
 nativeRaf(run);return token;
};
window.martubeResume=()=>{window.martubePaused=false;if(waitingFrame){const w=waitingFrame;waitingFrame=null;requestAnimationFrame(w.callback)}};
window.sss=new Proxy({}, {get:(_,key)=>key==='generateMml'?undefined:()=>{}});
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.source!=='martube-host')return;
 const m=e.data;
 if(m.type==='pause'){window.martubePaused=true;window.martubeKeys.clear();document.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));}
 if(m.type==='resume')window.martubeResume();
 if(m.type==='sound')window.martubeSound=m.value;
 if(m.type==='key'){
  if(m.down)window.martubeKeys.add(m.key);else window.martubeKeys.delete(m.key);
  if(m.key==='action')document.dispatchEvent(new KeyboardEvent(m.down?'keydown':'keyup',{code:'Space',key:' ',bubbles:true}));
 }
});
window.addEventListener('error',e=>notify('error',{message:e.message}));
window.addEventListener('unhandledrejection',e=>notify('error',{message:String(e.reason)}));
for(const event of ['pointerdown','keydown'])document.addEventListener(event,e=>{
 if(e.isTrusted){notify('interaction');if(window.martubePaused)window.martubeResume();}
});
window.addEventListener('blur',()=>{window.martubeKeys.clear();document.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));});

const arrows={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
for(const kind of ['keydown','keyup'])document.addEventListener(kind,e=>{
 if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();notify('pause');return;}
 if(arrows[e.code]){e.preventDefault();e.stopImmediatePropagation();if(kind==='keydown'){window.martubeKeys.add(arrows[e.code]);notify('interaction');}else window.martubeKeys.delete(arrows[e.code]);}
},true);

})();
