import * as THREE from 'three';

// Raycast normals on an InstancedMesh are in the source geometry's space.
// Include the individual instance transform before returning model-space contact.
export function toModelContact(group,hit,delta=new THREE.Vector3(),pressure=1) {
  const point=group.worldToLocal(hit.point.clone());
  const normal=hit.face?.normal?.clone()||point.clone().normalize();
  const transform=hit.object.matrixWorld.clone();
  if(hit.object.isInstancedMesh&&hit.instanceId!==undefined){
    const instance=new THREE.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);transform.multiply(instance);
  }
  normal.applyMatrix3(new THREE.Matrix3().getNormalMatrix(transform)).normalize();
  normal.transformDirection(group.matrixWorld.clone().invert());
  return {point,normal,mesh:hit.object,instanceId:hit.instanceId,faceIndex:hit.faceIndex,delta,pressure};
}
