import * as THREE from 'three';

const clamp=THREE.MathUtils.clamp;
const TAU=Math.PI*2;
const Z=new THREE.Vector3(0,0,1);
const seed=n=>{const f=Math.sin(n*127.13+41.79)*43758.5453;return f-Math.floor(f);};
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const PALETTES={
 bubble:['#ce7155','#f2b789','#ffe0ad'],
 urchin:['#31899c','#8bd8cc'],
};
function sites(count){return Array.from({length:count},(_,i)=>{const y=1-2*(i+.5)/count,phi=i*2.3999632297+(seed(i+21)-.5)*.12,r=Math.sqrt(1-y*y);return new THREE.Vector3(Math.cos(phi)*r,y,Math.sin(phi)*r);});}
function disposeTree(root){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)ms.add(m);});for(const g of gs)g.dispose();for(const m of ms)m.dispose();root.clear();}
function triangles(group){let n=0;group.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);});return n;}

function createBubbleModel(){
 const group=new THREE.Group();group.name='press-pop-silicone-bubbles';
 const count=74,dirs=sites(count),q=new THREE.Quaternion(),s=new THREE.Vector3(),matrix=new THREE.Matrix4();
 const bubbles=dirs.map((normal,i)=>({normal,radius:.132+seed(i+3)*.035,height:.13+seed(i+80)*.025,quaternion:new THREE.Quaternion().setFromUnitVectors(Z,normal),position:normal.clone().multiplyScalar(.816),state:'full',age:0,shake:0}));
 let poppedCount=0,lastPopped=-1,elapsed=0,lastDragPop=-1,disposed=false,geometryDirty=true;
 const capPoint=new THREE.Vector3(),capNormal=new THREE.Vector3(),tiltAxis=new THREE.Vector3(1,0,0),twist=new THREE.Quaternion();
 const palette=PALETTES.bubble.map(c=>new THREE.Color(c));
 const skinMaterial=new THREE.MeshPhysicalMaterial({color:palette[0],roughness:.40,clearcoat:.35,clearcoatRoughness:.3});
 const skinGeometry=new THREE.SphereGeometry(.84,52,32),skinPos=skinGeometry.attributes.position;
 // The base has real little wells. An inverted bubble membrane stays visible
 // inside its opening instead of disappearing into an opaque solid sphere.
 for(let i=0;i<skinPos.count;i++){
  const n=new THREE.Vector3().fromBufferAttribute(skinPos,i).normalize();let depth=0;
  for(const b of bubbles){const d=Math.acos(clamp(n.dot(b.normal),-1,1)),r=b.radius/.84*1.12;if(d<r)depth=Math.max(depth,.18*Math.pow(1-(d/r)**2,1.5));}
  skinPos.setXYZ(i,n.x*(.84-depth),n.y*(.84-depth),n.z*(.84-depth));
 }
 skinGeometry.computeVertexNormals();const skin=new THREE.Mesh(skinGeometry,skinMaterial);skin.name='bubble-well-body';group.add(skin);
 const capGeo=new THREE.SphereGeometry(1,18,5,0,TAU,0,Math.PI/2);capGeo.rotateX(Math.PI/2);
 const capMat=new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,roughness:.22,clearcoat:.85,clearcoatRoughness:.13,transmission:0,metalness:0,side:THREE.DoubleSide,envMapIntensity:.85});
 const baseCap=capGeo.attributes.position.array.slice(),capVertices=capGeo.attributes.position.count,capFaces=capGeo.index.count/3;
 const capPositions=new Float32Array(baseCap.length*count),capNormals=new Float32Array(baseCap.length*count),capColors=new Float32Array(baseCap.length*count),capIndices=[];
 for(let i=0;i<count;i++)for(const index of capGeo.index.array)capIndices.push(index+i*capVertices);
 const capMerged=new THREE.BufferGeometry();capMerged.setAttribute('position',new THREE.BufferAttribute(capPositions,3));capMerged.setAttribute('normal',new THREE.BufferAttribute(capNormals,3));capMerged.setAttribute('color',new THREE.BufferAttribute(capColors,3));capMerged.setIndex(capIndices);capGeo.dispose();
 const caps=new THREE.Mesh(capMerged,capMat);caps.name='silicone-bubble-membranes';caps.frustumCulled=false;
 caps.userData.bubbles=bubbles;caps.userData.capVertices=capVertices;caps.userData.capFaces=capFaces;
 const ringGeo=new THREE.TorusGeometry(1,.064,4,18),ringMat=new THREE.MeshPhysicalMaterial({color:palette[2],roughness:.34,clearcoat:.65,clearcoatRoughness:.2});
 const rims=new THREE.InstancedMesh(ringGeo,ringMat,count);rims.name='thick-silicone-bubble-rims';rims.instanceMatrix.setUsage(THREE.DynamicDrawUsage);rims.frustumCulled=false;
 group.add(caps,rims);let activePops=0,invertedMembranes=0;
 // Keep popped, concave membranes in the draw mesh, but out of the hit mesh.
 // The actual instance transform is still available to the engine's normal map.
 const raycast=caps.raycast.bind(caps);
 caps.raycast=function(raycaster,hits){const all=[];raycast(raycaster,all);for(const h of all)if(bubbles[Math.floor(h.faceIndex/capFaces)]?.state==='full')hits.push(h);};
 function recolor(){
  for(let i=0;i<count;i++){const c=palette[1].clone().lerp(palette[2],seed(i+23)*.55);if(bubbles[i].state!=='full')c.multiplyScalar(.76);for(let j=0;j<capVertices;j++)c.toArray(capColors,(i*capVertices+j)*3);}capMerged.attributes.color.needsUpdate=true;
 }
 function renderMatrices(){
  activePops=0;invertedMembranes=0;
  for(let i=0;i<count;i++){
   const b=bubbles[i];let depth=1,spread=1;
   if(b.state!=='full'){
    const t=smooth(b.age/.30);depth=1-1.65*t;spread=1+Math.sin(Math.min(1,b.age/.30)*Math.PI)*.04;
    if(b.age<.45)activePops++;if(depth<0)invertedMembranes++;
   }
   const jiggle=b.shake*Math.sin(elapsed*34+i)*.010;
   q.copy(b.quaternion);twist.setFromAxisAngle(tiltAxis,jiggle);q.multiply(twist);
   // Deform actual membrane vertices. A negative InstancedMesh scale would
   // reverse its faces and produce dark broken-looking artifacts inside wells.
   for(let j=0;j<capVertices;j++){
    const k=j*3,x=baseCap[k],y=baseCap[k+1],z=baseCap[k+2];
    capPoint.set(x*b.radius*spread,y*b.radius*spread,z*b.height*depth).applyQuaternion(q).add(b.position);
    capNormal.set(x*b.height*depth/(b.radius*spread),y*b.height*depth/(b.radius*spread),Math.max(.0001,z)).normalize().applyQuaternion(q);
    capPoint.toArray(capPositions,(i*capVertices+j)*3);capNormal.toArray(capNormals,(i*capVertices+j)*3);
   }
   s.setScalar(b.radius);matrix.compose(b.position,b.quaternion,s);rims.setMatrixAt(i,matrix);
  }
  capMerged.attributes.position.needsUpdate=true;capMerged.attributes.normal.needsUpdate=true;capMerged.computeBoundingSphere();rims.instanceMatrix.needsUpdate=true;geometryDirty=false;
 }
 function pick(c){
  if(c.mesh===caps&&Number.isInteger(c.faceIndex)){const i=Math.floor(c.faceIndex/capFaces);if(bubbles[i]?.state==='full')return i;}
  const n=c.point.clone().addScaledVector(c.delta??new THREE.Vector3(),.8).normalize();let best=-1,cosine=Math.cos(.27);
  for(let i=0;i<count;i++){const b=bubbles[i],d=b.normal.dot(n);if(b.state==='full'&&d>cosine){cosine=d;best=i;}}
  return best;
 }
 function pop(c){const i=pick(c);if(i<0)return false;const b=bubbles[i];b.state='popping';b.age=0;poppedCount++;lastPopped=i;geometryDirty=true;
  for(let k=0;k<count;k++){const d=b.normal.dot(bubbles[k].normal);if(d>.80)bubbles[k].shake=Math.max(bubbles[k].shake,(d-.80)/.20);}
  const col=palette[1].clone().lerp(palette[2],seed(i+23)*.55).multiplyScalar(.76);for(let j=0;j<capVertices;j++)col.toArray(capColors,(i*capVertices+j)*3);capMerged.attributes.color.needsUpdate=true;return true;
 }
 recolor();renderMatrices();
 return {
  group,getPickables:()=>[caps,skin],
  press(c){const popped=pop(c);return {sound:popped?'pop':'squish',energy:popped?.92:.25,status:popped?'啵！这颗小泡泡陷进去了':'换一颗鼓鼓的泡泡，再戳一下'};},
  drag(c){if(elapsed-lastDragPop>.11&&pop(c)){lastDragPop=elapsed;return {sound:'pop',energy:.8,status:'啵！这颗小泡泡陷进去了'};}},
  release(){},
  update(dt,time){if(disposed)return;dt=clamp(Number.isFinite(dt)?dt:0,0,.04);elapsed+=dt;let moving=false;for(const b of bubbles){if(b.state==='popping'){b.age+=dt;moving=true;if(b.age>.45)b.state='popped';}if(b.shake>.0001){b.shake*=Math.exp(-dt*5);moving=true;}}if(moving||geometryDirty)renderMatrices();},

  getStats(){return {type:'bubble',bubbleCount:count,poppedCount,activePops,invertedMembranes,lastPopped,triangles:triangles(group),geometry:'inverting-hemisphere-membranes',scale:group.scale.toArray()};},
  dispose(){disposed=true;disposeTree(group);},
 };
}

// A compact pressure field shared by both the skin and every spine socket.
// Sliding a finger shears the dimple sideways, while the rim takes some of
// the displaced volume. The far side of the ball stays exactly at rest.
function createUrchinSkin() {
  const center = new THREE.Vector3(0, 0, 1);
  const targetCenter = center.clone();
  const centerRotation = new THREE.Quaternion(), rotationStep = new THREE.Quaternion();
  const shear = new THREE.Vector3();
  const shearVelocity = new THREE.Vector3();
  const targetShear = new THREE.Vector3();
  const tug = new THREE.Vector3(), targetTug = new THREE.Vector3();
  const push = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const slope = new THREE.Vector3();
  let depth = 0, targetDepth = 0, velocity = 0;

  function setContact(normal, delta, pressure, firstTouch) {
    if (depth < .004) center.copy(normal);
    targetCenter.copy(normal);
    const outward = delta.dot(normal);
    // Near the silhouette a pull travels along the surface normal; at the
    // front a sideways stroke draws a tuft towards the edge of the display.
    const pull = smooth((delta.length() - .13) / .57) * clamp(.7 + outward, 0, 1);
    targetDepth = (.24 + .12 * pressure) * (1 - pull) - .33 * pull;
    targetShear.copy(delta).addScaledVector(normal, -outward).multiplyScalar(.68 + pull * .24).clampLength(0, .56);
    targetTug.copy(delta).clampLength(0, .84).multiplyScalar(pull);
    // The first frame of a short tap must still leave a visible indentation.
    if (firstTouch) velocity = Math.max(velocity, 2.15);
  }

  function advance(dt, held) {
    if (center.distanceToSquared(targetCenter) > 1e-9) {
      centerRotation.setFromUnitVectors(center, targetCenter);
      rotationStep.identity().slerp(centerRotation, -Math.expm1(-dt * 18));
      center.applyQuaternion(rotationStep).normalize();
    }
    const stiffness = held ? 155 : 48;
    const damping = held ? 19 : 8.9;
    velocity += ((targetDepth - depth) * stiffness - velocity * damping) * dt;
    depth += velocity * dt;
    shearVelocity.addScaledVector(targetShear, stiffness * dt)
      .addScaledVector(shear, -stiffness * dt).multiplyScalar(Math.exp(-damping * dt));
    shear.addScaledVector(shearVelocity, dt);
    tug.lerp(targetTug, -Math.expm1(-dt * (held ? 15 : 8)));
    push.copy(shear).addScaledVector(center, -depth);
  }

  function sample(n, radius, position, normal) {
    const span = .55;
    const dot = center.dot(n);
    const t = (1 - dot) / span;
    position.copy(n).multiplyScalar(radius);
    normal.copy(n);
    if (t >= 1) return;
    const a = 1 - t;
    const weight = a * a * a;
    const bulge = 2.6 * depth * t * t * a * a;
    position.addScaledVector(n, bulge).addScaledVector(push, weight);

    // Differentiate the displaced spherical surface along its tangents, so
    // every socket follows the tilt of the material beneath it as it folds.
    tangent.copy(center).addScaledVector(n, -dot);
    slope.copy(n).multiplyScalar(5.2 * depth * t * a * (1 - 2 * t) / span)
      .addScaledVector(push, -3 * a * a / span);
    normal.multiplyScalar(radius + bulge - tangent.dot(slope))
      .addScaledVector(tangent, n.dot(slope)).normalize();
  }

  return {
    setContact, advance, sample,
    release() { targetDepth = 0; targetShear.set(0, 0, 0); targetTug.set(0, 0, 0); },
    get tug() { return tug; },
    get center() { return center; },
    get depth() { return depth; },
    get shear() { return shear.length(); },
    get moving() {
      return Math.abs(depth - targetDepth) + Math.abs(velocity) > .0001 ||
        shear.distanceToSquared(targetShear) + shearVelocity.lengthSq() > 1e-8 ||
        tug.distanceToSquared(targetTug) > 1e-8;
    }
  };
}

function createUrchinModel() {
  const group = new THREE.Group();
  group.name = 'bendable-silicone-urchin';
  const coreRadius = .715;
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTES.urchin[0], roughness: .52, clearcoat: .16, clearcoatRoughness: .36
  });
  const coreGeometry = new THREE.SphereGeometry(coreRadius, 44, 28);
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  core.name = 'soft-urchin-core';
  group.add(core);
  const corePositions = coreGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const coreNormals = coreGeometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const restNormals = coreNormals.clone();
  const skin = createUrchinSkin();

  const sides = 10;
  const rings = [0, .14, .28, .42, .56, .70, .80, .865, .93, .975, 1];
  const stride = sides + 1;
  const verticesPerSpine = rings.length * stride + 1;
  const circle = Array.from({length: stride}, (_, j) => {
    const theta = j * TAU / sides;
    return [Math.cos(theta), Math.sin(theta)];
  });
  const spines = sites(112).map((n, i) => {
    const helper = Math.abs(n.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(helper, n).normalize();
    return {
      n, u, v: new THREE.Vector3().crossVectors(n, u),
      length: .30 + seed(i + 19) * .145, width: .065 + seed(i + 55) * .015,
      restX: (seed(i + 91) - .5) * .42, restY: (seed(i + 18) - .5) * .22,
      x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
      delay: .045 + seed(i + 31) * .18, start: i * verticesPerSpine
    };
  });

  const indices = [];
  const faceToSpine = [];
  for (const [i, sp] of spines.entries()) {
    for (let k = 0; k < rings.length - 1; k++) {
      for (let j = 0; j < sides; j++) {
        const a = sp.start + k * stride + j, b = a + stride;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
        faceToSpine.push(i, i);
      }
    }
    for (let j = 0; j < sides; j++) {
      indices.push(sp.start + verticesPerSpine - 1, sp.start + j + 1, sp.start + j);
      faceToSpine.push(i);
    }
  }

  const geometry = new THREE.BufferGeometry();
  const coords = spines.length * verticesPerSpine * 3;
  const positions = new THREE.BufferAttribute(new Float32Array(coords), 3).setUsage(THREE.DynamicDrawUsage);
  const normals = positions.clone().setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.Float32BufferAttribute(new Float32Array(coords), 3);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('color', colors);
  geometry.setIndex(indices);
  geometry.userData.ringStride = stride;
  // Includes the full travel of the skin and bent tips for pointer raycasts.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.45);
  coreGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.25);
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: .45, clearcoat: .28, clearcoatRoughness: .32
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'soft-silicone-spines';
  mesh.userData.spineForFace = faceToSpine;
  group.add(mesh);

  let disposed = false, active = false, dirty = true, releaseAge = 0;
  const n = new THREE.Vector3(), base = new THREE.Vector3(), surfaceNormal = new THREE.Vector3();
  const tilt = new THREE.Quaternion(), bend = new THREE.Vector3(), ringU = new THREE.Vector3();
  const ringV = new THREE.Vector3(), centerline = new THREE.Vector3(), axis = new THREE.Vector3();
  const radial = new THREE.Vector3(), vertex = new THREE.Vector3(), wallNormal = new THREE.Vector3();

  function writeGeometry() {
    for (let i = 0; i < corePositions.count; i++) {
      n.fromBufferAttribute(restNormals, i);
      skin.sample(n, coreRadius, base, surfaceNormal);
      corePositions.setXYZ(i, base.x, base.y, base.z);
      coreNormals.setXYZ(i, surfaceNormal.x, surfaceNormal.y, surfaceNormal.z);
    }
    corePositions.needsUpdate = true;
    coreNormals.needsUpdate = true;

    const extension = skin.tug.length();
    for (const sp of spines) {
      const weight = Math.exp((sp.n.dot(skin.center) - 1) / .052);
      const stretch = weight * extension;
      const length = sp.length * (1 + stretch * .6);
      const width = sp.width / Math.sqrt(1 + stretch);
      skin.sample(sp.n, coreRadius, base, surfaceNormal);
      base.addScaledVector(surfaceNormal, -.020);
      tilt.setFromUnitVectors(sp.n, surfaceNormal);
      const bx = sp.restX + sp.x, by = sp.restY + sp.y;
      const angle = Math.hypot(bx, by);
      if (angle > 1e-5) bend.copy(sp.u).multiplyScalar(bx / angle).addScaledVector(sp.v, by / angle);
      else bend.copy(sp.u);
      bend.applyQuaternion(tilt);
      ringV.crossVectors(surfaceNormal, bend);
      for (const [k, t] of rings.entries()) {
        const sin = Math.sin(angle * t), cos = Math.cos(angle * t);
        centerline.copy(base);
        if (angle > 1e-5) centerline.addScaledVector(surfaceNormal, length * sin / angle)
          .addScaledVector(bend, length * (1 - cos) / angle);
        else centerline.addScaledVector(surfaceNormal, length * t);
        ringU.copy(bend).multiplyScalar(cos).addScaledVector(surfaceNormal, -sin);
        axis.copy(surfaceNormal).multiplyScalar(cos).addScaledVector(bend, sin);
        if (stretch > .0001) {
          centerline.addScaledVector(skin.tug, weight * .52 * t * t);
          axis.addScaledVector(skin.tug, weight * 1.04 * t / length).normalize();
          ringU.addScaledVector(axis, -ringU.dot(axis)).normalize();
          ringV.crossVectors(axis, ringU);
        }

        // A gently tapered flexible stem with a hemispherical, blunted end.
        const capT = clamp((t - .80) / .20, 0, 1);
        const cap = Math.sqrt(Math.max(0, 1 - capT * capT));
        const stem = 1 - .30 * Math.min(t, .80);
        const radius = width * stem * cap;
        const radiusSlope = t <= .80 ? -.30 * width / length :
          -width * stem * capT / (.20 * Math.max(.0001, cap) * length);
        for (let j = 0; j < stride; j++) {
          const [x, y] = circle[j];
          radial.copy(ringU).multiplyScalar(x).addScaledVector(ringV, y);
          vertex.copy(centerline).addScaledVector(radial, radius);
          // Analytic normals span rings and the closing seam without another
          // traversal of every triangle while dragging on a small display.
          wallNormal.copy(radial).multiplyScalar(1 - radius * angle * x / length)
            .addScaledVector(axis, -radiusSlope).normalize();
          const index = sp.start + k * stride + j;
          positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
          normals.setXYZ(index, wallNormal.x, wallNormal.y, wallNormal.z);
        }
      }
      const capIndex = sp.start + verticesPerSpine - 1;
      positions.setXYZ(capIndex, base.x, base.y, base.z);
      normals.setXYZ(capIndex, -surfaceNormal.x, -surfaceNormal.y, -surfaceNormal.z);
    }
    positions.needsUpdate = true;
    normals.needsUpdate = true;
    dirty = false;
  }

  function touch(contact) {
    const firstTouch = !active;
    active = true;
    releaseAge = 0;
    const n = contact.point.clone().normalize();
    if (contact.mesh === mesh && Number.isInteger(contact.faceIndex)) {
      const hitSpine = spines[faceToSpine[contact.faceIndex]];
      if (hitSpine) n.copy(hitSpine.n);
    }
    const drag = contact.delta ?? new THREE.Vector3();
    const tangentDrag = drag.clone().addScaledVector(n, -drag.dot(n));
    const dragAmount = tangentDrag.length();
    const pressure = clamp(contact.pressure ?? .65, 0, 1);
    skin.setContact(n, drag, pressure, firstTouch);

    const direction = new THREE.Vector3();
    for (const sp of spines) {
      const w = Math.exp(-(1 - sp.n.dot(n)) / .115);
      if (dragAmount > .025) direction.copy(tangentDrag);
      else {
        direction.copy(sp.n).sub(n);
        if (direction.lengthSq() < .025) direction.set(.24, -.85, .15);
      }
      direction.addScaledVector(sp.n, -direction.dot(sp.n));
      if (direction.lengthSq() < .00001) direction.copy(sp.u);
      direction.normalize();
      const angle = (1.4 + .30 * pressure + Math.min(.32, dragAmount * .7)) * w;
      sp.tx = direction.dot(sp.u) * angle;
      sp.ty = direction.dot(sp.v) * angle;
      if (firstTouch) {
        sp.vx += sp.tx * 4.2;
        sp.vy += sp.ty * 4.2;
      }
    }
    dirty = true;
  }

  function recolor() {
    const [root, tip] = PALETTES.urchin.map(c => new THREE.Color(c));
    coreMaterial.color.copy(root);
    const c = new THREE.Color();
    for (const sp of spines) {
      for (const [k, t] of rings.entries()) {
        c.copy(root).lerp(tip, .08 + .89 * t);
        for (let j = 0; j < stride; j++) colors.setXYZ(sp.start + k * stride + j, c.r, c.g, c.b);
      }
      colors.setXYZ(sp.start + verticesPerSpine - 1, root.r, root.g, root.b);
    }
    colors.needsUpdate = true;
  }

  recolor();
  writeGeometry();
  let settled = true;
  return {
    group, getPickables: () => [mesh, core],
    press(contact) { touch(contact); return {sound:'knead', status:'拉动一撮软刺，松开让它缩回去'}; },
    drag: touch,
    release() {
      if (!active) return;
      dirty = true; active = false; releaseAge = 0; skin.release();
    },
    update(dt) {
      if (disposed || (settled && !dirty)) return;
      dt = clamp(Number.isFinite(dt) ? dt : 0, 0, .04);
      if (!active) releaseAge += dt;
      const steps = Math.max(1, Math.ceil(dt / .009)), step = dt / steps;
      for (let i = 0; i < steps; i++) skin.advance(step, active);
      let moving = skin.moving;
      for (const sp of spines) {
        const follow = active || releaseAge < sp.delay;
        const tx = follow ? sp.tx : 0, ty = follow ? sp.ty : 0;
        const stiffness = follow ? 120 : 47, damping = follow ? 14.4 : 8.7;
        for (let i = 0; i < steps; i++) {
          sp.vx += ((tx - sp.x) * stiffness - sp.vx * damping) * step;
          sp.vy += ((ty - sp.y) * stiffness - sp.vy * damping) * step;
          sp.x += sp.vx * step;
          sp.y += sp.vy * step;
        }
        if (Math.abs(tx - sp.x) + Math.abs(ty - sp.y) + Math.abs(sp.vx) + Math.abs(sp.vy) > .0001) moving = true;
      }
      settled = !moving;
      writeGeometry();
    },

    getStats() {
      let bentSpines = 0, maxBend = 0;
      for (const sp of spines) {
        const b = Math.hypot(sp.x, sp.y);
        if (b > .08) bentSpines++;
        maxBend = Math.max(maxBend, b);
      }
      return {type:'urchin', spines:spines.length, bentSpines, maxBend,
        coreDent:skin.depth, coreShear:skin.shear, tuftPull:skin.tug.length(), vertices:positions.count,
        triangles:triangles(group), geometry:'curved-spring-silicone-spines', scale:group.scale.toArray()};
    },
    dispose() { disposed = true; disposeTree(group); }
  };
}

export function createTactileModel(kind){
 if(kind==='bubble')return createBubbleModel();
 if(kind==='urchin')return createUrchinModel();
 throw new Error(`Unknown tactile model: ${kind}`);
}
