// PLATZHALTER: Für die Maschinen gibt es (noch) kein Fahrzeug- und kein Gebäudemodell.
// Diese einfachen Low-Poly-Bauten im Maschinen-Stil (Gunmetal/Grau, elfenbeinweiße Schalen, rotes Neon)
// laufen durch dieselbe Pipeline (Toon + Umriss) wie die echten Modelle und werden später ersetzt.
import * as THREE from 'three';

const M = {
  gun: new THREE.MeshStandardMaterial({ name: 'c_gunmetal', color: '#3a3e48' }),
  grey: new THREE.MeshStandardMaterial({ name: 'c_grey', color: '#7d8592' }),
  ivory: new THREE.MeshStandardMaterial({ name: 'c_ivory', color: '#e4e0d8' }),
  ivoryD: new THREE.MeshStandardMaterial({ name: 'c_ivoryD', color: '#cfccc6' }),
  neon: new THREE.MeshStandardMaterial({ name: 'n_red', color: '#ff2a46' }),
  team: new THREE.MeshStandardMaterial({ name: 'TEAM', color: '#c2c2c2' })
};
function box(parent, name, w, h, d, mat, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.name = name; m.position.set(x, y, z); if (ry) m.rotation.y = ry; parent.add(m); return m;
}
function cyl(parent, name, r1, r2, h, seg, mat, x, y, z, rx) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.name = name; m.position.set(x, y, z); if (rx) m.rotation.x = rx; parent.add(m); return m;
}

export function buildMachineVehicle() {
  const scene = new THREE.Group(), root = new THREE.Group(), yaw = new THREE.Group();
  root.name = 'root'; yaw.name = 'yaw'; scene.add(root); root.add(yaw);
  for (const s of [-1, 1]) {
    box(yaw, 'skid', 0.16, 0.13, 1.0, M.gun, s * 0.34, 0.1, 0);
    box(yaw, 'skidNeon', 0.03, 0.035, 0.78, M.neon, s * 0.43, 0.11, 0);
    box(yaw, 'skidCap', 0.18, 0.06, 0.16, M.ivoryD, s * 0.34, 0.19, -0.46);
  }
  box(yaw, 'hull', 0.6, 0.16, 0.92, M.gun, 0, 0.24, 0);
  box(yaw, 'shell', 0.52, 0.1, 0.62, M.ivory, 0, 0.36, 0.05);
  box(yaw, 'nose', 0.44, 0.1, 0.18, M.ivoryD, 0, 0.3, -0.5);
  box(yaw, 'eye', 0.24, 0.04, 0.03, M.neon, 0, 0.3, -0.6);
  box(yaw, 'teamPlate', 0.2, 0.03, 0.14, M.team, 0, 0.42, 0.33);
  const turret = new THREE.Group(); turret.name = 'turret'; turret.position.set(0, 0.42, 0.02); yaw.add(turret);
  cyl(turret, 'ring', 0.2, 0.22, 0.06, 8, M.grey, 0, 0.03, 0);
  box(turret, 'dome', 0.32, 0.14, 0.34, M.ivory, 0, 0.12, 0.02);
  box(turret, 'visor', 0.22, 0.035, 0.02, M.neon, 0, 0.14, -0.155);
  const gun = new THREE.Group(); gun.name = 'gun'; gun.position.set(0, 0.11, -0.12); turret.add(gun);
  for (const s of [-1, 1]) {
    cyl(gun, 'barrel', 0.028, 0.028, 0.42, 6, M.gun, s * 0.06, 0, -0.21, Math.PI / 2);
    cyl(gun, 'coil', 0.042, 0.042, 0.05, 6, M.neon, s * 0.06, 0, -0.3, Math.PI / 2);
    const mz = new THREE.Object3D(); mz.name = 'muzzle'; mz.position.set(s * 0.06, 0, -0.43); gun.add(mz);
  }
  cyl(turret, 'ant', 0.008, 0.008, 0.34, 4, M.grey, 0.12, 0.33, 0.12);
  box(turret, 'antTip', 0.03, 0.03, 0.03, M.neon, 0.12, 0.5, 0.12);
  return scene;
}

export function buildMachineBuilding() {
  const scene = new THREE.Group(), root = new THREE.Group(), piv = new THREE.Group();
  root.name = 'root'; piv.name = 'piv'; scene.add(root); root.add(piv);
  box(piv, 'plinth', 2.0, 0.18, 2.0, M.gun, 0, 0.09, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(piv, 'pillar', 0.24, 0.7, 0.24, M.gun, sx * 0.82, 0.5, sz * 0.82);
    box(piv, 'pillarCap', 0.3, 0.08, 0.3, M.ivoryD, sx * 0.82, 0.88, sz * 0.82);
  }
  box(piv, 'neonN', 1.7, 0.04, 0.04, M.neon, 0, 0.2, -0.98);
  box(piv, 'neonS', 1.7, 0.04, 0.04, M.neon, 0, 0.2, 0.98);
  box(piv, 'neonW', 0.04, 0.04, 1.7, M.neon, -0.98, 0.2, 0);
  box(piv, 'neonE', 0.04, 0.04, 1.7, M.neon, 0.98, 0.2, 0);
  box(piv, 'core', 1.4, 0.55, 1.3, M.grey, 0, 0.45, 0);
  box(piv, 'shell', 1.5, 0.3, 1.4, M.ivory, 0, 0.86, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.55, 4), M.ivoryD); cap.name = 'cap'; cap.rotation.y = Math.PI / 4; cap.position.set(0, 1.28, 0); piv.add(cap);
  box(piv, 'gate', 0.7, 0.42, 0.06, M.gun, 0, 0.39, -0.67);
  box(piv, 'gateNeon', 0.56, 0.05, 0.03, M.neon, 0, 0.55, -0.71);
  box(piv, 'eye', 0.34, 0.07, 0.03, M.neon, 0, 0.88, -0.71);
  box(piv, 'teamFlag', 0.03, 0.18, 0.26, M.team, 0.85, 1.12, 0.6);
  cyl(piv, 'mast', 0.02, 0.02, 0.9, 5, M.grey, -0.55, 1.4, 0.45);
  box(piv, 'mastTip', 0.06, 0.06, 0.06, M.neon, -0.55, 1.86, 0.45);
  return scene;
}
