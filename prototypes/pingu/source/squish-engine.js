import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createShellModel } from './models/shell-models.js';
import { createSoftModel } from './models/soft-models.js';
import { createTactileModel } from './models/tactile-models.js';
import { createBlockModel } from './models/block-model.js';
import { toModelContact } from './models/contact.js';
import { createAudioFeedback } from './audio-feedback.js';
export { createCaseExterior } from './case-exterior.js';

// A fixed perspective camera and actual 3D geometry. No wheel, pinch or press changes zoom/scale.
export function createSquishEngine(canvas,{onPress=()=>{},onState=()=>{}}={}) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.setClearColor(0x000000,0);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,1,.1,30);
  camera.position.set(0,.6,4.9);camera.lookAt(0,-.015,0);camera.updateMatrixWorld(true);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.035);scene.environment=environment.texture;scene.environmentIntensity=.72;room.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0x8c8393,1.4));
  const key=new THREE.DirectionalLight(0xfff8ed,2.6);key.position.set(-3.5,5,4);key.castShadow=true;key.shadow.mapSize.set(512,512);key.shadow.camera.left=-2.5;key.shadow.camera.right=2.5;key.shadow.camera.top=2.5;key.shadow.camera.bottom=-2.5;key.shadow.normalBias=.025;key.shadow.bias=-.0003;scene.add(key);
  const rim=new THREE.DirectionalLight(0xdde5ff,1.3);rim.position.set(3,2,-3);scene.add(rim);
  const shadowData=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,r2=((x-31.5)/31.5)**2+((y-31.5)/31.5)**2;shadowData[i]=shadowData[i+1]=shadowData[i+2]=255;shadowData[i+3]=Math.round(Math.exp(-r2*5.8)*255);}
  const contactShadow=new THREE.DataTexture(shadowData,64,64);contactShadow.needsUpdate=true;contactShadow.magFilter=contactShadow.minFilter=THREE.LinearFilter;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(3.7,3.7),new THREE.MeshBasicMaterial({map:contactShadow,color:0x6d5766,transparent:true,opacity:.22,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.23;scene.add(floor);
  const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2(),v=new THREE.Vector3();
  const audio=createAudioFeedback();
  let model=null,material=null,ready=false,destroyed=false,contextLost=false,presses=0,mode='squish',status='轻触外壳，试着捏一下';
  let last=0,elapsed=0,raf=0,lastEmit=0,running=true,repeatContacts=false;
  const active=new Map();
  const listeners=[];
  function listen(target,event,fn,opts){target.addEventListener(event,fn,opts);listeners.push(()=>target.removeEventListener(event,fn,opts));}
  function getState(){
    const stats=model?.getStats?.()||{};
    return {ready,material:material?.id??null,presses,progress:stats.shellPieces?stats.peeledPieces/stats.shellPieces:stats.progress||0,variant:0,activePointers:active.size,renderer:'three-webgl-3d',contextLost,interactionMode:mode,status,
      cameraDistance:camera.position.length(),cameraZoom:camera.zoom,modelScale:model?model.group.scale.toArray():[1,1,1],rotation:model?model.group.rotation.toArray().slice(0,3):[0,0,0],model:stats,render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries},audio:audio.getState()};
  }
  function emit(){onState(getState());}
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  function releaseAll(){
    const ids=[...active.keys()];
    active.clear();
    model?.release?.({cancelled:true});
    audio.endKnead(true);
    for(const id of ids)if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
    emit();
  }
  function pointerNdc(event){
    const anchor=canvas.closest('#screen-anchor');
    const point=anchor?.caseScreenPoint?.(event.clientX,event.clientY);
    if(point){
      let x=point.x*anchor.clientWidth,y=point.y*anchor.clientHeight;
      for(let node=canvas;node&&node!==anchor;node=node.offsetParent){x-=node.offsetLeft;y-=node.offsetTop;}
      return ndc.set(2*x/canvas.clientWidth-1,1-2*y/canvas.clientHeight);
    }
    const r=canvas.getBoundingClientRect();
    return ndc.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
  }
  function hitTest(event){
    pointerNdc(event);raycaster.setFromCamera(ndc,camera);model?.group.updateMatrixWorld(true);
    return raycaster.intersectObjects(model?.getPickables()||[],true).find(h=>h.object.visible&&h.distance>0)||null;
  }
  function localContact(hit,delta=new THREE.Vector3(),pressure=1){
    return toModelContact(model.group,hit,delta,pressure);
  }
  function giveFeedback(result){
    if(!result)return;
    status=result.status||status;
    // Continuous friction belongs to the finger gesture. Holding the
    // material may update the model repeatedly without striking a new note.
    if(result.sound && result.sound!=='knead')audio.play(result.sound,result.energy??.7);
  }
  function pointerdown(event){
    if(!ready||!running||destroyed||event.button>2)return;event.preventDefault();
    if(material.id==='blocks' && active.size) return;
    const hit=hitTest(event),rotating=mode==='rotate'||event.button===2||event.shiftKey||!hit;
    const info={x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,rotating,lastPress:performance.now(),lastMove:event.timeStamp,kneading:false,hit,contact:null,plane:null,worldStart:null};
    if(hit&&!rotating){
      info.contact=localContact(hit,new THREE.Vector3(),Math.max(.6,event.pressure||1));
      const cameraDirection=camera.getWorldDirection(new THREE.Vector3());info.plane=new THREE.Plane().setFromNormalAndCoplanarPoint(cameraDirection,hit.point);info.worldStart=hit.point.clone();
      const result=model.press(info.contact);
      info.kneading=result?.sound==='knead';
      if(info.kneading)audio.beginKnead(material.id,info.contact.pressure);
      giveFeedback(result);presses++;onPress({material:material.id,presses});
    }
    active.set(event.pointerId,info);canvas.setPointerCapture(event.pointerId);canvas.style.cursor=rotating?'grabbing':'grabbing';emit();
  }
  function pointermove(event){
    const info=active.get(event.pointerId);if(!info||!model)return;event.preventDefault();
    const rect=canvas.getBoundingClientRect(),dx=(event.clientX-info.x)/rect.width,dy=(event.clientY-info.y)/rect.height;
    if(info.rotating){
      // Rotation is camera-independent and keeps the full model scale fixed at one.
      model.group.rotateOnWorldAxis(new THREE.Vector3(0,1,0),dx*Math.PI*1.65);
      model.group.rotateOnWorldAxis(new THREE.Vector3(1,0,0),dy*Math.PI*1.65);
      status='转一转，看看另一面';
    }else if(info.contact){
      pointerNdc(event);raycaster.setFromCamera(ndc,camera);
      if(raycaster.ray.intersectPlane(info.plane,v)){
        const local=model.group.worldToLocal(v.clone()),delta=local.sub(info.contact.point);
        delta.clampLength(0,.9);const contact={...info.contact,delta,pressure:Math.max(.7,event.pressure||1)};info.currentContact=contact;giveFeedback(model.drag(contact));
        if(info.kneading){
          const seconds=Math.max(.008,(event.timeStamp-info.lastMove)/1000);
          const speed=Math.min(1,Math.hypot(dx,dy)/seconds);
          audio.moveKnead(speed,contact.pressure,Math.min(1,delta.length()/.85));
        }
        if(repeatContacts&&performance.now()-info.lastPress>280&&Math.hypot(event.clientX-info.startX,event.clientY-info.startY)>20){const h=hitTest(event);if(h){giveFeedback(model.press(localContact(h,delta,.7)));info.lastPress=performance.now();}}
      }
    }
    info.x=event.clientX;info.y=event.clientY;info.lastMove=event.timeStamp;
  }
  function release(event){
    const info=active.get(event.pointerId);
    if(!info)return;
    active.delete(event.pointerId);
    if(!info.rotating && ![...active.values()].some(p=>!p.rotating)){
      giveFeedback(model?.release?.({cancelled:event.type!=='pointerup'}));
      if(info.kneading)audio.endKnead(event.type!=='pointerup');
    }
    if(canvas.hasPointerCapture?.(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor='grab';emit();
  }
  function wheel(event){event.preventDefault();}
  canvas.style.touchAction='none';canvas.style.cursor='grab';
  listen(canvas,'pointerdown',pointerdown);listen(canvas,'pointermove',pointermove);listen(canvas,'pointerup',release);listen(canvas,'pointercancel',release);listen(canvas,'lostpointercapture',release);listen(canvas,'contextmenu',e=>e.preventDefault());listen(canvas,'wheel',wheel,{passive:false});
  listen(window,'blur',releaseAll);listen(document,'visibilitychange',()=>{if(document.hidden)releaseAll();});
  listen(canvas,'webglcontextlost',event=>{event.preventDefault();contextLost=true;ready=false;status='画面恢复中…';releaseAll();});
  listen(canvas,'webglcontextrestored',()=>{contextLost=false;ready=!!model;last=0;status='画面已恢复';emit();});
  function build(next){
    releaseAll();if(model){scene.remove(model.group);model.dispose();model=null;}
    ready=false;material=next;presses=0;
    repeatContacts=['chocolate','crackle','bubble'].includes(next.id);
    model=next.id==='blocks'?createBlockModel():(next.id==='chocolate'||next.id==='crackle')?createShellModel(next.id):
      (next.id==='bubble'||next.id==='urchin')?createTactileModel(next.id):createSoftModel(next.id);
    if(next.id==='blocks')model.group.rotation.set(.22,-.52,.035);
    else model.group.rotation.set(.05,-.22,0);
    scene.add(model.group);model.group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    ready=!contextLost;status='轻触揉捏 · 空白拖动旋转';emit();
  }
  function frame(now){
    if(destroyed||!running)return;raf=requestAnimationFrame(frame);const dt=last?Math.min(.035,(now-last)/1000):1/60;last=now;
    if(!ready||document.hidden||contextLost)return;elapsed+=dt;
    if(repeatContacts)for(const info of active.values())if(!info.rotating&&info.contact&&now-info.lastPress>450){giveFeedback(model.press(info.currentContact??info.contact));info.lastPress=now;}
    model.update(dt,elapsed);renderer.render(scene,camera);
    if(active.size&&now-lastEmit>180){emit();lastEmit=now;}
  }
  raf=requestAnimationFrame(frame);
  return {
    setMaterial:build,
    setActive(value){
      const next=Boolean(value);
      if(next===running||destroyed)return;
      running=next;
      if(next){resize();last=0;raf=requestAnimationFrame(frame);}
      else{cancelAnimationFrame(raf);releaseAll();}
    },
    reset(){if(material)build(material);},
    setSound(enabled){audio.setSound(enabled);emit();},
    setVolume(value){audio.setVolume(value);emit();},
    setInteractionMode(next){releaseAll();mode=next==='rotate'?'rotate':'squish';status=mode==='rotate'?'拖动旋转 · 再点一次返回揉捏':'轻触揉捏 · 空白拖动旋转';emit();},
    hitObjectAtClient(clientX,clientY){
      return ready && running && !destroyed && Boolean(hitTest({clientX,clientY}));
    },
    getState,
    exportThumbnail(){renderer.render(scene,camera);return canvas.toDataURL('image/webp',.92);},
    destroy(){destroyed=true;releaseAll();cancelAnimationFrame(raf);observer.disconnect();listeners.forEach(fn=>fn());model?.dispose();floor.geometry.dispose();floor.material.dispose();contactShadow.dispose();environment.dispose();renderer.dispose();audio.destroy();}
  };
}
