// World scenery: ground, sky, fences and one comic set-piece per stage.
import * as THREE from 'three';
import { STAGES, TRACK } from './config.js';
import { mulberry32, range } from './random.js';
import { makeTextTexture } from './textures.js';

const PALETTE = {
  pumpkin: 0xe8722a, pumpkinDark: 0xb5541a, leaf: 0x4d7a2e,
  barnRed: 0xa93226, barnRoof: 0x7c241a, hay: 0xd9a441, hayDark: 0xa87c2a,
  wood: 0x7a4a22, woodDark: 0x5a3418, cream: 0xf5e6c8,
  kitchenWall: 0xe8d9b8, tile: 0xcfd8dc, ovenBlack: 0x2b2b2e, steel: 0x9aa5ad,
  diningWood: 0x4a2c14, cloth: 0xf3ead2, gold: 0xd4a017, gravy: 0x6b4423,
  treeTrunk: 0x4a2c14, treeGreen: 0x2e5d23, treeOrange: 0xc96a1e,
};

function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  m.position.set(x, y, z);
  return m;
}

function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, seg),
    new THREE.MeshLambertMaterial({ color })
  );
  m.position.set(x, y, z);
  return m;
}

export function buildWorld(scene) {
  const world = { hideSpots: [], ovens: [], tables: [], group: new THREE.Group() };
  scene.add(world.group);
  const rng = mulberry32(20261128);

  // Sky dome colour + warm haze; ground in four stage bands.
  scene.background = new THREE.Color(0xf6c98a);
  scene.fog = new THREE.Fog(0xf2c184, 45, 160);
  STAGES.forEach((s) => {
    const g = new THREE.Mesh(
      new THREE.BoxGeometry(s.x1 - s.x0 + 2, 0.4, 17),
      new THREE.MeshLambertMaterial({ color: s.ground })
    );
    g.position.set((s.x0 + s.x1) / 2, -0.2, 0);
    world.group.add(g);
  });
  // Dirt track down the middle.
  const track = new THREE.Mesh(
    new THREE.BoxGeometry(TRACK.length + 120, 0.1, 8.6),
    new THREE.MeshLambertMaterial({ color: 0xc99a5b })
  );
  track.position.set(TRACK.length / 2, 0.05, 0);
  world.group.add(track);

  // Side fences along the whole route.
  for (let x = -20; x < TRACK.length + 40; x += 8) {
    [-7.6, 7.6].forEach((z) => {
      world.group.add(box(0.3, 1.1, 0.3, PALETTE.woodDark, x, 0.55, z));
    });
  }
  [-7.6, 7.6].forEach((z) => {
    const rail = box(TRACK.length + 60, 0.18, 0.18, PALETTE.wood, TRACK.length / 2, 1.0, z);
    world.group.add(rail);
    const rail2 = box(TRACK.length + 60, 0.18, 0.18, PALETTE.wood, TRACK.length / 2, 0.55, z);
    world.group.add(rail2);
  });

  buildPumpkinPatch(world, rng);
  buildBarn(world, rng);
  buildKitchen(world, rng);
  buildDiningHall(world, rng);
  buildWoods(world, rng);
  return world;
}

function buildPumpkinPatch(world, rng) {
  const g = world.group;
  // Pumpkin field: fat orange spheres with stems, both sides of the track.
  for (let i = 0; i < 46; i++) {
    const x = range(rng, 10, 390);
    const z = (rng() < 0.5 ? -1 : 1) * range(rng, 5.2, 7.6);
    const r = range(rng, 0.7, 1.5);
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshLambertMaterial({ color: rng() < 0.85 ? PALETTE.pumpkin : PALETTE.pumpkinDark })
    );
    p.scale.y = 0.82;
    p.position.set(x, r * 0.7, z);
    g.add(p);
    const stem = cyl(0.09, 0.13, 0.5, 0x3d5a1e, x, r * 1.45, z, 6);
    stem.rotation.z = 0.25;
    g.add(stem);
  }
  // Scarecrow watching the track.
  const sx = 210, sz = -6.4;
  g.add(cyl(0.09, 0.09, 3.4, PALETTE.woodDark, sx, 1.7, sz, 6));
  g.add(box(2.6, 0.22, 0.22, PALETTE.woodDark, sx, 2.4, sz));
  const torso = box(1.1, 1.2, 0.5, 0x7a5a8a, sx, 2.2, sz);
  g.add(torso);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xe8c98a })
  );
  head.position.set(sx, 3.1, sz);
  g.add(head);
  const hat = cyl(0.55, 0.62, 0.18, 0x8a6a2a, sx, 3.45, sz, 10);
  g.add(hat);
  g.add(cyl(0.3, 0.42, 0.4, 0x8a6a2a, sx, 3.6, sz, 10));
}

function buildBarn(world, rng) {
  const g = world.group;
  // Big red barn walls flanking the track at x 400-800.
  [-8.6, 8.6].forEach((z) => {
    g.add(box(400, 9, 1.2, PALETTE.barnRed, 600, 4.5, z));
    // Roof slab leaning over the track edge.
    const roof = box(402, 0.5, 4.5, PALETTE.barnRoof, 600, 9.2, z * 0.82);
    roof.rotation.x = z > 0 ? 0.35 : -0.35;
    g.add(roof);
    // White trim stripes.
    g.add(box(402, 0.35, 0.2, PALETTE.cream, 600, 6.2, z > 0 ? 8.0 : -8.0));
  });
  // Hay bales: one is the hide spot at x 558.
  const baleSpots = [[470, -5.4], [558, 0.9], [640, 5.6], [720, -5.2]];
  baleSpots.forEach(([x, z], i) => {
    const bale = cyl(1.1, 1.1, 2.4, i === 1 ? PALETTE.hay : PALETTE.hayDark, x, 1.1, z, 14);
    bale.rotation.x = Math.PI / 2;
    bale.rotation.z = i === 1 ? Math.PI / 2 : 0;
    g.add(bale);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.07, 6, 18),
      new THREE.MeshLambertMaterial({ color: 0x8a6a2a })
    );
    band.position.set(x, 1.1, z);
    band.rotation.y = Math.PI / 2;
    g.add(band);
  });
  world.hideSpots.push({ x: 558, z: 0.9, kind: 'hay pile', label: 'HAY PILE' });
  // Barn sign: "RED BARN — NO TURKEYS BEYOND THIS POINT".
  const signTex = makeTextTexture(['RED BARN', 'NO TURKEYS', 'BEYOND HERE'], { w: 512, h: 256, size: 56, bg: '#f5e6c8', border: '#7c241a' });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.6, 0.25),
    new THREE.MeshLambertMaterial({ map: signTex })
  );
  sign.position.set(560, 3.4, -7.8);
  g.add(sign);
  g.add(box(0.3, 1.6, 0.3, PALETTE.woodDark, 558.2, 1.4, -7.8));
  g.add(box(0.3, 1.6, 0.3, PALETTE.woodDark, 561.8, 1.4, -7.8));
  // Crates to jump.
  [[460, 3.2], [690, -3.2]].forEach(([x, z]) => {
    g.add(box(1.6, 1.6, 1.6, PALETTE.wood, x, 0.8, z));
    g.add(box(1.7, 0.18, 1.7, PALETTE.woodDark, x, 1.65, z));
  });
}

function buildKitchen(world, rng) {
  const g = world.group;
  // Kitchen walls + checker floor strip.
  [-8.6, 8.6].forEach((z) => {
    g.add(box(400, 8, 1.0, PALETTE.kitchenWall, 1000, 4, z));
  });
  for (let x = 800; x < 1200; x += 4) {
    for (let z = -4; z <= 4; z += 4) {
      if (((x / 4) + (z / 4)) % 2 === 0) {
        const tile = box(3.9, 0.06, 3.9, 0xe8e2d2, x + 2, 0.12, z);
        g.add(tile);
      }
    }
  }
  // Chalkboard menu: "THANKSGIVING MENU — TURKEY (1)".
  const boardTex = makeTextTexture(['THANKSGIVING', 'MENU', 'TURKEY — 1'], { w: 512, h: 256, size: 52, bg: '#2e3d33', fg: '#f5e6c8', border: '#7a4a22' });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 3.2, 0.2),
    new THREE.MeshLambertMaterial({ map: boardTex })
  );
  board.position.set(950, 4.2, -8.0);
  g.add(board);
  // Dining table with a pie at x 980.
  g.add(box(7, 0.5, 4.5, PALETTE.diningWood, 980, 1.0, 5.5));
  [[977, 3.6], [983, 3.6], [977, 7.4], [983, 7.4]].forEach(([x, z]) => {
    g.add(box(0.4, 1.0, 0.4, PALETTE.woodDark, x, 0.5, z));
  });
  const pie = cyl(1.1, 1.2, 0.35, 0xc96a1e, 980, 1.45, 5.5, 16);
  g.add(pie);
  // Knife rack on the kitchen wall.
  g.add(box(6, 2.2, 0.3, PALETTE.woodDark, 1050, 3.4, -8.0));
  // Long ovens: the kitchen's blast hazards (positions shared with hazards.js).
  world.ovens.push({ x: 983.5, z: 0, reach: 3.6, long: true });
  world.ovens.push({ x: 973.3, z: -3.2, reach: 3.0, long: true });
  world.hideSpots.push({ x: 1020, z: -5.4, kind: 'crate stack', label: 'CRATES' });
  g.add(box(2.2, 2.2, 2.2, PALETTE.wood, 1020, 1.1, -5.4));
  g.add(box(1.8, 1.4, 1.8, PALETTE.woodDark, 1020, 2.9, -5.4));
}

function buildDiningHall(world, rng) {
  const g = world.group;
  // Long dining table down the middle of the hall, place settings along it.
  g.add(box(360, 0.6, 6.5, PALETTE.diningWood, 1400, 1.1, 0));
  g.add(box(360, 0.25, 7.2, PALETTE.cloth, 1400, 1.45, 0));
  for (let x = 1230; x < 1570; x += 24) {
    [-2.6, 2.6].forEach((z) => {
      const plate = cyl(0.55, 0.55, 0.08, 0xf8f4e8, x, 1.6, z, 14);
      g.add(plate);
    });
    [-3.05, 3.05].forEach((z) => {
      const glass = cyl(0.16, 0.12, 0.5, 0xbfe3ea, x + 0.8, 1.85, z, 8);
      g.add(glass);
    });
  }
  // Gravy boat on the table edge.
  const boat = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 12, 8),
    new THREE.MeshLambertMaterial({ color: PALETTE.gravy })
  );
  boat.scale.set(1.4, 0.7, 0.8);
  boat.position.set(1330, 1.8, -2.9);
  g.add(boat);
  // Chandelier over the table.
  const chain = cyl(0.06, 0.06, 2.2, 0x3a3a3a, 1400, 8.4, 0, 6);
  g.add(chain);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.14, 8, 24),
    new THREE.MeshLambertMaterial({ color: PALETTE.gold })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(1400, 7.2, 0);
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const candle = cyl(0.09, 0.09, 0.5, 0xf8f4e8, 1400 + Math.cos(a) * 1.6, 7.5, Math.sin(a) * 1.6, 6);
    g.add(candle);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.4, 8),
      new THREE.MeshLambertMaterial({ color: 0xffb020, emissive: 0xff8800 })
    );
    flame.position.set(1400 + Math.cos(a) * 1.6, 7.9, Math.sin(a) * 1.6);
    g.add(flame);
  }
  // Final oven wall at the far end of the hall: three glowing doors.
  g.add(box(3, 9, 14, PALETTE.ovenBlack, 1596, 4.5, 0));
  [-3.5, 0, 3.5].forEach((z) => {
    const doorPanel = box(0.3, 3.4, 2.6, 0x1a1a1a, 1594.3, 2.4, z);
    g.add(doorPanel);
    const glow = box(0.15, 0.35, 2.2, 0xff6600, 1594.1, 3.6, z);
    g.add(glow);
    const handleBar = box(0.15, 0.18, 2.0, PALETTE.steel, 1594.1, 2.6, z);
    g.add(handleBar);
  });
  g.add(cyl(0.5, 0.6, 2.4, 0x555555, 1596, 10.2, -4, 8));
  g.add(cyl(0.5, 0.6, 2.4, 0x555555, 1596, 10.2, 4, 8));
  world.ovens.push({ x: 1552, z: 0, reach: 4.2, long: true });
  world.hideSpots.push({ x: 1350, z: 5.6, kind: 'sideboard', label: 'SIDEBOARD' });
  g.add(box(4, 2.4, 2, PALETTE.diningWood, 1350, 1.2, 5.6));
  // Back door: the escape.
  const door = box(0.4, 5.4, 3.6, 0x2e5d23, 1600.5, 2.7, 0);
  g.add(door);
  const doorTex = makeTextTexture(['BACK DOOR', '→ WOODS'], { w: 256, h: 128, size: 44, bg: '#2e5d23', fg: '#f5e6c8', border: '#d4a017' });
  const doorSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.5),
    new THREE.MeshLambertMaterial({ map: doorTex })
  );
  doorSign.position.set(1599.9, 4.2, 0);
  doorSign.rotation.y = -Math.PI / 2;
  g.add(doorSign);
}

function buildWoods(world, rng) {
  const g = world.group;
  // Whispering woods beyond the back door: purple night trees.
  for (let i = 0; i < 40; i++) {
    const x = range(rng, 1610, 1720);
    const z = (rng() < 0.5 ? -1 : 1) * range(rng, 6, 16);
    const h = range(rng, 5, 10);
    g.add(cyl(0.35, 0.5, h, PALETTE.treeTrunk, x, h / 2, z, 7));
    const top = new THREE.Mesh(
      new THREE.ConeGeometry(range(rng, 1.8, 3), range(rng, 3, 5.5), 8),
      new THREE.MeshLambertMaterial({ color: rng() < 0.5 ? PALETTE.treeGreen : PALETTE.treeOrange })
    );
    top.position.set(x, h + 1.5, z);
    g.add(top);
  }
  // Moon.
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xf8f0c8 })
  );
  moon.position.set(1680, 26, -14);
  g.add(moon);
}
