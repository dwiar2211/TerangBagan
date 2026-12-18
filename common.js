// Pembantu bersama untuk semua model TerangBagan. Satuan: meter. Sumbu Y ke atas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE, mergeGeometries };
export const HAS_DOM = typeof document !== 'undefined';

const std = (color, rough = 0.5, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const glow = (hex, k = 2) =>
  new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: k, roughness: 0.4 });

export const MAT = {
  case: std(0x2b3b48, 0.5, 0.15), panel: std(0x35495a, 0.45, 0.15),
  gasket: std(0x0d0f11, 0.85), rubber: std(0x17191b, 0.9), black: std(0x101214, 0.55, 0.3),
  orange: std(0xf26a2e, 0.5), blue: std(0x1f6fd1, 0.4),
  steel: std(0xaeb6bd, 0.3, 0.9), brass: std(0xcfa64a, 0.3, 0.9), copper: std(0xc27a45, 0.3, 0.9),
  white: std(0xeceee9, 0.6), grey: std(0x6b737a, 0.6, 0.3), lightgrey: std(0xc9cdd0, 0.6, 0.2),
  cell: std(0x2d63bd, 0.4, 0.05), pcb: std(0x0c6a47, 0.5, 0.1), pcbBlue: std(0x143a78, 0.5, 0.1),
  chip: std(0x0b0b0c, 0.6, 0.2), alu: std(0x80898f, 0.45, 0.75), aluDark: std(0x3a4147, 0.55, 0.6),
  wood: std(0x9a7650, 0.85), woodDark: std(0x5d4630, 0.9), bamboo: std(0xbfa25f, 0.7),
  concrete: std(0xb8b4aa, 0.95), wall: std(0xe6e1d4, 0.9), trim: std(0xcfc9ba, 0.85),
  roof: std(0x9a4a38, 0.75), sand: std(0xcdb88a, 1), grass: std(0x7f9a62, 1),
  panelGlass: std(0x0e1f3d, 0.25, 0.4), panelCell: std(0x1f4f95, 0.3, 0.3),
  rope: std(0xd9d2bd, 0.9), amber: std(0xd9892b, 0.5),
};

export const BX = (w, h, d, r = 0) =>
  r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4))
        : new THREE.BoxGeometry(w, h, d);
export const CY = (r, h, seg = 28, r2) => new THREE.CylinderGeometry(r, r2 ?? r, h, seg);
export const CYZ = (r, h, seg = 28, r2) => CY(r, h, seg, r2).rotateX(Math.PI / 2); // sumbu Z
export const CYX = (r, h, seg = 28, r2) => CY(r, h, seg, r2).rotateZ(Math.PI / 2); // sumbu X

export function add(parent, geo, mat, x = 0, y = 0, z = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (name) m.name = name;
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function grp(name, parent) {
  const g = new THREE.Group(); g.name = name; if (parent) parent.add(g); return g;
}
export function merged(list) { // list: [w,h,d,x,y,z]
  return mergeGeometries(list.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)));
}
export function tube(pts, r, mat, seg = 48, parent, name = '') {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
  m.castShadow = true; m.receiveShadow = true; if (name) m.name = name;
  parent?.add(m);
  return m;
}
export function rod(a, b, r, mat, parent, name = '') { // silinder dari titik a ke b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true; if (name) m.name = name;
  parent?.add(m);
  return m;
}
export function hs(parent, n, label, desc, x, y, z, open = false) { // titik penanda untuk viewer
  const o = new THREE.Object3D();
  o.name = `Titik_${n}`; o.position.set(x, y, z);
  o.userData.hs = { n, label, desc, open };
  parent.add(o);
  return o;
}
// Stiker teks: hanya di browser (butuh canvas). Di Node mengembalikan null.
export function decal(text, w, h, { color = '#fff', bg = null, weight = 700, px = 640, align = 'center', sub = null } = {}) {
  if (!HAS_DOM) return null;
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.max(8, Math.round(px * h / w));
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = align;
  const fs = c.height * (sub ? 0.5 : 0.62);
  x.font = `${weight} ${fs}px "Poppins",Arial,sans-serif`;
  const tx = align === 'center' ? c.width / 2 : c.width * 0.04;
  x.fillText(text, tx, sub ? c.height * 0.32 : c.height / 2, c.width * 0.94);
  if (sub) { x.font = `500 ${c.height * 0.3}px "Poppins",Arial,sans-serif`; x.fillText(sub, tx, c.height * 0.76, c.width * 0.94); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = 'Stiker_' + text.replace(/\W+/g, '_');
  return m;
}
export function put(parent, obj, x = 0, y = 0, z = 0, ry = 0) {
  if (!obj) return null;
  obj.position.set(x, y, z); obj.rotation.y = ry; parent.add(obj); return obj;
}

// pencocokan polaritas, konektor kedap air (colokan) arah +Y, dibuat di titik asal
export function plug(parent, x, y, z, dir = [0, 1, 0], len = 0.06) {
  const g = new THREE.Group(); g.name = 'Colokan_kedap_air';
  add(g, CY(0.014, len * 0.6, 20), MAT.black, 0, len * 0.3, 0);
  add(g, CY(0.017, 0.012, 20), MAT.steel, 0, len * 0.65, 0);
  add(g, CY(0.011, 0.014, 20), MAT.black, 0, len * 0.72, 0);
  for (const s of [-1, 1]) add(g, CY(0.0032, 0.012, 10), MAT.brass, s * 0.005, len * 0.78, 0);
  g.position.set(x, y, z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  parent.add(g);
  return g;
}
