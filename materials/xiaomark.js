// Shared production art; images and source bounds are prepared once, never per frame.
export const markPalette={bg:'#eaf7ff',paper:'#fffdf5',ink:'#243746',soft:'#d2effa',blue:'#78c9e4',mid:'#4fa6cd',deep:'#315f81',yellow:'#ffd16b',coral:'#f99786'};
let atlas,stages,pending,ready=false;
const bounds=[];let scene='';
export function setMarkScene(id){scene=id||''}
export function ensureMarkArt(){
 if(pending)return pending;if(typeof Image==='undefined')return Promise.resolve(false);
 const load=(path)=>new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=new URL(path,import.meta.url).href});
 pending=Promise.all([load('../assets/brand/xiaomark-atlas.webp'),load('../assets/brand/xiaomark-stages.webp')]).then(([a,b])=>{atlas=a;stages=b;if(!atlas)return false;
  const cv=document.createElement('canvas');cv.width=atlas.width;cv.height=atlas.height;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(atlas,0,0);const data=cx.getImageData(0,0,cv.width,cv.height).data,tw=cv.width/3,th=cv.height/2;
  for(let tile=0;tile<6;tile++){const ox=tile%3*tw,oy=Math.floor(tile/3)*th;let x0=tw,y0=th,x1=0,y1=0;for(let y=0;y<th;y++)for(let x=0;x<tw;x++){if(data[((oy+y)*cv.width+ox+x)*4+3]>150){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}bounds[tile]={x:Math.max(ox,ox+x0-4),y:Math.max(oy,oy+y0-4),w:Math.min(tw,x1-x0+9),h:Math.min(th,y1-y0+9)}}
  ready=true;return true;
 });return pending;
}
export function markArtReady(){return ready}
export function drawMark(c,x,y,w,h,pose=0){
 if(!ready){void ensureMarkArt();return false}const b=bounds[pose]||bounds[0],scale=Math.min(w/b.w,h/b.h),dw=b.w*scale,dh=b.h*scale;c.drawImage(atlas,b.x,b.y,b.w,b.h,x+(w-dw)/2,y+(h-dh)/2,dw,dh);return true;
}
export function drawMarkStage(c,tile=0,w=320,h=320){
 if(!ready||!stages){void ensureMarkArt();c.fillStyle=tile===2?'#244f8f':markPalette.bg;c.fillRect(0,0,w,h);return}
 const sw=stages.width/3,sh=stages.height/2;c.drawImage(stages,tile%3*sw,Math.floor(tile/3)*sh,sw,sh,0,0,w,h);
}
export function arcadeStage(color){
 const hex=/^#([0-9a-f]{6})$/i.exec(color||'');if(hex){const n=parseInt(hex[1],16),r=n>>16,g=n>>8&255,b=n&255;if(r*.2126+g*.7152+b*.0722<105)return 2}
 if(/sea|fish|submarine|water/.test(scene))return 3;
 if(/snake|frog|dino|garden|mow/.test(scene))return 4;
 if(/puzzle|sudoku|number|clock|chess|sort/.test(scene))return 5;
 return 0;
}
export function drawMarkProp(c,name,x,y,w,h=w){
 if(!ready)return false;
 const rects={'brick-yellow':[1080,155,225,117],'brick-coral':[1080,273,225,115],gold:[1324,143,104,98],coin:[1324,143,104,98],ball:[1324,143,104,98],apple:[1314,266,151,135],gem:[1324,143,104,98]};
 const b=rects[name];if(!b)return false;c.drawImage(atlas,...b,x,y,w,h);return true;
}
