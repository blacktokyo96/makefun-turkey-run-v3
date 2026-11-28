// Shot director: stages each ?shot= scene as one readable poster, then freezes it.
import * as THREE from 'three';
import { TUNING, TRACK, groundY } from './config.js';
import { mulberry32, range } from './random.js';
import { makeLabelSprite } from './textures.js';
import { createTurkey } from './turkey.js';

function setRunState(game, opts) {
  const s = game.session;
  s.mode = 'run';
  s.runTime = opts.runTime ?? 120;
  s.player.x = opts.x;
  s.player.y = opts.y ?? 0;
  s.player.z = opts.z ?? 0;
  s.player.lane = opts.lane ?? 1;
  s.player.hidden = !!opts.hidden;
  s.score = opts.score ?? 4880;
  s.combo = opts.combo ?? 3;
  s.lives = opts.lives ?? 3;
  s.toast = opts.toast ?? null;
  s.toastTimer = opts.toast ? 2 : 0;
  s.toastColor = opts.toastColor || '#ffcf3d';
  s.flash = opts.flash ?? null;
  s.flashTimer = opts.flash ? 2 : 0;
  s.flashColor = opts.flashColor || '#ff2211';
  s.prompt = opts.prompt ?? null;
  game.turkey.position.set(s.player.x, groundY(s.player.x) + s.player.y, s.player.z);
  game.turkey.rotation.y = opts.turkeyRot ?? 0;
  game.farmer.position.set(opts.farmerX, groundY(opts.farmerX), opts.farmerZ ?? 0);
  game.farmer.rotation.y = opts.farmerRot ?? 0;
  game.farmer.userData.armL.rotation.x = opts.farmerArm ?? -1.2;
  game.camera.position.set(opts.cam[0], opts.cam[1], opts.cam[2]);
  game.camera.lookAt(opts.look[0], opts.look[1], opts.look[2]);
}

function seedConfetti(game, cx, cy, cz, seed) {
  const rng = mulberry32(seed);
  const colors = [0xffcf3d, 0xc22e1e, 0x7ddc4a, 0x4a90d9, 0xe8722a, 0xf5e6c8];
  for (let i = 0; i < 90; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const piece = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.2),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide })
    );
    piece.position.set(
      cx + side * range(rng, 1.5, 5.5),
      cy + range(rng, 0.5, 4.5),
      cz + range(rng, -2.5, 2.5)
    );
    piece.rotation.set(range(rng, 0, 3), range(rng, 0, 3), range(rng, 0, 3));
    game.scene.add(piece);
    game.shotExtras.push(piece);
  }
}

export function applyShot(game, name) {
  const s = game.session;
  game.shotExtras.forEach((o) => game.scene.remove(o));
  game.shotExtras = [];

  if (name === 'cover') {
    // Dining-hall climax, Pip-POV: the camera sits low and close beside Pip,
    // looking forward down the table — Pip is the biggest figure in frame,
    // Grimsby chases from behind-side with his knife, the oven blasts ahead.
    // (v3's camera sat behind the farmer, so at thumbnail size the farmer
    // read as the player. v4 puts Pip between the camera and the farmer.)
    setRunState(game, {
      x: 1540, y: 1.15, z: 0, lane: 1, score: 4880, combo: 4, lives: 3,
      toast: 'CLOSE SHAVE! +700', toastColor: '#ffcf3d',
      farmerX: 1535.5, farmerZ: -2.0, farmerArm: -2.6, farmerRot: 0.35,
      turkeyRot: 2.4,
      cam: [1535, 4.8, 10], look: [1543, 3.5, -0.8],
    });
    game.turkey.scale.setScalar(1.15);
    // One huge thrown knife frozen mid-air on a red telegraph stripe.
    const knife = game.hazards.thrown[0];
    knife.active = true;
    knife.mesh.visible = true;
    knife.mesh.position.set(1543.2, 2.6, 0.4);
    knife.mesh.rotation.set(0.2, 1.1, -0.9);
    knife.mesh.scale.setScalar(1.25);
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 2.4),
      new THREE.MeshBasicMaterial({ color: 0xff2211, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(1540, groundY(1540) + 0.12, 0);
    game.scene.add(stripe);
    game.shotExtras.push(stripe);
    // The final oven wall blasting: force the oven at x 1552 into blast.
    const oven = game.hazards.ovens.find((o) => o.x === 1552);
    if (oven) {
      oven.phase = 'blast';
      oven.timer = 99;
      oven.lane = 0;
      oven.stripe.position.z = 0;
      oven.stripe.material.opacity = 0.5;
      oven.tag.visible = true;
      oven.tag.position.set(1552, 4.6, 0);
      oven.flames.forEach((f) => { f.visible = true; });
    }
    game.liteHUD = true;
    return 'cover';
  }

  if (name === 'title') {
    // Live 3D title (the painted backdrop is gone): side-profile chase in the
    // pumpkin patch — Pip large in profile fleeing right, face 3/4 to camera,
    // Grimsby 5 m behind mid-lunge with his knife raised, a huge carving knife
    // frozen mid-air ahead of Pip. Camera low and close, farm behind.
    s.mode = 'title';
    s.time = 0;
    s.player.x = 34; s.player.z = -0.5;
    game.turkey.position.set(34, 0, -0.5);
    game.turkey.rotation.y = -0.4;
    game.turkey.scale.setScalar(1.15);
    game.farmer.position.set(24.5, 0, -0.5);
    game.farmer.rotation.y = 0.15;
    game.farmer.userData.armL.rotation.x = -2.6;
    game.camera.position.set(26, 4.5, 9.5);
    game.camera.lookAt(30, 3.5, -0.5);
    // A huge thrown knife frozen mid-air ahead of Pip, on a red telegraph stripe.
    const tknife = game.hazards.thrown[0];
    tknife.active = true;
    tknife.mesh.visible = true;
    tknife.mesh.position.set(35.5, 1.6, 0.6);
    tknife.mesh.rotation.set(0.2, 1.1, -0.9);
    tknife.mesh.scale.setScalar(1.4);
    const tstripe = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 2.0),
      new THREE.MeshBasicMaterial({ color: 0xff2211, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    tstripe.rotation.x = -Math.PI / 2;
    tstripe.position.set(33, 0.12, -0.5);
    game.scene.add(tstripe);
    game.shotExtras.push(tstripe);
    return 'title';
  }

  if (name === 'stealth') {
    // Barn hide: Pip peeking over the hay bale, Grimsby SEARCHING with a vision cone.
    setRunState(game, {
      x: 556, y: 0, z: 0.9, lane: 1, hidden: true, score: 3120, combo: 2, lives: 3,
      flash: 'HIDDEN', flashColor: '#7ddc4a',
      prompt: '[E]  SNEAK — WAIT FOR THE SEARCH TO PASS',
      farmerX: 550, farmerZ: 0.4, farmerArm: -0.4,
      turkeyRot: 0.5,
      cam: [554, 3.0, 8.0], look: [554, 1.2, 0.5],
    });
    game.turkey.scale.set(1.15, 0.85, 1.15);
    s.farmerAI.mode = 'search';
    s.farmerAI.searchTimer = 2.0;
    // Vision cone: translucent yellow wedge from Grimsby toward the bale.
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 9, 4, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd23d, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.rotation.z = -Math.PI / 2;
    cone.rotation.y = Math.PI / 4;
    cone.position.set(555.5, 1.4, 0.6);
    cone.scale.set(1, 1, 0.4);
    game.scene.add(cone);
    game.shotExtras.push(cone);
    const q = makeLabelSprite('?', { w: 128, h: 128, size: 96, fg: '#ffcf3d', scaleX: 1.0, scaleY: 1.0 });
    q.position.set(551, 4.4, 0.4);
    game.scene.add(q);
    game.shotExtras.push(q);
    return 'stealth';
  }

  if (name === 'escaped') {
    // End card: Pip in the woods left of the shifted tally, confetti, Grimsby gloating right.
    s.mode = 'escaped';
    s.runTime = 187;
    s.player.x = 1612;
    s.player.z = -7;
    s.lives = 3;
    s.tally = { run: 4880, escape: 2000, feathers: 3, featherBonus: 1500, timeBonus: 180, total: 8560 };
    s.score = 8560;
    game.turkey.position.set(1610, 0, -7);
    game.turkey.rotation.y = -0.4;
    game.turkey.scale.setScalar(1.15);
    game.farmer.position.set(1617, 0, 1.5);
    game.farmer.rotation.y = Math.PI;
    game.farmer.userData.armL.rotation.x = -2.4;
    game.camera.position.set(1605, 3.6, 3.0);
    game.camera.lookAt(1613, 1.5, -3);
    game.endShift = 130;
    seedConfetti(game, 1612, 1.5, -5, 4242);
    return 'escaped';
  }

  return null;
}
