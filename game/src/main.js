// Bootstrap and frame loop: renderer, camera, wiring, shots, HUD, test hooks.
import * as THREE from 'three';
import { TRACK, TUNING, groundY } from './config.js';
import { createInput } from './input.js';
import { buildWorld } from './world.js';
import { createTurkey, animateTurkey } from './turkey.js';
import { createFarmer, createFarmerAI, updateFarmer } from './farmer.js';
import { buildHazards, updateHazards, throwKnife, resetHazards } from './hazards.js';
import { createAudio } from './audio.js';
import { createHUD } from './hud.js';
import { createSession, updateSession, hudView, handleHazardEvent } from './game-state.js';
import { applyShot } from './shots.js';
import { createTitleArt } from './title-art.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(-9, 4.6, 5.5);
camera.lookAt(7, 1.2, 0);
// The title backdrop is a child of the camera, so it renders only when the
// camera itself is in the scene graph.
const titleArt = createTitleArt(camera);
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xfff2d8, 0x8a5a34, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0a0, 1.4);
sun.position.set(-20, 30, 18);
scene.add(sun);

const world = buildWorld(scene);
const turkey = createTurkey();
scene.add(turkey);
const farmer = createFarmer();
farmer.position.set(-TRACK.startGap, 0, 0);
scene.add(farmer);
const hazards = buildHazards(scene, world);

// A spare turkey body for the Q decoy.
const decoy = createTurkey();
decoy.visible = false;
decoy.scale.setScalar(0.92);
scene.add(decoy);
let decoyTimer = 0;

const input = createInput();
const audio = createAudio();
const hud = createHUD(document.getElementById('hud'));
const session = createSession();
session.farmerAI = createFarmerAI();

const game = {
  scene, camera, renderer, session, turkey, farmer, hazards, world,
  shotExtras: [], liteHUD: false, endShift: 0,
};

const ctx = {
  farmer,
  newFarmerAI: createFarmerAI,
  resetHazards: () => resetHazards(hazards),
  hideSpots: world.hideSpots,
  throwKnife: () => throwKnife(hazards, farmer),
  updateFarmer: (ai, mesh, player, dt, speed, cb) => updateFarmer(ai, mesh, player, dt, speed, cb),
  updateHazards: (player, dt, emit) => updateHazards(hazards, player, farmer, dt, session.time, emit),
};

function playEvent(ev) {
  switch (ev.type) {
    case 'start': audio.gobble(); break;
    case 'jump': audio.jump(); break;
    case 'dash': audio.dash(); break;
    case 'whoosh': audio.whoosh(); break;
    case 'roar': audio.roar(); break;
    case 'oven-telegraph': break;
    case 'hit': audio.hit(); break;
    case 'pickup': audio.pickup(); break;
    case 'wishbone': audio.wishbone(); break;
    case 'shave': audio.pickup(); break;
    case 'sneak': audio.gobble(); break;
    case 'spotted': audio.sting(); break;
    case 'lunge': audio.sting(); break;
    case 'hide': break;
    case 'escape': audio.escape(); break;
    case 'caught': audio.caught(); break;
    case 'decoy':
      decoy.visible = true;
      decoy.position.set(ev.x, groundY(ev.x), ev.z);
      decoyTimer = 2.0;
      break;
    default: break;
  }
}

function syncMeshes() {
  const p = session.player;
  turkey.position.set(p.x, groundY(p.x) + p.y, p.z);
  farmer.position.y = groundY(farmer.position.x);
  if (!shotName) {
    turkey.rotation.y = p.hidden ? 0.3 : 0;
    animateTurkey(turkey, session.time, p.speed, p.hidden);
  }
  if (session.mode === 'escaped' && session.farmerAI) {
    session.farmerAI.mode = 'gloat';
  }
}

function followCamera() {
  const p = session.player;
  const gy = groundY(p.x);
  const tx = p.x - 9.5;
  const ty = gy + 4.8;
  const tz = 5.5 + p.z * 0.25;
  camera.position.x += (tx - camera.position.x) * 0.08;
  camera.position.y += (ty - camera.position.y) * 0.08;
  camera.position.z += (tz - camera.position.z) * 0.08;
  camera.lookAt(p.x + 6, gy + 1.1, p.z * 0.3);
}

let frames = 0;
let shotApplied = false;
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  frames += 1;

  // Title mode shows the painted chase art full-bleed: the live low-poly figures
  // and the world would double up with the painted farmer and turkey, so they
  // hide until the run starts.
  const isTitle = session.mode === 'title';
  titleArt.setVisible(isTitle);
  turkey.visible = !isTitle;
  farmer.visible = !isTitle;
  world.group.visible = !isTitle;
  hazards.group.visible = !isTitle;

  if (shotName) {
    if (!shotApplied) {
      const ok = applyShot(game, shotName);
      shotApplied = true;
      if (!ok) {
        document.title = 'unknown shot: ' + shotName;
      }
      syncMeshes();
      hud.draw(hudView(session, { lite: game.liteHUD, endShift: game.endShift }));
      renderer.render(scene, camera);
      // The title shot must wait for the painted backdrop to load, or the
      // capture would be an empty frame; the frame cap keeps a failed load
      // from hanging the shot forever.
      const artReady = shotName !== 'title' || titleArt.loaded || frames > 120;
      if (frames > 8 && artReady) window.__shotReady = true;
      return;
    }
    renderer.render(scene, camera);
    const artReady = shotName !== 'title' || titleArt.loaded || frames > 120;
    if (frames > 8 && artReady) window.__shotReady = true;
    return;
  }

  input.poll();
  if (input.confirm || input.restart || input.jump || input.dash) audio.unlock();
  updateSession(session, input, dt, ctx);
  session.events.forEach(playEvent);
  session.events = [];
  if (decoyTimer > 0) {
    decoyTimer -= dt;
    if (decoyTimer <= 0) decoy.visible = false;
  }
  syncMeshes();
  followCamera();
  hud.draw(hudView(session, { lite: false }));
  renderer.render(scene, camera);
  if (frames === 5) window.__shotReady = true;
}

window.__game = { session, game, input };
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  titleArt.fit();
});
animate();
