import * as THREE from 'three';

function outline(width,height,topRadius,bottomRadius,cx=0,cy=0) {
  const points=[];
  [[1,1,topRadius],[-1,1,topRadius],[-1,-1,bottomRadius],[1,-1,bottomRadius]].forEach(([sx,sy,r],quarter)=>{
    for(let i=0;i<=12;i++) {
      const a=(quarter+i/12)*Math.PI/2;
      points.push(new THREE.Vector2(cx+sx*(width/2-r)+r*Math.cos(a),cy+sy*(height/2-r)+r*Math.sin(a)));
    }
  });
  return points;
}

function capWithPocket(group, outer, hole, z, depth, material, insideMaterial) {
  const shape=new THREE.Shape(outer);
  shape.holes.push(new THREE.Path(hole.slice().reverse()));
  const surface=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);
  const inward=depth>0;
  if(inward) {
    surface.material=material.clone();
    surface.material.side=THREE.BackSide;
  }
  surface.position.z=z;group.add(surface);
  const positions=[],indices=[],colors=[],n=hole.length;
  const center=hole.reduce((sum,p)=>sum.add(p),new THREE.Vector2()).divideScalar(n);
  const sections=[[1,0,1],[.993,.035,.99],[.973,.13,.95],[.955,.34,.91],[.931,.67,.85],[.9,.85,.81],[.85,.96,.77],[.77,1,.76],[.04,1,.76]];
  for(let row=0;row<sections.length;row++) {
    const [s,h,shade]=sections[row];
    hole.forEach((p,i)=>{
      positions.push(center.x+(p.x-center.x)*s,center.y+(p.y-center.y)*s,z+depth*h);
      colors.push(shade,shade,shade);
      if(row) {
        const a=(row-1)*n+i,b=(row-1)*n+(i+1)%n;
        indices.push(a,b,a+n,b,b+n,a+n);
      }
    });
  }
  const last=(sections.length-1)*n;
  for(let i=1;i<n-1;i++)indices.push(last,last+i,last+i+1);
  if(inward)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const wall=new THREE.Mesh(g,insideMaterial);group.add(wall);
}

function artwork(width,height,draw) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const ctx=c.getContext('2d');draw(ctx);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
}

function faceArtwork(ctx) {
  const ellipse=(x,y,rx,ry,angle,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();};
  ctx.fillStyle='#26282f';ctx.beginPath();ctx.moveTo(165,170);ctx.bezierCurveTo(167,85,233,36,319,40);ctx.bezierCurveTo(414,44,463,107,456,178);ctx.bezierCurveTo(450,236,383,259,299,252);ctx.bezierCurveTo(221,248,157,229,165,170);ctx.fill();
  ellipse(241,130,25,34,.2,'#fff8dd');ellipse(382,125,26,34,-.28,'#fff8dd');
  ellipse(246,129,11,15,.13,'#282b31');ellipse(376,126,11,15,-.15,'#282b31');
  ellipse(314,171,42,66,-.035,'#ee6754');ellipse(315,170,20,43,-.035,'#282b31');
  ctx.fillStyle='#aaa699';ctx.font='64px serif';ctx.textAlign='center';ctx.fillText('♪',88,169);ctx.fillText('♫',539,178);
}

export function buildInterior(base, lid, moldedHousing, round=false) {
  const circle=r=>Array.from({length:112},(_,i)=>new THREE.Vector2(r*Math.cos(i*Math.PI/56),r*Math.sin(i*Math.PI/56)));
  const standard=(color,roughness,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const tray=standard(0xeee6d2,.36), inside=standard(0xede2c8,.33);inside.vertexColors=true;
  const milk=standard(0xfffae9,.20,.04),ivory=standard(0xf9f2df,.26,.035),meshDark=standard(0x474948,.50),gold=standard(0xac925d,.3,.55);
  const lamp=new THREE.MeshBasicMaterial({color:0x70c9bd});
  const put=(group,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;};
  const sphere=new THREE.SphereGeometry(1,28,20);
  function oval(parent,mat,x,y,z,rx,ry,rz) {const m=put(parent,sphere,mat,x,y,z);m.scale.set(rx,ry,rz);return m;}
  const outerTray=round?circle(1.205-.068):outline(2.345-.136,2.872-.136,.45-.068,.62-.068);
  const sockets=round?outline(1.78,.99,.39,.26,0,.42):outline(1.89,1.10,.41,.27,0,.63);
  capWithPocket(base,outerTray,sockets,.11,-.378,tray,inside);
  const insideLid=round?circle(1.205-.063):outline(2.345-.126,2.872-.126,.45-.063,.62-.063);
  capWithPocket(lid,insideLid,round?outline(1.86,1.18,.42,.39,0,.28):outline(1.97,1.43,.38,.39,0,.46),.128,.188,tray,inside);
  const sealGeometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3((round?circle(1.10):outline(2.14,2.67,.349,.514)).map(p=>new THREE.Vector3(p.x,p.y,.121)),true,'centripetal'),160,.014,8,true);
  const seal=new THREE.Mesh(sealGeometry,standard(0xd9cfb8,.43));lid.add(seal);
  // Small alignment pads under the lid sit above the round end of the case.
  const pad=oval(lid,tray,0,round?-.83:-.96,.122,.225,.085,.024);
  for(const x of [-.088,0,.088])oval(lid,standard(0xc7bda6,.42),x,pad.position.y,.099,.014,.014,.007);
  const face=artwork(640,296,faceArtwork);
  put(base,new THREE.PlaneGeometry(round?1.65:2.0,round?.78:.94),face,0,round?-.65:-.73,.112);
  const marked=artwork(368,84,ctx=>{ctx.textAlign='center';ctx.fillStyle='#958e7c';ctx.font='600 54px Arial';ctx.fillText('MarTUBE',184,62);});
  const lamps=[];
  for(const side of [-1,1]) {
    const pod=new THREE.Group();pod.name=side<0?'left-earbud':'right-earbud';base.add(pod);
    if(round){pod.scale.set(.93,.91,1);pod.position.y=-.145;}
    const head=oval(pod,ivory,side*.535,.62,-.054,.332,.34,.202);head.rotation.z=-side*.31;
    const nozzle=oval(pod,milk,side*.725,.58,-.057,.189,.22,.144);nozzle.rotation.z=-side*.32;
    const vent=oval(pod,meshDark,side*.665,.625,.137,.066,.023,.008);
    vent.rotation.set(0,side*.28,side*.47);
    // The short stems sit on the inner ears of the mirrored sound chambers.
    const stem=put(pod,moldedHousing(.275,1.038,.139,.128,.115,.052),milk,side*.267,.455,.157);
    stem.rotation.z=-side*.04;
    const line=put(pod,new THREE.PlaneGeometry(.361,.081),marked,side*.267,.455,.228);line.rotation.z=side*Math.PI/2-side*.04;
    const mic=oval(pod,meshDark,side*.254,.042,.223,.014,.015,.006);mic.rotation.z=-side*.04;
    const topLamp=oval(pod,lamp,side*.279,.843,.227,.016,.016,.005);lamps.push(topLamp);
    oval(pod,gold,side*.268,-.053,.159,.032,.014,.035);
    const print=artwork(64,64,ctx=>{ctx.font='600 35px Arial';ctx.fillStyle='#b3a995';ctx.textAlign='center';ctx.fillText(side<0?'L':'R',32,46);});
    put(base,new THREE.PlaneGeometry(.145,.145),print,side*.672,round?-.233:-.071,.113);
  }
  return {setPowered(value){lamps.forEach(m=>{m.material.color.setHex(value?0x65c9b8:0x989b91);});}};
}
