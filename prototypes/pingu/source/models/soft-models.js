import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
const starCount = 64;
const restPause = .30;
const recoveryTime = 1.35;

function seeded(n) {
  return THREE.MathUtils.euclideanModulo(Math.sin(n * 127.1 + 19.4) * 43758.5453, 1);
}

export function createSoftModel(kind) {
  if (kind !== 'galaxy') throw new Error('Unknown soft model: ' + kind);
  const group = new THREE.Group();
  group.name = 'galaxy-real-soft-model';
  const geometry = new THREE.SphereGeometry(1, 64, 40);
  const positions = geometry.attributes.position;
  const direction = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    direction.fromBufferAttribute(positions, i);
    const theta = Math.acos(clamp(direction.y, -1, 1));
    const phi = Math.atan2(direction.z, direction.x);
    direction.multiplyScalar(1 + .018 * Math.sin(phi * 4 + theta * 7) * Math.sin(theta));
    positions.setXYZ(i, direction.x, direction.y, direction.z);
  }
  geometry.computeVertexNormals();
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.75);
  const rest = positions.array.slice();
  const colors = new THREE.Float32BufferAttribute(new Float32Array(rest.length), 3);
  geometry.setAttribute('color', colors);
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors:true, roughness:.19, metalness:.08, clearcoat:1, clearcoatRoughness:.13, envMapIntensity:1
  });
  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);

  const violet = new THREE.Color('#292178'), lilac = new THREE.Color('#be69df');
  const color = new THREE.Color();
  function colorSwirls(time) {
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i], y = rest[i+1], z = rest[i+2];
      const swirl = Math.sin(x*4 + Math.sin(y*5 + time*.23) + z*3) * Math.sin(y*3 - z*4 + time*.17);
      color.copy(violet).lerp(lilac, clamp((swirl+.45)*.75, 0, 1)).toArray(colors.array,i);
    }
    colors.needsUpdate = true;
  }

  const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.014),
    new THREE.MeshStandardMaterial({color:'#fff0cc',emissive:'#8c6a5a',emissiveIntensity:.25,metalness:.4,roughness:.22}), starCount);
  stars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  stars.frustumCulled = false;
  group.add(stars);
  // Bind each fleck to a skin vertex. The entire drawn-out or compressed
  // region, including its stars, must hold its shape after the finger lifts.
  const anchors = Array.from({length:starCount}, (_, i) => {
    const y = 1 - 2 * (i + .5) / starCount, phi = i * 2.3999632297;
    const u = Math.sqrt(1-y*y), x = Math.cos(phi)*u, z = Math.sin(phi)*u;
    let nearest = 0, distance = Infinity;
    for (let j=0; j<rest.length; j+=3) {
      const d = (rest[j]-x)**2 + (rest[j+1]-y)**2 + (rest[j+2]-z)**2;
      if (d < distance) { distance=d; nearest=j/3; }
    }
    return nearest;
  });
  const starPosition = new THREE.Vector3(), scale = new THREE.Vector3();
  const q = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  function updateStars(time) {
    for (const [i, anchor] of anchors.entries()) {
      starPosition.fromBufferAttribute(positions, anchor);
      direction.fromBufferAttribute(geometry.attributes.normal,anchor);
      starPosition.addScaledVector(direction,.006);
      scale.setScalar((.55+seeded(i+5)*.8) * (.85+.15*Math.sin(time*1.7+i)));
      matrix.compose(starPosition,q,scale);
      stars.setMatrixAt(i,matrix);
    }
    stars.instanceMatrix.needsUpdate=true;
  }

  const point = new THREE.Vector3(), normal = new THREE.Vector3(), pull = new THREE.Vector3();
  let active = false, worked = false, releaseAge = 0, colorClock = 0;
  let changed = 0, maxDisplacement = 0, settled = true;
  function contact(c) {
    point.copy(c.point);
    normal.copy(c.normal ?? c.point).normalize();
    pull.copy(c.delta ?? new THREE.Vector3()).multiplyScalar(.86).addScaledVector(normal, -.42);
    if (!active) worked = false;
    active=true; settled=false;
  }

  function deform(dt) {
    if (settled) return;
    // A short yield plateau followed by viscous, monotone recovery. Only
    // material being worked follows quickly; an earlier dent elsewhere lingers.
    if (!active) {
      releaseAge += dt;
      if (releaseAge <= restPause) return;
    }
    const relax = -Math.expm1(-dt / recoveryTime);
    const work = -Math.expm1(-dt * 15);
    maxDisplacement = 0;
    changed = 0;
    for (let i = 0; i < rest.length; i += 3) {
      const x=rest[i], y=rest[i+1], z=rest[i+2];
      const r2=(x-point.x)**2+(y-point.y)**2+(z-point.z)**2;
      const w = active ? Math.exp(-r2/.25) : 0;
      const bulge = active ? .028*Math.exp(-r2/.59) : 0;
      const rate = relax + (work-relax)*Math.min(1, 5*w);
      const px = positions.array[i], py = positions.array[i+1], pz = positions.array[i+2];
      const dx = (px-x)*(1-rate) + (w*pull.x + x*bulge)*rate;
      const dy = (py-y)*(1-rate) + (w*pull.y + y*bulge)*rate;
      const dz = (pz-z)*(1-rate) + (w*pull.z + z*bulge)*rate;
      positions.setXYZ(i/3, x+dx,y+dy,z+dz);
      const d = Math.hypot(dx,dy,dz);
      if (d > .002) changed++;
      maxDisplacement = Math.max(maxDisplacement,d);
    }
    worked = true;
    if (!active && maxDisplacement < .001) {
      positions.array.set(rest);
      settled = true;
      maxDisplacement = 0;
    }
    positions.needsUpdate=true;
    geometry.computeVertexNormals();
  }

  colorSwirls(0);
  updateStars(0);
  return {
    group, getPickables:() => [mesh],
    press(c) { contact(c); return {sound:'knead',status:'揉出一道星痕，看软泥慢慢回流'}; },
    drag:contact,
    release() {
      if (!active) return;
      if (!worked) deform(1/60);
      active = false; releaseAge = 0;
    },
    update(dt,time) {
      deform(clamp(dt,0,.04));
      updateStars(time);
      if ((colorClock+=dt) > .065) { colorClock=0; colorSwirls(time); }
    },
    getStats:() => ({type:'galaxy',vertices:positions.count,deformedVertices:changed,maxDisplacement,stars:starCount}),
    dispose() {
      geometry.dispose(); material.dispose(); stars.dispose();
      stars.geometry.dispose(); stars.material.dispose(); group.clear();
    }
  };
}
