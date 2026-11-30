import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';

const UP = new THREE.Vector3(0,1,0);
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t)};

// Every flake is a solid curved volume. The inside and cut edge remain visible
// when its hinge opens; there are no screen-space cutouts or sprite substitutes.
export function createCurvedShellPatch(inputCorners,{radius=1,thickness=.025,segments=5,inset=.004,lip=0,seed=0}={}) {
  const corners=inputCorners.map(p=>p.clone().normalize());
  const normal=corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0]));
  if(normal.dot(corners[0])<0)corners.reverse();
  const center=corners.reduce((sum,p)=>sum.add(p),V()).normalize();
  const positions=[],uvs=[],surface=[],boundary=[],lookup=new Map(),triangle=corners.length===3;
  function add(i,j,u,v){
    let p;
    if(triangle)p=corners[0].clone().multiplyScalar(1-u-v).addScaledVector(corners[1],u).addScaledVector(corners[2],v);
    else p=corners[0].clone().multiplyScalar((1-u)*(1-v)).addScaledVector(corners[1],u*(1-v)).addScaledVector(corners[2],u*v).addScaledVector(corners[3],(1-u)*v);
    p.normalize().lerp(center,inset).normalize();
    const ripple=Math.sin(p.x*15+seed)*Math.sin(p.y*11-seed)*Math.sin(p.z*13+seed)*.0025;
    const rimLift=lip*Math.pow(Math.max(0,1-u-v),6);
    const outer=radius+ripple+rimLift,inner=outer-thickness;
    const index=positions.length/3;lookup.set(`${i},${j}`,index);
    positions.push(p.x*outer,p.y*outer,p.z*outer);uvs.push(Math.atan2(p.z,p.x)/Math.PI*.5+.5,Math.acos(clamp(p.y,-1,1))/Math.PI);
    return {p,inner};
  }
  const internals=[];
  for(let i=0;i<=segments;i++)for(let j=0;j<=segments-(triangle?i:0);j++)internals.push(add(i,j,i/segments,j/segments));
  const n=positions.length/3;
  for(const {p,inner} of internals){positions.push(p.x*inner,p.y*inner,p.z*inner);uvs.push(Math.atan2(p.z,p.x)/Math.PI*.5+.5,Math.acos(clamp(p.y,-1,1))/Math.PI)}
  const at=(i,j)=>lookup.get(`${i},${j}`);
  if(triangle){
    for(let i=0;i<segments;i++)for(let j=0;j<segments-i;j++){
      surface.push(at(i,j),at(i+1,j),at(i,j+1));
      if(i+j<segments-1)surface.push(at(i+1,j),at(i+1,j+1),at(i,j+1));
    }
    for(let k=0;k<segments;k++)boundary.push(at(k,0));
    for(let k=0;k<segments;k++)boundary.push(at(segments-k,k));
    for(let k=0;k<segments;k++)boundary.push(at(0,segments-k));
  }else{
    for(let i=0;i<segments;i++)for(let j=0;j<segments;j++)surface.push(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j),at(i+1,j+1),at(i,j+1));
    for(let k=0;k<segments;k++)boundary.push(at(k,0));
    for(let k=0;k<segments;k++)boundary.push(at(segments,k));
    for(let k=0;k<segments;k++)boundary.push(at(segments-k,segments));
    for(let k=0;k<segments;k++)boundary.push(at(0,segments-k));
  }
  const indices=[...surface];
  const insideStart=indices.length;
  for(let i=0;i<surface.length;i+=3)indices.push(surface[i+2]+n,surface[i+1]+n,surface[i]+n);
  const sideStart=indices.length;
  for(let i=0;i<boundary.length;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length];indices.push(a,a+n,b+n,a,b+n,b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);
  g.addGroup(0,insideStart,0);g.addGroup(insideStart,sideStart-insideStart,1);g.addGroup(sideStart,indices.length-sideStart,2);g.computeVertexNormals();g.computeBoundingSphere();
  g.userData={thickness,closed:true,sideTriangles:(indices.length-sideStart)/3};
  return g;
}

function randomSequence(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
function triangleArea(a,b,c) {
  return 2*Math.atan2(Math.abs(a.dot(b.clone().cross(c))),1+a.dot(b)+b.dot(c)+c.dot(a));
}

// The dual of a randomized spherical Delaunay hull gives actual unequal
// Voronoi cells. Both neighbours use the same sampled, bent crack edge.
export function createIrregularShellCells(count=68,seed=1864) {
  const rand=randomSequence(seed),sites=[];
  for(let attempt=0;sites.length<count&&attempt<20000;attempt++) {
    const y=rand()*2-1,angle=rand()*Math.PI*2,r=Math.sqrt(1-y*y),p=V(Math.cos(angle)*r,y,Math.sin(angle)*r);
    if(sites.every(s=>s.dot(p)<.986))sites.push(p);
  }
  const hull=new ConvexHull().setFromPoints(sites),map=new Map(sites.map((p,i)=>[p,i])),adjacent=sites.map(()=>[]);
  for(let i=0;i<hull.faces.length;i++) {
    const face=hull.faces[i],vertex={p:face.normal.clone().normalize(),id:i};let edge=face.edge;
    do {adjacent[map.get(edge.head().point)].push(vertex);edge=edge.next;}while(edge!==face.edge);
  }
  const cracks=new Map();
  function crack(a,b) {
    const reverse=a.id>b.id,first=reverse?b:a,last=reverse?a:b,key=`${first.id}:${last.id}`;
    if(!cracks.has(key)) {
      const edgeRand=randomSequence(seed+first.id*81017+last.id*23663),points=[];
      const bend=first.p.clone().cross(last.p).normalize(),angle=first.p.angleTo(last.p),amplitude=Math.min(.018,angle*.11);
      for(let k=0;k<=4;k++) {
        const t=k/4,p=first.p.clone().lerp(last.p,t).normalize();
        // Tiny alternating offsets are shared by both cells, so the seam
        // looks fractured without generating mismatched overlaps or gaps.
        if(k&&k<4)p.addScaledVector(bend,(edgeRand()-.5)*2*amplitude*Math.sin(Math.PI*t)).normalize();
        points.push(p);
      }
      cracks.set(key,points);
    }
    const points=cracks.get(key);return reverse?[...points].reverse():points;
  }
  return sites.map((site,i)=>{
    const u=(Math.abs(site.y)<.9?UP:V(1,0,0)).clone().cross(site).normalize(),v=site.clone().cross(u).normalize();
    const vertices=adjacent[i].sort((a,b)=>Math.atan2(a.p.dot(v),a.p.dot(u))-Math.atan2(b.p.dot(v),b.p.dot(u)));
    const corners=vertices.map(x=>x.p),boundary=[];
    for(let j=0;j<vertices.length;j++)boundary.push(...crack(vertices[j],vertices[(j+1)%vertices.length]).slice(0,-1));
    const area=corners.reduce((sum,p,j)=>sum+triangleArea(site,p,corners[(j+1)%corners.length]),0);
    return {site,corners,boundary,area,sides:corners.length,seed:seed+i*527};
  });
}

// General star-shaped polygon triangulation with a closed inner face and side
// wall. Cracks can have 16–36 boundary points rather than 3/4 straight edges.
export function createIrregularShellPatch(def,{radius=1.04,thickness=.03,rings=3,inset=.009,lip=.01}={}) {
  const center=def.site.clone(),rand=randomSequence(def.seed),curl=def.boundary[Math.floor(rand()*def.boundary.length)];
  const boundary=def.boundary.map(p=>p.clone().lerp(center,inset).normalize()),n=boundary.length,positions=[],uvs=[],surface=[];
  function add(p,t) {
    const ripple=(Math.sin(p.x*9+p.z*5)*Math.cos(p.y*8-p.z*3)+Math.sin(p.y*17+p.x*7)*.35)*.004;
    const lift=lip*Math.exp(-p.distanceToSquared(curl)/.025)*Math.pow(t,5);
    const r=radius+ripple+lift;
    positions.push(p.x*r,p.y*r,p.z*r);uvs.push(Math.atan2(p.z,p.x)/Math.PI*.5+.5,Math.acos(clamp(p.y,-1,1))/Math.PI);
  }
  add(center,0);
  for(let ring=1;ring<=rings;ring++)for(const p of boundary)add(center.clone().lerp(p,ring/rings).normalize(),ring/rings);
  const at=(ring,k)=>1+(ring-1)*n+(k+n)%n;
  for(let k=0;k<n;k++)surface.push(0,at(1,k),at(1,k+1));
  for(let ring=1;ring<rings;ring++)for(let k=0;k<n;k++)surface.push(at(ring,k),at(ring+1,k),at(ring+1,k+1),at(ring,k),at(ring+1,k+1),at(ring,k+1));
  const outerCount=positions.length/3;
  for(let i=0;i<outerCount;i++){
    const p=V().fromArray(positions,i*3),r=p.length()-thickness;p.normalize().multiplyScalar(r);positions.push(p.x,p.y,p.z);uvs.push(uvs[i*2],uvs[i*2+1]);
  }
  const indices=[...surface],insideStart=indices.length;
  for(let k=0;k<surface.length;k+=3)indices.push(surface[k+2]+outerCount,surface[k+1]+outerCount,surface[k]+outerCount);
  const edgeStart=indices.length;
  for(let k=0;k<n;k++){
    const a=at(rings,k),b=at(rings,k+1);indices.push(a,a+outerCount,b+outerCount,a,b+outerCount,b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);
  g.addGroup(0,insideStart,0);g.addGroup(insideStart,edgeStart-insideStart,1);g.addGroup(edgeStart,indices.length-edgeStart,2);g.computeVertexNormals();g.computeBoundingSphere();
  g.userData={thickness,closed:true,sideTriangles:n*2,sides:def.sides,area:def.area,boundaryVertices:n};return g;
}
function smoothChocolateBands(material,palette) {
  const uniforms={
    cocoaOuter:{value:palette.outer.color},cocoaInner:{value:palette.inner.color},
    creamOuter:{value:palette.cream.color},creamInner:{value:palette.creamInside.color},cutEdge:{value:palette.edge.color}
  };
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute float crustSide;
      varying vec3 vCrustPosition;
      varying float vCrustSide;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vCrustPosition = position;
      vCrustSide = crustSide;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec3 cocoaOuter;
      uniform vec3 cocoaInner;
      uniform vec3 creamOuter;
      uniform vec3 creamInner;
      uniform vec3 cutEdge;
      varying vec3 vCrustPosition;
      varying float vCrustSide;
    `).replace('#include <color_fragment>',`#include <color_fragment>
      float waveY = vCrustPosition.y
        + .045 * sin(vCrustPosition.x * 6. + vCrustPosition.z * 4.)
        + .026 * sin(vCrustPosition.z * 9. - vCrustPosition.x * 3.);
      float layerY = abs(waveY);
      float creamBand = smoothstep(.208, .222, layerY)
        * (1. - smoothstep(.408, .422, layerY));
      float inside = step(.5, vCrustSide);
      vec3 cocoa = mix(cocoaOuter, cocoaInner, inside);
      vec3 cream = mix(creamOuter, creamInner, inside);
      vec3 layerColor = mix(cocoa, cream, creamBand);
      layerColor = mix(layerColor, cutEdge, step(1.5, vCrustSide));
      diffuseColor.rgb *= layerColor;
    `);
  };
  material.customProgramCacheKey=()=> 'continuous-chocolate-bands-v1';
}
function paintFragment(piece,materials,kind) {
  const geometry=piece.mesh.geometry,position=geometry.getAttribute('position'),colors=geometry.getAttribute('color'),c=new THREE.Color();
  for(const range of piece.colorRanges)for(let k=range.start;k<range.start+range.count;k++) {
    const x=position.getX(k),y=position.getY(k),z=position.getZ(k),inside=range.materialIndex===1,edge=range.materialIndex===2;
    // The chocolate and cream colors are evaluated at every fragment. Vertices
    // carry only fine grayscale shading, never binary band colors that alias
    // across the large irregular fracture triangles.
    if(kind==='chocolate')c.setRGB(1,1,1);
    else {
      c.copy(edge?materials.edge.color:inside?materials.inner.color:materials.outer.color);
      if(!inside&&!edge){const mottled=Math.max(0,Math.sin(x*6+z*7)+Math.sin(y*9-z*3)-1.05);c.lerp(materials.inner.color,mottled*.23);}
    }
    const grain=.95+.04*Math.sin(x*29+y*17-z*21)+piece.shade;
    c.multiplyScalar(grain);colors.setXYZ(k,c.r,c.g,c.b);
  }
  colors.needsUpdate=true;
}
function grainTexture(){
  const n=64,data=new Uint8Array(n*n*4);let seed=8971;
  for(let i=0;i<n*n;i++){seed=(seed*1664525+1013904223)>>>0;const v=112+(seed>>>26);data.set([v,v,v,255],i*4)}
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;
}
function createCore(kind,materials){
  const geometry=new THREE.SphereGeometry(kind==='chocolate'?.945:.954,48,32);
  const core=new THREE.Mesh(geometry,materials.core);core.castShadow=true;core.receiveShadow=true;core.name=`${kind}-soft-core`;
  if(kind==='chocolate'){
    const p=geometry.getAttribute('position'),colors=new Float32Array(p.count*3),sides=new Float32Array(p.count);
    for(let i=0;i<p.count;i++){
      const shade=.97+.025*Math.sin(p.getX(i)*19+p.getY(i)*14-p.getZ(i)*16);
      colors.set([shade,shade,shade],i*3);sides[i]=1;
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geometry.setAttribute('crustSide',new THREE.BufferAttribute(sides,1));materials.core.vertexColors=true;
  }
  const base=geometry.getAttribute('position').array.slice();
  const state={point:V(0,0,1),normal:V(0,0,1),delta:V(),pull:V(),strength:0,velocity:0,target:0};
  const update=dt=>{
    const steps=Math.max(1,Math.ceil(dt/.008)),step=dt/steps;
    for(let i=0;i<steps;i++){state.velocity+=((state.target-state.strength)*110-state.velocity*17)*step;state.strength+=state.velocity*step}
    state.pull.lerp(state.delta,1-Math.exp(-dt*13));
    const a=geometry.getAttribute('position');
    for(let i=0;i<a.count;i++){
      const k=i*3,x=base[k],y=base[k+1],z=base[k+2],dx=x-state.point.x,dy=y-state.point.y,dz=z-state.point.z;
      const w=Math.exp(-(dx*dx+dy*dy+dz*dz)/.22)*state.strength;
      a.setXYZ(i,x-state.normal.x*w*.27+state.pull.x*w*.74,y-state.normal.y*w*.27+state.pull.y*w*.74,z-state.normal.z*w*.27+state.pull.z*w*.74);
    }
    a.needsUpdate=true;geometry.computeVertexNormals();
  };
  return {core,state,update,press(c){state.point.copy(c.point).normalize().multiplyScalar(.95);state.normal.copy(c.normal?.lengthSq()?c.normal:c.point).normalize();state.target=clamp(c.pressure||1,.4,1);state.delta.set(0,0,0)},drag(c){state.delta.copy(c.delta||V()).clampLength(0,.65);state.target=1},release(){state.target=0;state.delta.set(0,0,0)}};
}

export function createShellModel(kind='crackle',services={}){
  const group=new THREE.Group();group.name=`${kind}-true-3d`;
  const texture=grainTexture();
  const materials={
    outer:new THREE.MeshPhysicalMaterial({color:kind==='chocolate'?'#73422a':'#f1e8ee',roughness:kind==='chocolate'?.43:.54,metalness:0,clearcoat:.1,bumpMap:texture,bumpScale:.006}),
    inner:new THREE.MeshPhysicalMaterial({color:kind==='chocolate'?'#b37d4b':'#d6c0e0',roughness:.58,bumpMap:texture,bumpScale:.004}),
    edge:new THREE.MeshStandardMaterial({color:kind==='chocolate'?'#c99a66':'#e0cbe6',roughness:.62}),
    cream:new THREE.MeshPhysicalMaterial({color:'#efdab3',roughness:.53,clearcoat:.1,bumpMap:texture,bumpScale:.005}),
    creamInside:new THREE.MeshStandardMaterial({color:'#e4c99e',roughness:.6}),
    core:new THREE.MeshPhysicalMaterial({color:kind==='chocolate'?'#ffffff':'#b694ca',roughness:kind==='chocolate'?.48:.33,clearcoat:.3,clearcoatRoughness:.22}),
    shell:new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,roughness:kind==='chocolate'?.43:.55,clearcoat:.1,bumpMap:texture,bumpScale:.005})
  };
  if(kind==='chocolate'){smoothChocolateBands(materials.shell,materials);smoothChocolateBands(materials.core,materials);}
  const core=createCore(kind,materials);group.add(core.core);
  const pieces=[];let peeled=0,detached=0,elapsed=0,lastPressed=null,disposed=false;
  const counts=kind==='chocolate'?[70,36]:[66,35];
  const layers=counts.map((count,l)=>createIrregularShellCells(count,(kind==='chocolate'?2783:7451)+l*17543));
  const fractureCells=layers.flat();
  for(let layer=0;layer<layers.length;layer++)for(let index=0;index<layers[layer].length;index++){
    const def=layers[layer][index],corners=def.corners,normal=def.site.clone(),rand=randomSequence(def.seed+101);
    const radius=layer===0?1.045:1.001,thickness=(layer===0?.026:.020)+rand()*.010;
    const geometry=createIrregularShellPatch(def,{radius,thickness,rings:3,inset:kind==='chocolate'?.011:.008,lip:layer===0?(kind==='crackle'?.006+rand()*.017:.002+rand()*.005):.002});
    const displayed=geometry.toNonIndexed();geometry.dispose();
    displayed.setAttribute('color',new THREE.BufferAttribute(new Float32Array(displayed.getAttribute('position').count*3),3));
    const colorRanges=displayed.groups.map(g=>({...g}));
    if(kind==='chocolate'){const sides=new Float32Array(displayed.getAttribute('position').count);for(const r of colorRanges)sides.fill(r.materialIndex,r.start,r.start+r.count);displayed.setAttribute('crustSide',new THREE.BufferAttribute(sides,1));}
    displayed.clearGroups();
    const mesh=new THREE.Mesh(displayed,materials.shell);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`${kind}-shell-${layer}-${index}`;
    // Choose an actual irregular border segment as a hinge, not a common grid axis.
    const edgeIndex=Math.floor(rand()*corners.length),edgeA=corners[edgeIndex].clone().multiplyScalar(radius),edgeB=corners[(edgeIndex+1)%corners.length].clone().multiplyScalar(radius),pivot=edgeA.clone().add(edgeB).multiplyScalar(.5);
    const axis=edgeB.clone().sub(edgeA).normalize(),center=normal.clone().multiplyScalar(radius),offset=center.clone().sub(pivot);
    if(axis.clone().cross(offset).dot(normal)<0)axis.negate();
    const hinge=new THREE.Group();hinge.position.copy(pivot);mesh.position.copy(pivot).negate();hinge.add(mesh);hinge.visible=layer===0;group.add(hinge);
    const piece={mesh,hinge,center,normal,pivot:pivot.clone(),axis,state:'intact',age:0,angle:0,velocity:V(),spin:V(),pull:V(),layer,restTime:0,colorRanges,shade:(rand()-.5)*.055,area:def.area,sides:def.sides,boundaryVertices:def.boundary.length};mesh.userData.shellPiece=piece;
    paintFragment(piece,materials,kind);
    pieces.push(piece);
  }
  group.updateMatrixWorld(true);

  function available(){return pieces.filter(p=>p.state==='intact'&&p.hinge.visible)}
  function selectPiece(contact){
    const direct=contact.mesh?.userData.shellPiece;if(direct?.state==='intact')return direct;
    let best=null,bestDistance=.34;
    for(const p of available()){
      const distance=p.center.distanceTo(contact.point)+(p.layer===1?.035:0);
      if(distance<bestDistance){best=p;bestDistance=distance}
    }
    return best;
  }
  function peel(piece){
    if(piece.layer===0){const behind=pieces.filter(p=>p.layer===1).sort((a,b)=>b.normal.dot(piece.normal)-a.normal.dot(piece.normal));for(const p of behind.slice(0,kind==='chocolate'?1:3))p.hinge.visible=true;}
    piece.state='hinging';piece.age=0;piece.angle=0;peeled++;lastPressed=piece;
  }
  function press(contact){
    if(disposed)return null;
    const piece=selectPiece(contact);core.press(contact);
    if(piece){peel(piece);return {sound:'crack',status:kind==='chocolate'?'薄脆碎片掀开了，里面还有一层奶芯':'脆壳轻轻翘起，露出里面的软芯',energy:piece.layer===0?.9:.65}}
    return {sound:'squish',status:'按住软芯，轻轻拖动，再松手',energy:.55};
  }
  function drag(contact){core.drag(contact);if(lastPressed?.state==='hinging')lastPressed.pull.copy(contact.delta||V()).clampLength(0,.35);}
  function update(dt,time){
    if(disposed)return;dt=clamp(Number.isFinite(dt)?dt:0,0,.04);elapsed+=dt;core.update(dt);
    for(const p of pieces){
      if(p.state==='intact'||p.state==='removed')continue;p.age+=dt;
      if(p.state==='hinging'){
        p.angle=smooth(p.age/.44)*1.18;
        p.hinge.quaternion.setFromAxisAngle(p.axis,p.angle);
        p.hinge.position.copy(p.pivot).addScaledVector(p.pull,smooth(p.age/.35)*.38);
        if(p.age>.50){p.state='falling';p.age=0;p.velocity.copy(p.normal).multiplyScalar(.15);p.velocity.y+=.045;p.spin.copy(p.axis).multiplyScalar(.8);detached++;}
      }else if(p.state==='falling'){
        p.velocity.y-=dt*2.8;p.hinge.position.addScaledVector(p.velocity,dt);
        const turn=new THREE.Quaternion().setFromAxisAngle(p.axis,dt*.7);p.hinge.quaternion.premultiply(turn);
        const center=p.center.clone().sub(p.pivot).applyQuaternion(p.hinge.quaternion).add(p.hinge.position);
        const floor=-1.18+(p.layer===0?.08:.04);
        if(center.y<floor){p.hinge.position.y+=floor-center.y;p.velocity.y=Math.abs(p.velocity.y)*.1;p.velocity.x*=.7;p.velocity.z*=.7;p.restTime+=dt;if(p.restTime>.28){p.state='resting';p.age=0}}
      }else if(p.state==='resting'&&p.age>4.5){p.state='removed';p.hinge.visible=false;}
    }
  }
  function getStats(){
    let triangles=core.core.geometry.index.count/3;
    for(const p of pieces)triangles+=(p.mesh.geometry.index?.count??p.mesh.geometry.getAttribute('position').count)/3;
    const areas=layers[0].map(c=>c.area),mean=areas.reduce((a,b)=>a+b,0)/areas.length;
    const sizeVariation=Math.sqrt(areas.reduce((a,b)=>a+(b-mean)**2,0)/areas.length)/mean;
    return {fracture:'irregular-voronoi',sizeSpread:Math.max(...areas)/Math.min(...areas),sizeVariation,fractureSides:fractureCells.map(c=>c.sides),kinkedBoundaryVertices:fractureCells.reduce((a,b)=>a+b.boundary.length,0),type:'shell',kind,shellPieces:pieces.length,peeledPieces:peeled,detachedPieces:detached,activeFragments:pieces.filter(p=>p.state==='hinging'||p.state==='falling').length,triangles,scale:group.scale.toArray(),geometry:'solid-curved-shell',layers:2};
  }
  function dispose(){if(disposed)return;disposed=true;for(const p of pieces)p.mesh.geometry.dispose();core.core.geometry.dispose();for(const m of Object.values(materials))m.dispose();texture.dispose();group.clear();}
  return {group,getPickables:()=>[...available().map(p=>p.mesh),core.core],press,drag,release(){core.release();lastPressed=null},update,getStats,dispose};
}
