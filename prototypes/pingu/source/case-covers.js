import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const TAU=Math.PI*2;
const segments=180;
const bareRadius=1.205;
const angleBetween=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// Each sample is a cross-section through the silicone. The petals meet in broad
// rounded valleys, while the apple has two shoulders and a shallow stem dimple.
function crossSection(type,angle) {
  const x=Math.cos(angle),y=Math.sin(angle);
  if(type==='apple') {
    const p=2.95;
    const r=Math.pow(Math.pow(Math.abs(x)/1.52,p)+Math.pow(Math.abs(y)/1.43,p),-1/p);
    const crown=Math.exp(-Math.pow(angleBetween(angle,Math.PI/2)/.23,2));
    const foot=Math.exp(-Math.pow(angleBetween(angle,-Math.PI/2)/.32,2));
    return {r:r*(1+.032*y)-.107*crown-.055*foot, fullness:.230};
  }
  const phase=Math.abs(angleBetween((angle-Math.PI)*5,0))/5;
  // Distance to the outside of the nearest of five plump overlapping petals.
  const d=.976, bulb=.747;
  const lobe=d*Math.cos(phase)+Math.sqrt(bulb*bulb-Math.pow(d*Math.sin(phase),2));
  const groove=Math.pow((1-Math.cos(phase*5))*.5,3);
  return {r:lobe+.032*groove,fullness:.345-.218*groove};
}

function ringMesh(rows,mat,point,omit) {
  const positions=[],indices=[];
  for(let j=0;j<rows;j++)for(let i=0;i<segments;i++) {
    positions.push(...point(j,i*TAU/segments));
    if(j>0&&!omit?.(j-1,(i+.5)*TAU/segments)){
      const a=(j-1)*segments+i,b=(j-1)*segments+(i+1)%segments;
      indices.push(a,b,a+segments,b,b+segments,a+segments);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  return new THREE.Mesh(g,mat);
}

function leafMesh(mat) {
  // A pair of domed blade surfaces close along the rolled edge and at both tips.
  const pos=[],idx=[],colors=[],longitudinal=36,around=32;
  for(let i=0;i<=longitudinal;i++) {
    const u=i/longitudinal,bulge=Math.sin(Math.PI*u)**.73;
    for(let j=0;j<around;j++) {
      const a=j*TAU/around,v=Math.cos(a),w=Math.sin(a);
      const width=.264*bulge;
      const cx=-.13-.75*u,cy=1.319+.535*u+.10*Math.sin(Math.PI*u),cz=.255+.065*Math.sin(Math.PI*u)-.09*u;
      const midrib=Math.exp(-56*v*v)*Math.max(0,w)*bulge;
      pos.push(cx+width*v*.60,cy+width*v*.80,cz+.119*w*bulge-.031*midrib);
      const shade=.89+.11*v-.19*midrib;
      colors.push(shade,shade,shade);
      if(i){const p=(i-1)*around+j,q=(i-1)*around+(j+1)%around;idx.push(p,p+around,q,q,p+around,q+around);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,mat);
}

function opening(angle) {
  if(Math.abs(angleBetween(angle,-Math.PI/2))<.183)return 'usb';
  if(Math.abs(angleBetween(angle,Math.PI-.095))<.317)return 'sim';
  return null;
}

// Join each side cutout to the bare chassis so the holes have a visible throat.
function mouthHeight(a,row,edges){
  const clearance=Math.min(...edges.map(edge=>Math.abs(angleBetween(a,edge))))*1.45;
  const radius=.067;
  const inset=radius-Math.sqrt(radius*radius-Math.pow(Math.max(0,radius-clearance),2));
  return row===0?-.287+inset:-.083-inset;
}

function tunnel(cells,outer,material,edges) {
  const p=[],ix=[];
  function face(a,b,c,d){const i=p.length/3;p.push(...a,...b,...c,...d);ix.push(i,i+1,i+2,i,i+2,i+3);}
  function vertex(a,r,z){return [Math.cos(a)*r,Math.sin(a)*r,z];}
  for(let k=0;k<cells.length;k++) {
    const i=cells[k],a=i*TAU/segments,b=(i+1)*TAU/segments;
    for(const row of [0,1]){
      const za=mouthHeight(a,row,edges),zb=mouthHeight(b,row,edges);
      face(vertex(a,outer(a),za),vertex(b,outer(b),zb),vertex(b,bareRadius+.001,zb),vertex(a,bareRadius+.001,za));
    }
    for(const edge of [k===0?a:null,k===cells.length-1?b:null])if(edge!==null){
      const lo=mouthHeight(edge,0,edges),hi=mouthHeight(edge,1,edges);
      face(vertex(edge,outer(edge),lo),vertex(edge,outer(edge),hi),vertex(edge,bareRadius+.001,hi),vertex(edge,bareRadius+.001,lo));
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return new THREE.Mesh(g,material);
}

export function makeCover(type,img,moldedHousing,invalidate) {
  const isApple=type==='apple';
  const bodyColor=isApple?0xbe262d:0xf3ba38;
  const silicone=new THREE.MeshStandardMaterial({color:bodyColor,roughness:isApple?.43:.52,metalness:.015});
  const sideRubber=silicone.clone();sideRubber.side=THREE.DoubleSide;
  const cutRubber=new THREE.MeshStandardMaterial({color:isApple?0x932026:0xce8d31,roughness:.64,side:THREE.DoubleSide});
  const lid=new THREE.Group(),base=new THREE.Group();
  const xy=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
  const rimHole=.944;
  // Front annulus is sampled outside to inside so its normals face the glass side.
  const crown=ringMesh(24,silicone,(j,a)=>{
    const {r,fullness}=crossSection(type,a),u=1-j/23, t=(1-Math.cos(Math.PI*u))*.5;
    const radius=THREE.MathUtils.lerp(rimHole,r,t);
    const z=THREE.MathUtils.lerp(.486,.302,t)+fullness*Math.sin(Math.PI*u);
    return xy(a,radius,z);
  });lid.add(crown);
  const upperProfile=[[rimHole,.476],[rimHole,.486]];
  lid.add(ringMesh(upperProfile.length,sideRubber,(j,a)=>xy(a,...upperProfile[j])));
  const lidEdge=[[bareRadius-.03,.133],[null,.133],[null,.145],[null,.17],[null,.302]];
  const lidOffsets=[0,-.042,-.015,-.003,0];
  lid.add(ringMesh(lidEdge.length,sideRubber,(j,a)=>xy(a,lidEdge[j][0]??crossSection(type,a).r+lidOffsets[j],lidEdge[j][1])));
  if(isApple) {
    const green=new THREE.MeshStandardMaterial({color:0x54852b,roughness:.54,vertexColors:true,side:THREE.DoubleSide});
    lid.add(leafMesh(green));

  }
  function baseOuter(a){
    const r=crossSection(type,a).r,hingeClearance=Math.exp(-Math.pow(angleBetween(a,Math.PI/2)/.40,4));
    return THREE.MathUtils.lerp(r,bareRadius+.014,hingeClearance);
  }
  // Closed back, poured side wall and an open rim hugging the lower half of the case.
  const lowerProfile=[[.001,-.651],[.52,-.646],[.78,-.616],[.916,-.565],[.963,-.493],[.993,-.392],[1,-.314],[1,-.053],[1,.057],[.994,.089],[.971,.104]];
  const mouths=['usb','sim'].map(port=>{
    const cells=[];for(let i=0;i<segments;i++)if(opening((i+.5)*TAU/segments)===port)cells.push(i);
    return cells;
  });
  const edges=mouths.flatMap(cells=>[cells[0]*TAU/segments,(cells[cells.length-1]+1)*TAU/segments]);
  const baseShell=ringMesh(lowerProfile.length,sideRubber,(j,a)=>{
    const z=j===6||j===7?mouthHeight(a,j-6,edges):lowerProfile[j][1];
    return xy(a,baseOuter(a)*lowerProfile[j][0],z);
  },(row,a)=>row===6&&Boolean(opening(a)));
  base.add(baseShell);
  const rearCap=new THREE.Mesh(new THREE.CircleGeometry(.012,12),sideRubber);rearCap.position.z=-.65;base.add(rearCap);
  base.add(ringMesh(2,sideRubber,(j,a)=>xy(a,j?bareRadius-.030:baseOuter(a)*.971,.104)));
  for(const cells of mouths)base.add(tunnel(cells,baseOuter,cutRubber,edges));
  const a=.32, buttonR=baseOuter(a)+.023;
  const key=new THREE.Mesh(moldedHousing(.18,.30,.086,.088,.088,.028),new THREE.MeshStandardMaterial({color:isApple?0xde5745:0xda8629,roughness:.38}));
  key.rotation.set(0,Math.PI/2,0);key.rotateOnWorldAxis(new THREE.Vector3(0,0,1),a);
  key.position.set(Math.cos(a)*buttonR,Math.sin(a)*buttonR,-.165);key.userData.action='power';base.add(key);
  let alive=true;
  function applyInk(){
    if(!alive)return;
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=isApple?'#fff0cc':'#45362c';ctx.fillRect(0,0,c.width,c.height);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    // Project the actual wordmark directly onto the curved silicone surface, in local space.
    const pos=isApple?new THREE.Vector3(0,1.17,.65):new THREE.Vector3(-1.38,0,.61),size=isApple?.57:.53;
    const localCrown=new THREE.Mesh(crown.geometry,crown.material);
    const decalGeo=new DecalGeometry(localCrown,pos,new THREE.Euler(0,0,isApple?0:Math.PI/2),new THREE.Vector3(size,size/img.naturalWidth*img.naturalHeight,.65));
    const print=new THREE.Mesh(decalGeo,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2}));
    lid.add(print);invalidate();
  }
  if(img.complete&&img.naturalWidth)applyInk();
  else img.addEventListener('load',applyInk,{once:true});
  return {lid,base,key,stop(){alive=false;img.removeEventListener('load',applyInk);}};
}
