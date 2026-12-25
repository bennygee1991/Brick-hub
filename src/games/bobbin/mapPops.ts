/** The little pop-up scene at each spot of Bobbin's storybook map. */
import * as THREE from 'three';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { lanternModel, puffGeo, PUFF_PINK, rideModel, vaneModel } from './rooftops';
import { decoModel, doorModel, honkington, leafModel, snailModel, treeModel, windmillModel } from './models';

/** A little brick house with a pointed roof and lit windows. */
function house(roofColour: string): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(1.1, 1, 0.8, 0.05), mat('#D9774B', 0.9), 0, 0.5, 0);
  const roof = put(g, new THREE.ConeGeometry(0.92, 0.6, 4), mat(roofColour, 0.8), 0, 1.3, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8;
  for (const x of [-0.26, 0.26]) put(g, rbox(0.26, 0.32, 0.06, 0.03), mat('#FFF1A8', 0.7, '#D9A066'), x, 0.6, 0.4);
  return g;
}

export function popUp(id: string): THREE.Group {
  const g = new THREE.Group();
  const add = (o: THREE.Object3D, x = 0, y = 0, z = 0, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; };
  switch (id) {
    case '1-1': {
      add(treeModel(1, '#86CC63'), -0.5, 0, -0.3, 0.45);
      for (let i = 0; i < 5; i++) put(g, sphere(0.12, 8, 6), mat(['#F2729B', '#FFD84D', '#FFFFFF'][i % 3], 0.5), 0.3 + Math.cos(i * 1.7) * 0.5, 0.12, 0.3 + Math.sin(i * 1.7) * 0.3);
      break;
    }
    case '2-1': {
      add(decoModel('trunk', 3).group, -0.3, 0, 1.8, 0.32);
      const lf = leafModel(1.6); add(lf.group, 0.1, 0.5, 0.3, 0.55);
      break;
    }
    case '2-2': {
      add(decoModel('trunk', 2.4).group, 0.4, 0, 1.6, 0.3);
      for (let i = 0; i < 3; i++) put(g, new THREE.TorusGeometry(0.28 + i * 0.1, 0.035, 4, 16, Math.PI * 1.4), mat('#FFFFFF', 0.4), -0.4, 0.4 + i * 0.35, 0.2).rotation.z = i;
      break;
    }
    case '2-3': {
      add(decoModel('trunk', 2.8).group, 0, 0, 1.6, 0.3);
      add(decoModel('owl', 1).group, 0.55, 0.75, 0.55, 0.6);
      break;
    }
    case '3-1': {
      add(house('#C2410C'), 0.25, 0, -0.2); put(g, rbox(0.3, 1, 0.3, 0.05), mat('#D9774B', 0.9), 0.55, 1.2, -0.2);
      const l = lanternModel(); add(l.group, -0.65, 0, 0.35, 0.7); l.update(0, true, 9);
      break;
    }
    case '3-2': { const r = rideModel({ kind: 'line', x: -1, y: -1.5, x2: 1, y2: -1.2, socks: [0.3, 0.7] }, () => 1.4); r.group.children.forEach((c, i) => { if (i) c.scale.multiplyScalar(0.8); }); add(r.group, 0, 0, 0); break; }
    case '3-3': { add(house('#66768D'), -0.3, 0, -0.1, 0.9); const v = vaneModel(0.9, 0, 'fish', 1.2); add(v.group, 0.7, 1.2, 0.6, 0.8); break; }
    case '3-g': {
      for (const [x, c, y] of [[-0.45, '#E5484D', 0.5], [0.05, '#2EC4B6', 0.75], [0.5, '#FFD84D', 0.4]] as const) { put(g, cyl(0.18, 0.18, y, 14), mat(c, 0.7), x, y / 2 + 0.08, 0); for (const e of [0.05, y + 0.1]) put(g, cyl(0.25, 0.25, 0.08, 14), mat('#D9A066', 0.7), x, e, 0); }
      break;
    }
    case '3-4': {
      put(g, rbox(0.9, 2, 0.8, 0.06), mat('#D9774B', 0.9), 0, 1, -0.1);
      const f = put(g, cyl(0.36, 0.36, 0.06, 24), mat('#FFF8EC', 0.6), 0, 1.45, 0.32); f.rotation.x = Math.PI / 2;
      put(g, rbox(0.05, 0.26, 0.04, 0.02), mat('#23324A'), 0, 1.56, 0.37); put(g, rbox(0.18, 0.05, 0.04, 0.02), mat('#23324A'), 0.08, 1.45, 0.37);
      const roof = put(g, new THREE.ConeGeometry(0.8, 0.8, 4), mat('#C2410C', 0.8), 0, 2.4, -0.1); roof.rotation.y = Math.PI / 4;
      break;
    }
    case '3-f': { const b = decoModel('balloon', 1); add(b.group, 0.1, 0.1, 0.5, 0.3); break; }
    case '4-1': for (const [x, y, s] of [[-0.6, 0.15, 0.7], [0, 0.65, 0.65], [0.55, 1.2, 0.6]] as const) put(g, puffGeo(), mat(PUFF_PINK, 0.95), x, y, 0).scale.setScalar(s); break;
    case '4-2': { const r = rideModel({ kind: 'rainbow', x: -1, y: -1.5, x2: 1, y2: -0.6, socks: [] }, () => 1); add(r.group, 0, 0.45, 0, 0.8); break; }
    case '4-3': {
      for (const [x, y, w, c] of [[0, 0.4, 1.5, '#C9A7FF'], [0, 1.05, 1.1, '#9EE6C9'], [0, 1.65, 0.7, '#F2729B']] as const) put(g, rbox(w, 0.7, 0.8, 0.26), mat(c, 0.95), x, y, 0);
      put(g, cyl(0.025, 0.025, 0.6, 6), mat('#7A5233'), 0, 2.2, 0); put(g, rbox(0.4, 0.25, 0.04, 0.02), mat('#FFD84D', 0.6), 0.2, 2.38, 0);
      break;
    }
    case '4-f': for (let i = 0; i < 4; i++) put(g, cyl(0.26, 0.3, 0.1, 12), mat('#B9AE9A', 0.9), (i % 2 ? 0.18 : -0.18), 0.06, 0.55 - i * 0.4); break;
    case '1-2': { const w = windmillModel(); add(w.group, 0, 0, -0.3, 0.32); g.userData.sails = w.sails; break; }
    case '1-g': {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.25 + (i % 3) * 0.22;
        put(g, cyl(0.03, 0.03, 0.5, 5), mat('#5DB143'), Math.cos(a) * r, 0.25, Math.sin(a) * r);
        put(g, sphere(0.13, 8, 6), mat('#FFD84D', 0.4, '#7A5233'), Math.cos(a) * r, 0.52, Math.sin(a) * r);
      }
      break;
    }
    case '1-3': {
      const hill = put(g, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#86CC63', 0.9), 0, 0, -0.2);
      hill.scale.set(1.1, 0.9, 0.8);
      add(doorModel('burrow'), 0, 0, 0.45, 0.5);
      break;
    }
    case '1-4': {
      put(g, cyl(0.9, 0.9, 0.04, 24), mat('#7DD3FC', 0.2), 0, 0.03, 0.1);
      const sn = snailModel(); add(sn.group, -0.2, 0, -0.1, 0.55);
      break;
    }
    case '1-f': {
      const wood = mat('#A86B3C', 0.8);
      put(g, rbox(0.18, 1.3, 0.18, 0.04), wood, -0.8, 0.65, 0);
      put(g, rbox(0.18, 1.3, 0.18, 0.04), wood, 0.8, 0.65, 0);
      put(g, rbox(1.9, 0.18, 0.12, 0.04), wood, 0, 1.2, 0);
      put(g, rbox(1.9, 0.14, 0.1, 0.04), wood, 0, 0.6, 0);
      add(honkington().group, 0.1, 0, 0.5, 0.35);
      break;
    }
  }
  return g;
}
