// Pip the turkey: a big readable silhouette — brown body, fanned tail, red wattle.
import * as THREE from 'three';

export function createTurkey() {
  const g = new THREE.Group();
  const brown = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const darkBrown = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });
  const cream = new THREE.MeshLambertMaterial({ color: 0xe8c98a });
  const red = new THREE.MeshLambertMaterial({ color: 0xc22e1e });
  const orange = new THREE.MeshLambertMaterial({ color: 0xe8722a });

  // Body: fat sphere, chest forward.
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), brown);
  body.scale.set(1.15, 1.0, 0.95);
  body.position.y = 1.05;
  g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), cream);
  chest.position.set(0.55, 0.95, 0);
  chest.scale.set(0.8, 1.0, 0.9);
  g.add(chest);

  // Head + beak + wattle + snood.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), brown);
  head.position.set(0.85, 1.85, 0);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 8), orange);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(1.25, 1.82, 0);
  g.add(beak);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), red);
  wattle.scale.set(0.7, 1.3, 0.7);
  wattle.position.set(1.05, 1.62, 0);
  g.add(wattle);
  const snood = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), red);
  snood.rotation.x = Math.PI;
  snood.position.set(1.12, 2.05, 0);
  g.add(snood);
  // Eyes: white + black pupil, both sides.
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(1.05, 1.95, s * 0.22);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    pupil.position.set(1.11, 1.95, s * 0.22);
    g.add(pupil);
  });

  // Tail fan: five flat feathers fanning up behind.
  const tail = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 6), i % 2 === 0 ? darkBrown : brown);
    feather.scale.set(1, 1, 0.25);
    feather.position.set(-0.75 - Math.abs(i) * 0.08, 1.55 + (2 - Math.abs(i)) * 0.12, i * 0.3);
    feather.rotation.z = 0.9 + Math.abs(i) * 0.12;
    feather.rotation.y = i * 0.22;
    tail.add(feather);
  }
  g.add(tail);

  // Wings: flat paddles that flap when running.
  const wingGeo = new THREE.BoxGeometry(0.9, 0.55, 0.12);
  const wingL = new THREE.Mesh(wingGeo, darkBrown);
  wingL.position.set(-0.1, 1.15, 0.85);
  const wingR = new THREE.Mesh(wingGeo, darkBrown);
  wingR.position.set(-0.1, 1.15, -0.85);
  g.add(wingL, wingR);

  // Legs: thin orange sticks with feet.
  [-0.28, 0.28].forEach((dz) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), orange);
    leg.position.set(0.1, 0.28, dz);
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.3), orange);
    foot.position.set(0.18, 0.04, dz);
    g.add(foot);
  });

  // Blob shadow so the bird reads on any ground.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  g.userData = { wingL, wingR, tail, body, head };
  return g;
}

// Running bob + wing flap; hidden pose crouches low behind cover.
export function animateTurkey(turkey, t, speed, hidden) {
  const u = turkey.userData;
  if (hidden) {
    turkey.scale.y = 0.62;
    u.wingL.rotation.x = 0.15;
    u.wingR.rotation.x = -0.15;
    return;
  }
  turkey.scale.y = 1;
  const flap = Math.sin(t * 14) * Math.min(1, speed / 8) * 0.7;
  u.wingL.rotation.x = 0.5 + flap;
  u.wingR.rotation.x = -0.5 - flap;
  turkey.position.y = Math.abs(Math.sin(t * 14)) * 0.08 * Math.min(1, speed / 8);
  u.tail.rotation.y = Math.sin(t * 3) * 0.05;
}
