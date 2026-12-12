import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _nm = new THREE.Matrix3();

// Macht aus einer (Teil-)Geometrie eine nicht-indizierte Geometrie mit position/normal/outlineDir,
// bereits in den Zielraum transformiert. outlineDir zeigt vom Mittelpunkt des Teils nach außen
// (Box-Koordinaten), damit der Inverted-Hull-Umriss auch an harten Kanten geschlossen bleibt.
export function partGeometry(src, matrix) {
  const m = matrix || _m.identity();
  const pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
  const n = idx ? idx.count : pos.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), D = new Float32Array(n * 3);
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.count; i++) {
    const a = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) { if (a[k] < mn[k]) mn[k] = a[k]; if (a[k] > mx[k]) mx[k] = a[k]; }
  }
  const c = [0, 1, 2].map(k => (mn[k] + mx[k]) / 2), h = [0, 1, 2].map(k => Math.max((mx[k] - mn[k]) / 2, 1e-4));
  m.decompose(_p, _q, _s);
  const sg = [Math.sign(_s.x) || 1, Math.sign(_s.y) || 1, Math.sign(_s.z) || 1];
  _nm.getNormalMatrix(m);
  for (let i = 0; i < n; i++) {
    const vi = idx ? idx.getX(i) : i;
    _v.set(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
    const cl = (x) => Math.max(-1, Math.min(1, x));
    _d.set(cl((_v.x - c[0]) / h[0]) * sg[0], cl((_v.y - c[1]) / h[1]) * sg[1], cl((_v.z - c[2]) / h[2]) * sg[2]).applyQuaternion(_q);
    _v.applyMatrix4(m);
    P[i * 3] = _v.x; P[i * 3 + 1] = _v.y; P[i * 3 + 2] = _v.z;
    D[i * 3] = _d.x; D[i * 3 + 1] = _d.y; D[i * 3 + 2] = _d.z;
    if (nor) {
      _n.set(nor.getX(vi), nor.getY(vi), nor.getZ(vi)).applyMatrix3(_nm).normalize();
      N[i * 3] = _n.x; N[i * 3 + 1] = _n.y; N[i * 3 + 2] = _n.z;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('outlineDir', new THREE.BufferAttribute(D, 3));
  if (!nor) g.computeVertexNormals();
  return g;
}
