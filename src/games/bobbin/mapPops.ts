/** The little pop-up scene at each spot of Bobbin's storybook map. */
import * as THREE from 'three';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { decoModel, doorModel, honkington, leafModel, snailModel, treeModel, windmillModel } from './models';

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
