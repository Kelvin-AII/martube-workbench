import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const pitch = .53;
const quarter = Math.PI / 2;
const dragThreshold = .095;
const axes = ['x', 'y', 'z'];
const colors = ['#f47659', '#ffcb59', '#54b9ba', '#88a7de', '#ae8bd1', '#94c696'];

function majorAxis(v) {
  return axes.reduce((largest, key) => Math.abs(v[key]) > Math.abs(v[largest]) ? key : largest, 'x');
}

function makeBrickGeometry() {
  const box = new RoundedBoxGeometry(.519, .519, .519, 2, .048);
  // A rounded stud is visible on top and becomes exposed as its neighbour is lifted out.
  const profile = [[.129,.251],[.129,.280],[.125,.291],[.115,.297],[0,.297]];
  const stud = new THREE.LatheGeometry(profile.map(([x,y]) => new THREE.Vector2(x,y)), 20);
  const studFaces = stud.toNonIndexed();
  const merged = mergeGeometries([box, studFaces]);
  box.dispose();
  stud.dispose();
  studFaces.dispose();
  return merged;
}

export function createBlockModel() {
  const group = new THREE.Group();
  group.name = 'interlocking-colour-blocks';
  const geometry = makeBrickGeometry();
  const finishes = colors.map(color => new THREE.MeshPhysicalMaterial({
    color, roughness:.40, clearcoat:.24, clearcoatRoughness:.26
  }));
  const bricks = [];
  const byMesh = new Map();
  for (let y = -1; y <= 1; y++) {
    for (let z = -1; z <= 1; z++) {
      for (let x = -1; x <= 1; x++) {
        const hue = ((x + 1) * 5 + (y + 1) * 2 + z + 1) % finishes.length;
        const mesh = new THREE.Mesh(geometry, finishes[hue]);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        const home = new THREE.Vector3(x, y, z);
        const brick = {mesh, home, cell:home.clone(), state:'joined', age:0,
          origin:new THREE.Vector3(), outward:new THREE.Vector3()};
        mesh.position.copy(home).multiplyScalar(pitch);
        byMesh.set(mesh, brick);
        bricks.push(brick);
      }
    }
  }

  let gesture = null, turn = null, resetDelay = 0, extracted = 0, turns = 0;
  const rotation = new THREE.Quaternion();
  const inPlane = new THREE.Vector3(), leverage = new THREE.Vector3();

  function poseTurn(angle) {
    rotation.setFromAxisAngle(turn.normal, angle);
    for (const {brick, position, orientation} of turn.members) {
      brick.mesh.position.copy(position).applyQuaternion(rotation);
      brick.mesh.quaternion.copy(orientation).premultiply(rotation);
    }
    turn.angle = angle;
  }

  function finishTurn() {
    poseTurn(turn.goal);
    for (const {brick} of turn.members) {
      brick.cell.copy(brick.mesh.position).divideScalar(pitch).round();
      brick.mesh.position.copy(brick.cell).multiplyScalar(pitch);
      brick.mesh.quaternion.normalize();
    }
    turn = null;
  }

  function resetBricks() {
    for (const brick of bricks) {
      brick.cell.copy(brick.home);
      brick.mesh.position.copy(brick.home).multiplyScalar(pitch);
      brick.mesh.quaternion.identity();
      brick.mesh.scale.setScalar(1);
      brick.mesh.visible = true;
      brick.state = 'joined';
    }
    extracted = 0;
    resetDelay = 0;
  }

  function press(contact) {
    if (gesture) return;
    const brick = byMesh.get(contact.mesh);
    if (!brick || brick.state !== 'joined') return;
    if (turn) finishTurn();
    const axis = majorAxis(contact.normal);
    const normal = new THREE.Vector3();
    normal[axis] = Math.sign(contact.normal[axis]) || 1;
    gesture = {brick, axis, normal, point:contact.point.clone()};
  }

  function drag(contact) {
    if (!gesture) return;
    const {axis, normal, brick} = gesture;
    inPlane.copy(contact.delta).addScaledVector(normal, -contact.delta.dot(normal));
    if (!turn) {
      if (inPlane.length() < dragThreshold) return;
      // Use the moment about the face centre. At its centre a horizontal or
      // vertical swipe still has an unambiguous default turn direction.
      leverage.crossVectors(gesture.point, inPlane);
      const moment = leverage.dot(normal);
      const sign = Math.abs(moment) > .018 ? Math.sign(moment) : Math.sign(inPlane[majorAxis(inPlane)]);
      const members = bricks.filter(b => b.state === 'joined' && b.cell[axis] === brick.cell[axis])
        .map(b => ({brick:b,position:b.mesh.position.clone(),orientation:b.mesh.quaternion.clone()}));
      turn = {normal, sign, members, angle:0, goal:0, age:0, settling:false,
        start:0, direction:inPlane.clone().normalize()};
    }
    const progress = THREE.MathUtils.clamp(inPlane.dot(turn.direction) / .72, 0, 1);
    poseTurn(turn.sign * quarter * progress);
  }

  function release({cancelled=true} = {}) {
    if (!gesture) return;
    const {brick, normal} = gesture;
    gesture = null;
    if (turn) {
      turn.start = turn.angle;
      turn.goal = cancelled ? 0 : turn.sign * quarter;
      turn.settling = true;
      if (!cancelled) {
        turns++;
        return {sound:'block-turn',energy:.55,status:'转过一面，再试试另一面'};
      }
      return;
    }
    if (cancelled) return;
    brick.state = 'lifting';
    brick.age = 0;
    brick.origin.copy(brick.mesh.position);
    brick.outward.copy(normal);
    extracted++;
    return {sound:'block-peel',energy:.82,status:'抽出了一块彩色积木'};
  }

  function update(dt) {
    if (turn?.settling) {
      turn.age += dt;
      const t = Math.min(1, turn.age / .19);
      poseTurn(THREE.MathUtils.lerp(turn.start, turn.goal, THREE.MathUtils.smootherstep(t, 0, 1)));
      if (t === 1) finishTurn();
    }
    let lifting = false;
    for (const brick of bricks) {
      if (brick.state !== 'lifting') continue;
      const t = Math.min(1, (brick.age += dt) / .53);
      brick.mesh.position.copy(brick.origin).addScaledVector(brick.outward, .63 * Math.sin(t * quarter));
      brick.mesh.position.y += .22 * t * t;
      brick.mesh.scale.setScalar(1 - THREE.MathUtils.smootherstep(t, .49, 1));
      if (t === 1) {
        brick.mesh.visible = false;
        brick.state = 'removed';
      } else lifting = true;
    }
    if (!lifting && extracted === bricks.length && (resetDelay += dt) >= .32) resetBricks();
  }

  return {
    group, press, drag, release, update,
    getPickables:() => bricks.filter(b => b.state === 'joined').map(b => b.mesh),
    getStats:() => ({type:'blocks',blocks:bricks.length,remaining:bricks.length-extracted,extracted,
      turns,turning:Boolean(turn),layerBlocks:turn?.members.length ?? 0,angle:turn?.angle ?? 0}),
    dispose() { geometry.dispose(); finishes.forEach(m => m.dispose()); group.clear(); }
  };
}
