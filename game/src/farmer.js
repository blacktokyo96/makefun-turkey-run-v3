// Grimsby the farmer: tall plaid figure, straw hat, carving knife — and his chase AI.
import * as THREE from 'three';
import { TUNING } from './config.js';

export function createFarmer() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0xe8b88a });
  const shirt = new THREE.MeshLambertMaterial({ color: 0xa93226 });
  const shirtDark = new THREE.MeshLambertMaterial({ color: 0x7c241a });
  const pants = new THREE.MeshLambertMaterial({ color: 0x3a3a4a });
  const straw = new THREE.MeshLambertMaterial({ color: 0xd9a441 });
  const steel = new THREE.MeshLambertMaterial({ color: 0xd7dde2 });

  // Legs + boots.
  [-0.28, 0.28].forEach((dz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), pants);
    leg.position.set(0, 0.55, dz);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.4), new THREE.MeshLambertMaterial({ color: 0x2b1c10 }));
    boot.position.set(0.12, 0.11, dz);
    g.add(boot);
  });
  // Torso: plaid shirt, belly forward.
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 1.0), shirt);
  torso.position.set(0, 1.7, 0);
  g.add(torso);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.22, 1.02), shirtDark);
  stripe.position.set(0, 1.9, 0);
  g.add(stripe);
  const stripe2 = stripe.clone();
  stripe2.position.y = 1.45;
  g.add(stripe2);
  // Overalls straps.
  [-0.3, 0.3].forEach((dz) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), pants);
    strap.position.set(0.42, 2.1, dz);
    g.add(strap);
  });
  // Head: round, moustache, angry brows.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), skin);
  head.position.set(0.1, 2.75, 0);
  g.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skin);
  nose.position.set(0.5, 2.72, 0);
  g.add(nose);
  const moustache = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.5), new THREE.MeshLambertMaterial({ color: 0xeeeeee }));
  moustache.position.set(0.48, 2.58, 0);
  g.add(moustache);
  [-1, 1].forEach((s) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.22), new THREE.MeshLambertMaterial({ color: 0xeeeeee }));
    brow.position.set(0.42, 2.92, s * 0.18);
    brow.rotation.x = s * 0.5;
    g.add(brow);
  });
  // Wide-brim straw hat.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 16), straw);
  brim.position.set(0.1, 3.08, 0);
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.42, 12), straw);
  crown.position.set(0.1, 3.3, 0);
  g.add(crown);
  // Arms: right arm raises the knife when lunging.
  const armGeo = new THREE.BoxGeometry(0.34, 1.05, 0.34);
  const armL = new THREE.Mesh(armGeo, shirt);
  armL.position.set(0, 1.75, 0.68);
  const armR = new THREE.Mesh(armGeo, shirt);
  armR.position.set(0.1, 1.75, -0.68);
  g.add(armL, armR);
  // Carving knife in the left hand: smooth blade, sharp pointed tip.
  // (Left hand = the camera side during the chase, so the knife always reads.)
  const knife = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(1.12, 0.03);
  bladeShape.lineTo(1.38, 0.18);
  bladeShape.lineTo(0.1, 0.24);
  bladeShape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bladeShape, { depth: 0.04, bevelEnabled: false }),
    steel
  );
  blade.rotation.y = Math.PI / 2;
  blade.rotation.x = Math.PI / 2;
  knife.add(blade);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), new THREE.MeshLambertMaterial({ color: 0x2b1c10 }));
  handle.position.set(-0.05, 0, 0.1);
  knife.add(handle);
  knife.position.set(0.15, 1.25, 0.68);
  g.add(knife);
  // Blob shadow.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  g.userData = { armR, armL, knife, head };
  return g;
}

// Chase/search/lunge AI. Returns 'caught' when Grimsby grabs Pip.
export function createFarmerAI() {
  return {
    mode: 'chase', // chase | search | lunge | gloat
    searchTimer: 0,
    lungeTimer: 0,
    throwTimer: 3.0,
    gloatTimer: 0,
  };
}

export function updateFarmer(ai, farmer, player, dt, stageSpeed, onEvent) {
  const gap = player.x - farmer.position.x;
  const u = farmer.userData;
  if (ai.mode === 'gloat') {
    ai.gloatTimer += dt;
    farmer.rotation.y = Math.PI;
    u.armL.rotation.x = -2.4 + Math.sin(ai.gloatTimer * 6) * 0.25;
    u.knife.rotation.z = Math.sin(ai.gloatTimer * 6) * 0.2;
    return null;
  }
  if (ai.mode === 'search') {
    ai.searchTimer -= dt;
    farmer.position.x += Math.min(stageSpeed * 0.6 * dt, Math.max(0, player.hideX - farmer.position.x));
    farmer.rotation.y = Math.sin(ai.searchTimer * 4) * 0.6;
    u.armL.rotation.x = -0.4;
    if (ai.searchTimer <= 0) {
      ai.mode = 'chase';
      farmer.position.x = player.x - 18;
      onEvent('sneak');
    }
    return null;
  }
  if (ai.mode === 'lunge') {
    ai.lungeTimer -= dt;
    farmer.position.x += TUNING.lungeSpeed * dt;
    u.armL.rotation.x = -2.6;
    if (ai.lungeTimer <= 0) ai.mode = 'chase';
    if (farmer.position.x >= player.x - TUNING.catchGap) return 'caught';
    return null;
  }
  // Chase: close the gap; lunge when close.
  farmer.position.x += stageSpeed * dt;
  farmer.position.z += (player.z - farmer.position.z) * Math.min(1, dt * 1.5);
  farmer.rotation.y = 0;
  const runCycle = farmer.position.x * 2.2;
  u.armR.rotation.x = Math.sin(runCycle) * 0.5;
  u.armL.rotation.x = -1.2 + Math.sin(runCycle) * 0.3;
  if (gap < TUNING.lungeGap && gap > 0) {
    ai.mode = 'lunge';
    ai.lungeTimer = TUNING.lungeTime;
    onEvent('lunge');
  }
  if (gap <= TUNING.catchGap) return 'caught';
  return null;
}
