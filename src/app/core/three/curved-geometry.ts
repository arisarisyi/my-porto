import * as THREE from 'three';
export function createCurvedArcGeometry(
  radius: number,
  yMin: number,
  yMax: number,
  angleStartDeg: number,
  angleEndDeg: number,
  widthSegments = 24,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const startRad = THREE.MathUtils.degToRad(angleStartDeg);
  const endRad = THREE.MathUtils.degToRad(angleEndDeg);
  for (let i = 0; i <= widthSegments; i++) {
    const u = i / widthSegments;
    const theta = THREE.MathUtils.lerp(startRad, endRad, u);
    const sin = Math.sin(theta);
    const cos = Math.cos(theta);
    const x = radius * sin;
    const z = radius * cos;
    positions.push(x, yMin, z);
    normals.push(-sin, 0, -cos);
    uvs.push(u, 0);
    positions.push(x, yMax, z);
    normals.push(-sin, 0, -cos);
    uvs.push(u, 1);
  }
  for (let i = 0; i < widthSegments; i++) {
    const bl = i * 2;
    const tl = i * 2 + 1;
    const br = (i + 1) * 2;
    const tr = (i + 1) * 2 + 1;
    indices.push(bl, br, tr, bl, tr, tl);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}
