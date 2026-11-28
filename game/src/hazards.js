// Hazards and pickups: blasting ovens, thrown and sliding knives, crates, gravy slicks, corn, wishbones.
import * as THREE from 'three';
import { TUNING, TRACK, groundY } from './config.js';
import { mulberry32, range, pick } from './random.js';
import { makeLabelSprite } from './textures.js';

const LANES = TRACK.lanes;

function knifeMesh(scale = 1) {
  const g = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({ color: 0xd7dde2 });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.12, 0.03);
  shape.lineTo(1.38, 0.18);
  shape.lineTo(0.1, 0.24);
  shape.closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }), steel);
  blade.rotation.y = Math.PI / 2;
  blade.rotation.x = Math.PI / 2;
  blade.scale.setScalar(scale);
  g.add(blade);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.36, 0.1),
    new THREE.MeshLambertMaterial({ color: 0x2b1c10 })
  );
  handle.position.set(-0.08, 0, 0.12 * scale);
  g.add(handle);
  return g;
}

export function buildHazards(scene, world) {
  const h = {
    ovens: [], crates: [], slicks: [], corns: [], wishbones: [],
    thrown: [], sliders: [], group: new THREE.Group(),
  };
  scene.add(h.group);
  const rng = mulberry32(777);

  // Ovens stand beside the track; each blast sweeps one lane, telegraphed first.
  // The dining-hall oven sits ON the table at the far end, so its blast reads at table height.
  world.ovens.forEach((o, i) => {
    const dining = o.x >= 1200;
    const side = dining ? -1 : (i % 2 === 0 ? -1 : 1);
    const z = dining ? -3.0 : side * 5.8;
    const gy = groundY(o.x);
    const oven = { ...o, z, side, phase: 'idle', timer: 1.2 + i * 0.9, lane: 0, group: new THREE.Group() };
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.6, 2.4),
      new THREE.MeshLambertMaterial({ color: 0x2b2b2e })
    );
    body.position.set(o.x, gy + 1.3, z);
    oven.group.add(body);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.6, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a, emissive: 0x330000 })
    );
    door.position.set(o.x, gy + 1.1, z + (side < 0 ? 1.25 : -1.25));
    oven.group.add(door);
    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 1.6, 8),
      new THREE.MeshLambertMaterial({ color: 0x555555 })
    );
    chimney.position.set(o.x, gy + 3.4, z);
    oven.group.add(chimney);
    // Flame jet cones (hidden until blast): jet from the door across the track.
    oven.flames = [];
    for (let f = 0; f < 5; f++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 2.6, 8),
        new THREE.MeshLambertMaterial({ color: f % 2 ? 0xffb020 : 0xff5a00, emissive: 0xff6600 })
      );
      cone.rotation.x = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      cone.position.set(o.x + (f - 2) * 0.4, gy + 1.1, z + (side < 0 ? 1 : -1) * (2.0 + f * 1.1));
      cone.visible = false;
      oven.flames.push(cone);
      oven.group.add(cone);
    }
    // Telegraph stripe on the ground across the blast lane + OVEN tag.
    oven.stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.6),
      new THREE.MeshBasicMaterial({ color: 0xff2211, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    oven.stripe.rotation.x = -Math.PI / 2;
    oven.stripe.position.set(o.x, groundY(o.x) + 0.12, 0);
    oven.group.add(oven.stripe);
    oven.tag = makeLabelSprite('OVEN!', { w: 256, h: 96, size: 56, fg: '#ff5a2a', scaleX: 4.5, scaleY: 1.7 });
    oven.tag.position.set(o.x, 4.2, 0);
    oven.tag.visible = false;
    oven.group.add(oven.tag);
    h.ovens.push(oven);
    h.group.add(oven.group);
  });

  // Crates to jump over (dining-hall crates sit on the table).
  [[460, 3.2], [690, -3.2], [900, 0], [1150, 3.2], [1300, -3.2], [1470, 0]].forEach(([x, z]) => {
    const gy = groundY(x);
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.7, 1.7),
      new THREE.MeshLambertMaterial({ color: 0x7a4a22 })
    );
    crate.position.set(x, gy + 0.85, z);
    h.group.add(crate);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.16, 1.8),
      new THREE.MeshLambertMaterial({ color: 0x5a3418 })
    );
    lid.position.set(x, gy + 1.75, z);
    h.group.add(lid);
    h.crates.push({ x, z, hit: false });
  });

  // Gravy slicks in the dining hall: slow patches that break your stride.
  [[1280, 0], [1420, 3.2], [1520, -3.2]].forEach(([x, z]) => {
    const slick = new THREE.Mesh(
      new THREE.CircleGeometry(2.0, 20),
      new THREE.MeshLambertMaterial({ color: 0x6b4423, transparent: true, opacity: 0.85 })
    );
    slick.rotation.x = -Math.PI / 2;
    slick.scale.x = 1.5;
    slick.position.set(x, groundY(x) + 0.14, z);
    h.group.add(slick);
    h.slicks.push({ x, z, r: 2.4 });
  });

  // Corn lines along the lanes.
  for (let x = 60; x < 1560; x += 55) {
    const lane = pick(rng, LANES);
    const corn = new THREE.Group();
    const cob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.9, 8),
      new THREE.MeshLambertMaterial({ color: 0xffd23d })
    );
    cob.rotation.z = Math.PI / 2;
    corn.add(cob);
    const husk = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.6, 6),
      new THREE.MeshLambertMaterial({ color: 0x4d7a2e })
    );
    husk.rotation.z = Math.PI / 2;
    husk.position.x = -0.6;
    corn.add(husk);
    corn.position.set(x, groundY(x) + 0.7, lane);
    corn.userData = { x, z: lane, taken: false };
    h.group.add(corn);
    h.corns.push(corn);
  }

  // Three wishbones: big score, bright flash.
  [[300, 0], [750, -3.2], [1450, 3.2]].forEach(([x, z]) => {
    const wb = new THREE.Group();
    const bone = new THREE.MeshLambertMaterial({ color: 0xf8f4e8 });
    [-1, 1].forEach((s) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), bone);
      arm.rotation.z = s * 0.6;
      arm.position.set(s * 0.28, 0.3, 0);
      wb.add(arm);
    });
    wb.position.set(x, groundY(x) + 0.9, z);
    wb.userData = { x, z, taken: false };
    h.group.add(wb);
    h.wishbones.push(wb);
  });

  // Thrown-knife pool (farmer throws these).
  for (let i = 0; i < 3; i++) {
    const k = knifeMesh(1.7);
    k.visible = false;
    h.group.add(k);
    h.thrown.push({ mesh: k, active: false, x: 0, z: 0, minLateral: 99, shaved: false });
  }

  // Sliding knives sweeping the dining table.
  [[1250, 0], [1400, 0]].forEach(([x, z], i) => {
    const k = knifeMesh(2.1);
    k.rotation.z = Math.PI / 2;
    k.position.set(x, 1.7, z);
    h.group.add(k);
    h.sliders.push({ mesh: k, x, t: i * 1.3, period: 2.4 });
  });

  return h;
}

export function updateHazards(h, player, farmer, dt, time, emit) {
  // Ovens: idle -> telegraph -> blast -> idle.
  h.ovens.forEach((oven) => {
    oven.timer -= dt;
    if (oven.phase === 'idle' && oven.timer <= 0) {
      oven.phase = 'telegraph';
      oven.timer = 0.9;
      oven.lane = LANES[Math.floor(Math.random() * 3)];
      oven.stripe.position.z = oven.lane;
      oven.stripe.material.opacity = 0.35;
      oven.tag.visible = true;
      emit('oven-telegraph', { x: oven.x, lane: oven.lane });
    } else if (oven.phase === 'telegraph' && oven.timer <= 0) {
      oven.phase = 'blast';
      oven.timer = 1.0;
      oven.stripe.material.opacity = 0.55;
      oven.flames.forEach((f) => { f.visible = true; });
      emit('oven-blast', { x: oven.x, lane: oven.lane });
    } else if (oven.phase === 'blast') {
      oven.flames.forEach((f, i) => {
        const s = 1 + Math.sin(time * 22 + i * 1.7) * 0.25;
        f.scale.set(s, s, s);
      });
      if (Math.abs(player.x - oven.x) < 4.5 && Math.abs(player.z - oven.lane) < 1.8 && player.y < 1.2 && !player.hidden) {
        emit('hit', { kind: 'oven', x: oven.x });
      }
      if (oven.timer <= 0) {
        oven.phase = 'idle';
        oven.timer = 2.0 + Math.random() * 1.2;
        oven.stripe.material.opacity = 0;
        oven.tag.visible = false;
        oven.flames.forEach((f) => { f.visible = false; });
      }
    }
  });

  // Crates: jump them or stumble.
  h.crates.forEach((c) => {
    if (!c.hit && Math.abs(player.x - c.x) < 1.0 && Math.abs(player.z - c.z) < 1.2) {
      if (player.y < 1.0) {
        c.hit = true;
        emit('hit', { kind: 'crate', x: c.x });
      }
    }
    if (player.x > c.x + 3) c.hit = false;
  });

  // Gravy slicks slow you down.
  h.slicks.forEach((s) => {
    const d = Math.hypot(player.x - s.x, player.z - s.z);
    if (d < s.r && player.y < 0.5 && !player.slowed) {
      player.slowed = true;
      player.slowTimer = 0.8;
      emit('slick', { x: s.x });
    }
  });

  // Corn pickups.
  h.corns.forEach((corn) => {
    if (corn.userData.taken) return;
    const u = corn.userData;
    corn.rotation.y += dt * 2;
    if (Math.abs(player.x - u.x) < 1.2 && Math.abs(player.z - u.z) < 1.2 && player.y < 1.6) {
      u.taken = true;
      corn.visible = false;
      emit('corn', { x: u.x });
    }
  });

  // Wishbones.
  h.wishbones.forEach((wb) => {
    if (wb.userData.taken) return;
    const u = wb.userData;
    wb.rotation.y += dt * 1.5;
    wb.position.y = groundY(u.x) + 0.9 + Math.sin(time * 3 + u.x) * 0.15;
    if (Math.abs(player.x - u.x) < 1.3 && Math.abs(player.z - u.z) < 1.3) {
      u.taken = true;
      wb.visible = false;
      emit('wishbone', { x: u.x });
    }
  });

  // Thrown knives fly straight down the track.
  h.thrown.forEach((k) => {
    if (!k.active) return;
    k.x += TUNING.knifeSpeed * dt;
    k.mesh.position.set(k.x, groundY(k.x) + 1.0, k.z);
    k.mesh.rotation.x += dt * 14;
    const lateral = Math.abs(k.z - player.z);
    if (Math.abs(k.x - player.x) < 3) k.minLateral = Math.min(k.minLateral, lateral);
    if (Math.abs(k.x - player.x) < 0.9 && lateral < 0.9 && player.y < 1.3 && !player.hidden) {
      k.active = false;
      k.mesh.visible = false;
      emit('hit', { kind: 'knife', x: k.x });
      return;
    }
    if (k.x > player.x + 2 && !k.shaved && k.minLateral < 2.5) {
      k.shaved = true;
      emit('shave', { x: k.x });
    }
    if (k.x > player.x + 30 || k.x > TRACK.length + 10) {
      k.active = false;
      k.mesh.visible = false;
    }
  });

  // Sliding knives sweep across the dining table.
  h.sliders.forEach((s) => {
    s.t += dt;
    const phase = (s.t % s.period) / s.period;
    const z = -3.5 + 7 * Math.abs(phase * 2 - 1);
    s.mesh.position.z = z;
    if (Math.abs(player.x - s.x) < 1.0 && Math.abs(z - player.z) < 1.0 && player.y < 1.3 && !player.hidden) {
      emit('hit', { kind: 'slider', x: s.x });
    }
  });
}

export function throwKnife(h, farmer) {
  const k = h.thrown.find((t) => !t.active);
  if (!k) return false;
  k.active = true;
  k.x = farmer.position.x + 1;
  k.z = farmer.position.z;
  k.minLateral = 99;
  k.shaved = false;
  k.mesh.visible = true;
  k.mesh.position.set(k.x, groundY(k.x) + 1.0, k.z);
  return true;
}

export function resetHazards(h) {
  h.corns.forEach((c) => { c.userData.taken = false; c.visible = true; });
  h.wishbones.forEach((w) => { w.userData.taken = false; w.visible = true; });
  h.thrown.forEach((k) => { k.active = false; k.mesh.visible = false; });
  h.ovens.forEach((o) => {
    o.phase = 'idle'; o.timer = 1.5; o.stripe.material.opacity = 0;
    o.tag.visible = false; o.flames.forEach((f) => { f.visible = false; });
  });
}
