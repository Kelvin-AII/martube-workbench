import * as THREE from 'three';
import { buildInterior } from './case-interior.js';
import { makeCover } from './case-covers.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The shell is built around the XY plane. Its positive Z face carries the live display.
const classicFace = { y: .296, z: .534, radius: .862 };
const roundFace = { y: .045, z: .534, radius:.862 };
const defaultPose = { yaw: -.32, pitch: .105 };
const anchorSize = 256;
const tau = Math.PI * 2;

// Cross sections follow the same asymmetric rounded outline. Sampling a quarter circle
// through the depth makes the rolled edges continuous with the broad front and back.
function moldedHousing(width, height, depth, upperCorner, lowerCorner, bevel, {front=true,back=true,rearBevel=bevel}={}) {
  const positions = [], indices = [];
  const perCorner = 12, count = (perCorner + 1) * 4;
  const sections = [];
  for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI / 2;
    sections.push([rearBevel * (1 - Math.sin(a)), -depth / 2 + rearBevel * (1 - Math.cos(a))]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = (8 - i) / 8 * Math.PI / 2;
    sections.push([bevel * (1 - Math.sin(a)), depth / 2 - bevel * (1 - Math.cos(a))]);
  }
  for (const [inset, z] of sections) {
    const corners = [[1,1,upperCorner],[-1,1,upperCorner],[-1,-1,lowerCorner],[1,-1,lowerCorner]];
    corners.forEach(([sx, sy, radius], quarter) => {
      const r = radius - inset;
      const cx = sx * (width / 2 - radius), cy = sy * (height / 2 - radius);
      for (let i=0; i<=perCorner; i++) {
        const az = (quarter + i/perCorner) * Math.PI/2;
        positions.push(cx + r*Math.cos(az), cy + r*Math.sin(az), z);
      }
    });
  }
  for (let row = 0; row < sections.length - 1; row++) {
    for (let i=0; i<count; i++) {
      const a = row*count+i, b = row*count+(i+1)%count, c = a+count, d = b+count;
      indices.push(a,b,c,b,d,c);
    }
  }
  const top = (sections.length - 1) * count;
  for (let i=1; i<count-1; i++) {
    if(back)indices.push(0,i+1,i);
    if(front)indices.push(top,top+i,top+i+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

function ringSection(profile) {
  const section = profile.map(([radius, depth]) => new THREE.Vector2(radius, depth));
  const geometry = new THREE.LatheGeometry(section,112);
  geometry.rotateX(Math.PI/2);
  return geometry;
}

function displayLathe(profile, material, chassis,face) {
  const mesh = new THREE.Mesh(ringSection(profile),material);
  mesh.position.y=face.y; chassis.add(mesh);
}

function discHousing(radius,depth,bevel,{front=true,back=true,rearBevel=bevel}={}) {
  const profile=[];
  if(back)profile.push([0,-depth/2]);
  for(let i=0;i<=10;i++) {
    const a=i/10*Math.PI/2;
    profile.push([radius-rearBevel+Math.sin(a)*rearBevel,-depth/2+rearBevel*(1-Math.cos(a))]);
  }
  for(let i=0;i<=10;i++) {
    const a=(10-i)/10*Math.PI/2;
    profile.push([radius-bevel+Math.sin(a)*bevel,depth/2-bevel*(1-Math.cos(a))]);
  }
  if(front)profile.push([0,depth/2]);
  return ringSection(profile);
}

function disposeMeshes(group) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  group.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);if(o.material?.map)textures.add(o.material.map);
  });
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
}

function alignToDisc(mesh,r,angle,z) {
  const position=mesh.geometry.attributes.position;
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i);
    position.setZ(i,position.getZ(i)+Math.sqrt(Math.max(.01,r*r-y*y))-r);
  }
  position.needsUpdate=true;mesh.geometry.computeVertexNormals();
  mesh.rotation.set(0,Math.PI/2,0);mesh.rotateOnWorldAxis(new THREE.Vector3(0,0,1),angle);
  mesh.position.set(Math.cos(angle)*r,Math.sin(angle)*r,z);
}

function buildHardware(chassis, assets, invalidate,round) {
  const face=round?roundFace:classicFace;
  const pivotY=round?1.153:1.409;
  const material = (color, roughness, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const enamel = material(0xfffbf2,.29,.065);
  const seam = material(0xaaa69e,.47,.1);
  const titanium = material(0xa7a6a1,.27,.73);
  const porcelain = material(0xfffdf9,.22,.055);
  const black = material(0x181c21,.235,.30);
  const lacquer = material(0x252931,.105,.45);
  const recessed = material(0x292c2c,.57);
  const orange = material(0xe75838,.28,.06);
  const hingePivot=new THREE.Group(),lid=new THREE.Group(),base=new THREE.Group();
  hingePivot.position.set(0,pivotY,.112);lid.position.copy(hingePivot.position).multiplyScalar(-1);hingePivot.add(lid);chassis.add(base,hingePivot);
  lid.userData.action='lid';
  let part=base;
  function place(geometry, mat, x=0, y=0, z=0) {
    const mesh=new THREE.Mesh(geometry,mat); mesh.position.set(x,y,z); part.add(mesh); return mesh;
  }
  function housing(w,h,d,t,b,bevel,mat,x,y,z) {
    return place(moldedHousing(w,h,d,t,b,bevel),mat,x,y,z);
  }
  const lower=place(round?discHousing(1.205,.670,.068,{front:false,rearBevel:.207}):moldedHousing(2.345,2.872,.670,.45,.62,.068,{front:false,rearBevel:.207}),enamel,0,0,-.225);
  lower.name='lower-case';
  part=lid;
  place(round?discHousing(1.205,.264,.103,{back:false,rearBevel:.063}):moldedHousing(2.345,2.872,.264,.45,.62,.103,{back:false,rearBevel:.063}),porcelain,0,0,.26);
  part=base;
  // A little off-centre lanyard boss follows the silhouette of the reference.
  if(!round){
  housing(.385,.43,.40,.155,.12,.073,porcelain,.70,1.475,-.024);
  const strapSlot=housing(.133,.058,.016,.028,.028,.007,recessed,.70,1.534,-.229);
  strapSlot.rotation.y=Math.PI;
  }

  part=lid;
  displayLathe([[.85,.378],[.999,.378],[1.004,.393],[1.002,.412],[.990,.439],[.966,.460],[.926,.471],[.86,.472]],enamel,lid,face);
  displayLathe([[.856,.450],[.944,.450],[.949,.464],[.942,.486],[.932,.498],[.916,.500],[.86,.504]],titanium,lid,face);
  displayLathe([[.852,.474],[.930,.474],[.933,.490],[.925,.513],[.911,.523],[.880,.528],[.856,.528]],black,lid,face);
  displayLathe([[.855,.522],[.885,.522],[.884,.530],[.877,.534],[.856,.534]],lacquer,lid,face);
  // The actual OLED carrier remains a dark disc at grazing viewing angles.
  place(new THREE.CircleGeometry(.865,112),black,0,face.y,.529);

  // Three knuckles share the pivot barrel. The inner knuckle follows the display lid.
  for(const [x,length,owner] of [[-.46,.33,base],[0,.51,lid],[.46,.33,base]]) {
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.068,.068,length,32),porcelain);
    barrel.rotation.z=Math.PI/2;barrel.position.set(x*(round?.78:1),pivotY,.112);if(round)barrel.scale.y=.78;barrel.userData.action='lid';owner.add(barrel);
  }
  part=base;
  const corePin=place(new THREE.CylinderGeometry(.028,.028,1.26,20),titanium,0,pivotY,.112);
  if(round)corePin.scale.y=.78;
  corePin.rotation.z=Math.PI/2;corePin.userData.action='lid';
  const portLip=housing(.372,.135,.019,.062,.062,.007,titanium,0,-1.432,-.190);
  const port=housing(.318,.090,.012,.043,.043,.005,recessed,0,-1.443,-.190);
  const tongue=housing(.201,.021,.009,.01,.01,.003,seam,0,-1.453,-.190);
  [portLip,port,tongue].forEach(m=>{m.rotation.x=Math.PI/2;if(round)m.position.y+=.232;});
  const powerKey=housing(.205,.395,.081,.093,.093,.031,orange,1.172,.664,-.176);
  powerKey.rotation.y=Math.PI/2;powerKey.userData.action='power';
  if(round)alignToDisc(powerKey,1.210,.32,-.173);
  const trayCut=housing(.142,.734,.011,.062,.062,.003,seam,-1.173,.279,-.185);
  const simTray=housing(.119,.702,.011,.054,.054,.003,enamel,-1.179,.279,-.185);
  const eject=place(new THREE.CircleGeometry(.017,24),recessed,-1.186,.015,-.185);
  [trayCut,simTray,eject].forEach(m=>m.rotation.y=-Math.PI/2);
  if(round){
    alignToDisc(trayCut,1.206,Math.PI-.095,-.185);alignToDisc(simTray,1.212,Math.PI-.095,-.185);
    alignToDisc(eject,1.220,Math.PI+.105,-.185);
  }
  part=lid;
  // A subtle single status light next to the print, also visible in the front view.
  const led=place(new THREE.CircleGeometry(.018,24),new THREE.MeshBasicMaterial({color:0x79b8a0}),-.74,-.952,.397);
  led.name='charge-indicator';
  if(round)led.position.set(-.458,-.946,.395);
  const loader=new THREE.TextureLoader();
  let alive=true;
  function print(owner,url,x,y,z,maxWidth,maxHeight,back=false) {
    const tex=loader.load(url,() => {
      if(!alive) {tex.dispose();return;}
      tex.colorSpace=THREE.SRGBColorSpace;
      const aspect=tex.image.width/tex.image.height;
      const width=Math.min(maxWidth,maxHeight*aspect),height=width/aspect;
      const ink=new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
      const print=new THREE.Mesh(new THREE.PlaneGeometry(width,height),ink);print.position.set(x,y,z);owner.add(print);
      if(back)print.rotation.y=Math.PI;
      invalidate();
    });
  }
  print(lid,assets.wordmark,0,round?-1.031:-.956,.394,round?.515:.969,round?.124:.345);
  print(base,assets.logo,0,-.29,-.562,1.06,.63,true);
  const interior=buildInterior(base,lid,moldedHousing,round);
  let sleeve=null,coverType='none';
  function setCover(next) {
    if(!round||coverType===next)return;
    if(sleeve){
      sleeve.stop();sleeve.lid.removeFromParent();sleeve.base.removeFromParent();
      disposeMeshes(sleeve.lid);disposeMeshes(sleeve.base);sleeve=null;
    }
    coverType=next;
    if(next!=='none'){
      sleeve=makeCover(next,assets.inkImage,moldedHousing,invalidate);
      base.add(sleeve.base);lid.add(sleeve.lid);
    }
    invalidate();
  }
  return {lid,hingePivot,face,setCover,
    get powerKey(){return sleeve?.key??powerKey;},
    setPowered(value){led.material.color.setHex(value?0x79b8a0:0x9e9a88);interior.setPowered(value);},
    stopPrints(){alive=false;sleeve?.stop();}
  };
}

function shadowSprite() {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const brush=canvas.getContext('2d');
  const shadow=brush.createRadialGradient(64,64,0,64,64,64);
  shadow.addColorStop(0,'rgba(84,83,78,.32)');shadow.addColorStop(.35,'rgba(84,83,78,.19)');shadow.addColorStop(.70,'rgba(84,83,78,.065)');shadow.addColorStop(1,'rgba(84,83,78,0)');
  brush.fillStyle=shadow;brush.fillRect(0,0,128,128);
  const mat=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,toneMapped:false});
  const sprite=new THREE.Sprite(mat);sprite.position.set(0,-1.525,-1.65);sprite.scale.set(2.43,.26,1);
  return sprite;
}

/**
 * `mount` and `screenAnchor` share the same positioned parent and top-left origin.
 * The anchor is the live circular screen, sized here in local CSS pixels. An affine
 * map is exact for its planar glass and the orthographic product camera.
 */
export function createCaseExterior(mount, screenAnchor, { wordmark='/assets/pingu-wordmark.webp', logo='/assets/martube-logo.webp', onPowerToggle=()=>{}, onLidChange=()=>{}, variant:initialVariant='classic', cover:initialCover='none' }={}) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
  const canvas=renderer.domElement;
  canvas.className='case-exterior-canvas';
  Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',cursor:'grab',touchAction:'none'});
  canvas.tabIndex=0;canvas.setAttribute('role','group');
  canvas.setAttribute('aria-label','3D 耳机盒。拖动或用方向键旋转，按 Home 回到正面');
  mount.prepend(canvas);
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20);
  camera.position.set(0,.08,8);camera.lookAt(0,.08,0);camera.updateMatrixWorld();
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.035);scene.environment=environment.texture;
  scene.environmentIntensity=.78;room.dispose();pmrem.dispose();
  const hemisphere=new THREE.HemisphereLight(0xfffbf4,0x9da3b0,.85);
  const key=new THREE.DirectionalLight(0xfffbf3,1.75);key.position.set(-3,4,5);
  const edge=new THREE.DirectionalLight(0xe6efff,.82);edge.position.set(2.5,1.3,-3);
  scene.add(hemisphere,key,edge);
  const chassis=new THREE.Group();chassis.rotation.order='YXZ';scene.add(chassis);
  const shadow=shadowSprite();scene.add(shadow);
  let width=0,height=0,active=true,disposed=false,frame=0,yaw=defaultPose.yaw,pitch=defaultPose.pitch;
  let frontVisible=true, drag=null, matrix=null, roll=0, tiltMode=false;
  let powered=true,lidOpen=false,lidProgress=0,lidAnimation=null,poseAnimation=null;
  let closedPose={yaw,pitch,roll};
  const openPose={yaw:-.19,pitch:-.889,roll:0};
  let variant=initialVariant==='round'?'round':'classic';
  const validCover=value=>['none','apple','flower'].includes(value);
  let rememberedCover=validCover(initialCover)?initialCover:'none';
  const cover=()=>variant==='round'?rememberedCover:'none';
  // The header already loads the same ink artwork. Keep one decoded image for
  // this preview so subsequent fittings include the print on their first frame.
  const inkURL=new URL(wordmark,document.baseURI).href;
  const inkImage=Array.from(document.images).find(image=>(image.currentSrc||image.src)===inkURL)??new Image();
  if(!inkImage.src)inkImage.src=inkURL;
  const hardwareAssets={wordmark,logo,inkImage};
  let hardwareRoot=new THREE.Group();chassis.add(hardwareRoot);
  let hardware=buildHardware(hardwareRoot,hardwareAssets,invalidate,variant==='round');
  hardware.setCover(cover());
  function setVariant(next){
    if(disposed||!['classic','round'].includes(next)||next===variant)return;
    hardware.stopPrints();hardwareRoot.removeFromParent();disposeMeshes(hardwareRoot);
    variant=next;hardwareRoot=new THREE.Group();chassis.add(hardwareRoot);
    hardware=buildHardware(hardwareRoot,hardwareAssets,invalidate,variant==='round');
    hardware.setCover(cover());hardware.setPowered(powered);invalidate();
  }
  function setCover(next){
    if(disposed||!validCover(next)||next===rememberedCover)return;
    rememberedCover=next;hardware.setCover(cover());invalidate();
  }
  const point=new THREE.Vector3();
  function pixel(x,y) {
    point.set(x,y,hardware.face.z).applyMatrix4(hardware.lid.matrixWorld).project(camera);
    return [(point.x+1)*width/2,(1-point.y)*height/2];
  }
  function projectScreen() {
    const face=hardware.face;
    const [x,y]=pixel(-face.radius,face.y+face.radius);
    const [x1,y1]=pixel(face.radius,face.y+face.radius);
    const [x2,y2]=pixel(-face.radius,face.y-face.radius);
    matrix=[(x1-x)/anchorSize,(y1-y)/anchorSize,(x2-x)/anchorSize,(y2-y)/anchorSize,x,y];
    const glassNormal=point.set(0,0,1).transformDirection(hardware.lid.matrixWorld);
    frontVisible=powered&&lidProgress<.015&&glassNormal.z>.09;
    Object.assign(screenAnchor.style,{width:`${anchorSize}px`,height:`${anchorSize}px`,transformOrigin:'0 0',transform:`matrix(${matrix.join(',')})`,visibility:frontVisible?'visible':'hidden',pointerEvents:frontVisible?'':'none'});
  }
  function advanceMotion(now) {
    if(!lidAnimation)return;
    const t=Math.min(1,(now-lidAnimation.start)/lidAnimation.duration);
    const ease=t*t*(3-2*t);
    lidProgress=THREE.MathUtils.lerp(lidAnimation.from,lidOpen?1:0,ease);
    if(poseAnimation){
      for(const key of ['yaw','pitch','roll']){
        const a=poseAnimation.from[key],b=poseAnimation.to[key];
        const delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
        poseAnimation.value[key]=a+delta*ease;
      }
      ({yaw,pitch,roll}=poseAnimation.value);
    }
    if(t===1){lidAnimation=null;poseAnimation=null;}
  }
  const box=new THREE.Box3(),corner=new THREE.Vector3();
  const lowerExtent=new THREE.Box3(new THREE.Vector3(-1.18,-1.44,-.56),new THREE.Vector3(1.18,1.53,.11));
  const lidExtent=new THREE.Box3(new THREE.Vector3(-1.17,-1.44,.128),new THREE.Vector3(1.17,1.44,.54));
  function includeExtent(extent,matrix){
    for (const x of [extent.min.x,extent.max.x])for(const y of [extent.min.y,extent.max.y])for(const z of [extent.min.z,extent.max.z]){
      box.expandByPoint(corner.set(x,y,z).applyMatrix4(matrix));
    }
  }
  function render(now=performance.now()) {
    frame=0;if(!active||disposed||!width||!height)return;
    advanceMotion(now);
    hardware.hingePivot.rotation.x=-lidProgress*1.51;
    chassis.rotation.set(pitch,yaw,roll,'YXZ');chassis.position.set(0,0,0);chassis.updateMatrixWorld(true);
    // Centre the changing silhouette by translating it. Camera magnification stays fixed.
    if(variant==='round'){
      const r=cover()==='none'?1.21:cover()==='apple'?1.55:1.73;
      lowerExtent.min.set(-r,-r,-.65);lowerExtent.max.set(r,r,.11);
      lidExtent.min.set(-r,-r,.128);lidExtent.max.set(r,cover()==='apple'?1.89:r,.78);
    }else {
      lowerExtent.min.set(-1.18,-1.44,-.56);lowerExtent.max.set(1.18,1.53,.11);
      lidExtent.min.set(-1.17,-1.44,.128);lidExtent.max.set(1.17,1.44,.54);
    }
    box.makeEmpty();includeExtent(lowerExtent,chassis.matrixWorld);includeExtent(lidExtent,hardware.lid.matrixWorld);
    chassis.position.x=-(box.min.x+box.max.x)*.5*lidProgress;
    chassis.position.y=(.08-(box.min.y+box.max.y)*.5)*lidProgress;chassis.updateMatrixWorld(true);
    projectScreen();shadow.scale.x=1.36+Math.abs(Math.cos(yaw))*1.07;
    shadow.position.y=THREE.MathUtils.lerp(variant==='round'?box.min.y-.07:-1.58,box.min.y+chassis.position.y-.055,lidProgress);
    renderer.render(scene,camera);
    if(tiltMode)mount.dispatchEvent(new Event('caseposechange',{bubbles:true}));
    if(lidAnimation)invalidate();
  }
  function invalidate() {if(!frame&&active&&!disposed)frame=requestAnimationFrame(render);}
  function resize(refit=false) {
    if(!active||disposed)return;
    const w=mount.clientWidth,h=mount.clientHeight;
    if(!w||!h)return;
    if(w!==width||h!==height||refit===true) {
      width=w;height=h;const ratio=w/h;
      // The lanyard sweeps a wider circle than the front silhouette.
      // Fit it once so framing stays fixed throughout a complete roll.
      const span=Math.max(4.77,(tiltMode?4.00:3.20)/ratio);
      camera.top=span/2;camera.bottom=-span/2;camera.left=-span*ratio/2;camera.right=-camera.left;camera.updateProjectionMatrix();
      renderer.setSize(w,h,false);
    }
    invalidate();
  }
  function screenPoint(clientX,clientY) {
    if(!active||!frontVisible||!matrix)return null;
    const [a,b,c,d,e,f]=matrix,box=mount.getBoundingClientRect();
    const x=clientX-box.left-e,y=clientY-box.top-f,inv=1/(a*d-b*c);
    return {x:(d*x-c*y)*inv/anchorSize,y:(a*y-b*x)*inv/anchorSize};
  }
  screenAnchor.caseScreenPoint=screenPoint;
  function rotate(dx,dy) {
    poseAnimation=null;
    if(tiltMode&&!lidOpen)roll=(roll-dx)%tau;else yaw=(yaw+dx)%tau;
    pitch=THREE.MathUtils.clamp(pitch+dy,-1.22,1.22);invalidate();
  }
  function front(){poseAnimation=null;yaw=lidOpen?openPose.yaw:0;pitch=lidOpen?openPose.pitch:0;roll=0;invalidate();}
  function setPowered(value){
    if(powered===!!value)return;
    powered=!!value;hardware.setPowered(powered);invalidate();
  }
  function setLidOpen(value) {
    if(disposed||lidOpen===!!value)return;
    lidOpen=!!value;
    if(lidOpen&&!lidAnimation)closedPose={yaw,pitch,roll};
    lidAnimation={start:performance.now(),from:lidProgress,duration:Math.max(160,640*Math.abs((lidOpen?1:0)-lidProgress))};
    poseAnimation={from:{yaw,pitch,roll},to:lidOpen?openPose:closedPose,value:{}};
    onLidChange(lidOpen);invalidate();
  }
  function toggleLid(){setLidOpen(!lidOpen);}
  const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2();
  function actionAt(clientX,clientY) {
    const r=mount.getBoundingClientRect();
    ndc.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2);raycaster.setFromCamera(ndc,camera);
    const hit=raycaster.intersectObject(chassis,true)[0];
    for(let o=hit?.object;o;o=o.parent)if(o.userData.action)return o.userData.action;
    return null;
  }
  function projectButton(across=0,depth=.018) {
    const r=mount.getBoundingClientRect();
    point.set(across,0,depth).applyMatrix4(hardware.powerKey.matrixWorld).project(camera);
    return {x:r.left+(point.x+1)*width/2,y:r.top+(1-point.y)*height/2};
  }
  function visibleButtonPoint(center) {
    // The raised switch is seen edge-on from the front. Pick the middle of its
    // exposed thickness. The cap's outer tangent can fall between device pixels.
    for(const [across,depth] of [[0,.018],[0,.031],[0,.006],[.047,.018],[-.047,.018]]){
      const p=across===0&&depth===.018?center:projectButton(across,depth);
      if(actionAt(p.x,p.y)==='power')return p;
    }
    return null;
  }
  function powerButtonPoint(){const center=projectButton();return visibleButtonPoint(center)??center;}
  function handleTap(e) {
    let action=actionAt(e.clientX,e.clientY);
    // Only enlarge the target when a real part of this switch is visible here.
    if(action!=='power'){
      const p=projectButton();
      if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<13&&visibleButtonPoint(p))action='power';
    }
    if(action==='power'){setPowered(!powered);onPowerToggle(powered);}
    else if(action==='lid')toggleLid();
  }
  function setTiltMode(value){
    if(tiltMode===value)return;
    tiltMode=value;
    if(!tiltMode)roll=0;
    resize(true);
  }
  const listeners=[];
  function listen(target,type,fn) {target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));}
  function endDrag() {
    if(!drag)return;
    const id=drag.id;drag=null;canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  listen(canvas,'pointerdown',e=>{
    if(!active||drag||e.button!==0)return;
    e.preventDefault();canvas.style.outline='none';canvas.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
  });
  listen(canvas,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
    drag.moved=true;rotate((e.clientX-drag.x)*Math.PI*1.75/width,(e.clientY-drag.y)*Math.PI/height);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  listen(canvas,'pointerup',e=>{if(e.pointerId!==drag?.id)return;const tapped=!drag.moved;endDrag();if(tapped)handleTap(e);});
  for(const type of ['pointercancel','lostpointercapture'])listen(canvas,type,e=>{if(e.pointerId===drag?.id)endDrag();});
  listen(window,'blur',endDrag);
  listen(canvas,'blur',()=>{canvas.style.outline='';});
  listen(canvas,'keydown',e=>{
    canvas.style.outline='';
    const turns={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]};
    if(e.key==='Home'){e.preventDefault();e.stopPropagation();front();return;}
    if(turns[e.key]){e.preventDefault();e.stopPropagation();rotate(...turns[e.key]);}
  });
  listen(canvas,'webglcontextlost',e=>e.preventDefault());listen(canvas,'webglcontextrestored',invalidate);
  const observer=new ResizeObserver(resize);observer.observe(mount);resize();
  function setActive(value) {
    if(active===!!value)return;
    active=!!value;canvas.hidden=!active;canvas.style.display=active?'block':'none';
    if(active)resize(true);
    else {
      endDrag();cancelAnimationFrame(frame);frame=0;
      for(const p of ['width','height','transformOrigin','transform','visibility','pointerEvents'])screenAnchor.style[p]='';
    }
  }
  return { front,resize,screenPoint,setActive,setTiltMode,setVariant,setCover,toggleLid,setLidOpen,setPowered,powerButtonPoint,
    getState:()=>({variant,cover:cover(),yaw,pitch,roll,tiltMode,powered,lidOpen,lidProgress,active,frontVisible,dragging:!!drag,triangles:renderer.info.render.triangles}),
    destroy(){
      if(disposed)return;
      setActive(false);disposed=true;hardware.stopPrints();observer.disconnect();listeners.forEach(off=>off());
      disposeMeshes(scene);
      environment.dispose();renderer.dispose();canvas.remove();delete screenAnchor.caseScreenPoint;
    }
  };
}
