// Game session: states, player motion, scoring, hits, hiding, escape and catch.
import { STAGES, TRACK, TUNING, stageAt, stageName } from './config.js';

export function createSession() {
  return {
    mode: 'title',
    time: 0,
    runTime: 0,
    player: {
      x: 0, y: 0, z: 0, vy: 0, lane: 1, speed: 0,
      dashTimer: 0, dashCooldown: 0,
      slowed: false, slowTimer: 0,
      hidden: false, hideTimer: 0, hideX: 0, hideKind: '',
      stumbleTimer: 0, prevLaneDir: 0, decoyCooldown: 0,
    },
    farmerAI: null,
    score: 0,
    combo: 0,
    corn: 0,
    shaves: 0,
    sneaks: 0,
    wishbones: 0,
    lives: TUNING.lives,
    toast: null, toastTimer: 0, toastColor: '#ffcf3d',
    flash: null, flashTimer: 0, flashColor: '#ff2211',
    prompt: null,
    tally: null,
    events: [],
    throwTimer: 6.0,
  };
}

export function resetRun(s, ctx) {
  s.mode = 'run';
  s.runTime = 0;
  s.player.x = 0; s.player.y = 0; s.player.z = 0; s.player.vy = 0; s.player.lane = 1;
  s.player.dashTimer = 0; s.player.dashCooldown = 0;
  s.player.slowed = false; s.player.slowTimer = 0;
  s.player.hidden = false; s.player.hideTimer = 0; s.player.stumbleTimer = 0;
  s.player.prevLaneDir = 0; s.player.decoyCooldown = 0;
  ctx.farmer.position.set(-TRACK.startGap, 0, 0);
  ctx.farmer.rotation.y = 0;
  s.farmerAI = ctx.newFarmerAI();
  s.farmerAI.mode = 'chase';
  s.farmerAI.searchTimer = 0; s.farmerAI.lungeTimer = 0;
  s.score = 0; s.combo = 0; s.corn = 0; s.shaves = 0; s.sneaks = 0; s.wishbones = 0;
  s.lives = TUNING.lives;
  s.toast = null; s.toastTimer = 0; s.flash = null; s.flashTimer = 0;
  s.prompt = null; s.tally = null; s.events = [];
  s.throwTimer = 6.0;
  s.events.push({ type: 'start' });
}

function showToast(s, text, color = '#ffcf3d', dur = 1.6) {
  s.toast = text; s.toastColor = color; s.toastTimer = dur;
}

function showFlash(s, text, color = '#ff2211', dur = 1.2) {
  s.flash = text; s.flashColor = color; s.flashTimer = dur;
}

function computeScore(s) {
  return Math.floor(s.player.x) + s.corn * TUNING.cornScore
    + s.shaves * TUNING.shaveScore + s.sneaks * TUNING.sneakScore
    + s.wishbones * TUNING.wishboneScore;
}

function finishRun(s, escaped) {
  s.mode = escaped ? 'escaped' : 'caught';
  const run = computeScore(s);
  const timeBonus = escaped ? Math.max(0, 1200 - Math.floor(s.runTime * 5)) : 0;
  const featherBonus = escaped ? s.lives * TUNING.featherBonus : 0;
  const escape = escaped ? TUNING.escapeBonus : 0;
  s.tally = {
    run, escape, feathers: s.lives, featherBonus, timeBonus,
    total: run + escape + featherBonus + timeBonus,
  };
  s.score = s.tally.total;
  s.events.push({ type: escaped ? 'escape' : 'caught', tally: s.tally });
}

function applyHit(s, kind) {
  const p = s.player;
  if (p.stumbleTimer > 0 || p.hidden || s.mode !== 'run') return;
  s.lives -= 1;
  s.combo = 0;
  p.stumbleTimer = TUNING.stumbleTime;
  p.speed = 0;
  showFlash(s, kind === 'oven' ? 'BURNED!' : kind === 'knife' ? 'SLICED!' : 'OUCH!', '#ff2211');
  s.events.push({ type: 'hit', kind });
  if (s.lives <= 0) finishRun(s, false);
}

export function handleHazardEvent(s, ev) {
  switch (ev.type) {
    case 'corn':
      s.corn += 1; s.combo += 1;
      s.events.push({ type: 'pickup' });
      break;
    case 'wishbone':
      s.wishbones += 1; s.combo += 2;
      showToast(s, 'WISHBONE! +500', '#7ddc4a');
      s.events.push({ type: 'wishbone' });
      break;
    case 'shave':
      s.shaves += 1; s.combo += 1;
      showToast(s, 'CLOSE SHAVE! +700', '#ffcf3d');
      s.events.push({ type: 'shave' });
      break;
    case 'hit':
      applyHit(s, ev.kind);
      break;
    case 'slick':
      showToast(s, 'GRAVY SLICK!', '#ffb020');
      break;
    case 'oven-telegraph':
      s.events.push({ type: 'oven-telegraph' });
      break;
    case 'oven-blast':
      s.events.push({ type: 'roar' });
      break;
    default:
      break;
  }
}

export function updateSession(s, input, dt, ctx) {
  s.time += dt;
  if (s.toastTimer > 0) s.toastTimer -= dt;
  if (s.flashTimer > 0) s.flashTimer -= dt;
  const p = s.player;

  if (s.mode === 'title') {
    if (input.confirm) {
      resetRun(s, ctx);
      ctx.resetHazards();
    }
    return;
  }
  if (s.mode === 'caught' || s.mode === 'escaped') {
    if (input.restart || input.confirm) {
      resetRun(s, ctx);
      ctx.resetHazards();
    }
    return;
  }

  // Run mode.
  s.runTime += dt;
  if (p.stumbleTimer > 0) p.stumbleTimer -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.decoyCooldown > 0) p.decoyCooldown -= dt;
  if (p.slowTimer > 0) {
    p.slowTimer -= dt;
    if (p.slowTimer <= 0) p.slowed = false;
  }

  // Lane switching on direction edges.
  const dir = input.laneDir;
  if (dir !== 0 && p.prevLaneDir === 0 && !p.hidden) {
    p.lane = Math.max(0, Math.min(2, p.lane + dir));
  }
  p.prevLaneDir = dir;
  const targetZ = TRACK.lanes[p.lane];
  p.z += (targetZ - p.z) * Math.min(1, dt * 10);

  // Jump.
  if (input.jump && p.y === 0 && !p.hidden) {
    p.vy = TUNING.jumpVelocity;
    s.events.push({ type: 'jump' });
  }
  if (p.y > 0 || p.vy > 0) {
    p.vy -= TUNING.gravity * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) { p.y = 0; p.vy = 0; }
  }

  // Dash.
  if (input.dash && p.dashCooldown <= 0 && !p.hidden && p.stumbleTimer <= 0) {
    p.dashTimer = TUNING.dashTime;
    p.dashCooldown = TUNING.dashCooldown;
    s.events.push({ type: 'dash' });
  }
  if (p.dashTimer > 0) p.dashTimer -= dt;

  // Hide at a hide spot.
  s.prompt = null;
  if (!p.hidden) {
    const spot = ctx.hideSpots.find((sp) => Math.abs(p.x - sp.x) < 3.5);
    if (spot) s.prompt = `[E]  HIDE — ${spot.label}`;
    if (input.hide && spot) {
      p.hidden = true;
      p.hideTimer = TUNING.hideTime;
      p.hideX = spot.x;
      p.hideKind = spot.kind;
      p.z = spot.z;
      s.farmerAI.mode = 'search';
      s.farmerAI.searchTimer = TUNING.searchTime;
      showFlash(s, 'HIDDEN', '#7ddc4a', 1.0);
      s.events.push({ type: 'hide' });
    }
  } else {
    p.hideTimer -= dt;
    if (input.jump || input.dash || p.hideTimer <= 0) {
      const spotted = Math.abs(ctx.farmer.position.x - p.x) < 8;
      p.hidden = false;
      if (spotted) {
        s.farmerAI.mode = 'lunge';
        s.farmerAI.lungeTimer = TUNING.lungeTime;
        showFlash(s, 'SPOTTED!', '#ff2211');
        s.events.push({ type: 'spotted' });
      }
    }
  }

  // Decoy: a fake turkey that makes Grimsby stop and stare.
  if (input.decoy && p.decoyCooldown <= 0 && !p.hidden) {
    p.decoyCooldown = 4;
    s.farmerAI.mode = 'search';
    s.farmerAI.searchTimer = 2.0;
    s.events.push({ type: 'decoy', x: p.x - 2, z: p.z });
  }

  // Forward motion.
  let speed = TUNING.playerSpeed;
  if (p.dashTimer > 0) speed = TUNING.dashSpeed;
  if (p.slowed) speed *= 0.5;
  if (p.stumbleTimer > 0) speed = 0;
  if (p.hidden) speed = 0;
  p.speed = speed;
  p.x += speed * dt;

  // Farmer throws knives when close.
  const stageSpeed = STAGES[stageAt(p.x)].farmerSpeed;
  if (s.farmerAI.mode === 'chase') {
    s.throwTimer -= dt;
    const gap = p.x - ctx.farmer.position.x;
    if (s.throwTimer <= 0 && gap < 18 && gap > 2) {
      s.throwTimer = STAGES[stageAt(p.x)].knifeEvery;
      if (ctx.throwKnife()) s.events.push({ type: 'whoosh' });
    }
  }

  // Farmer AI.
  const caught = ctx.updateFarmer(s.farmerAI, ctx.farmer, p, dt, stageSpeed, (ev) => {
    if (ev === 'sneak') {
      s.sneaks += 1;
      showToast(s, `SNEAKED PAST! +${TUNING.sneakScore}`, '#7ddc4a');
      s.events.push({ type: 'sneak' });
    } else if (ev === 'lunge') {
      s.events.push({ type: 'lunge' });
    }
  });
  if (caught === 'caught') {
    finishRun(s, false);
    return;
  }

  // Hazards. (hazards.js emits (type, data); fold them into one event object here.)
  ctx.updateHazards(p, dt, (type, data) => handleHazardEvent(s, { type, ...data }));

  // Escape.
  if (p.x >= TRACK.escapeX) {
    finishRun(s, true);
    return;
  }

  s.score = computeScore(s);
}

export function hudView(s, opts = {}) {
  const p = s.player;
  const farmerLabel = s.farmerAI
    ? s.farmerAI.mode === 'search' ? 'SEARCHING'
    : s.farmerAI.mode === 'lunge' ? 'LUNGING!'
    : s.farmerAI.mode === 'gloat' ? 'TOO SLOW!'
    : 'CHASING'
    : 'CHASING';
  return {
    mode: s.mode,
    score: s.score,
    combo: s.combo,
    lives: Math.max(0, s.lives),
    stageIndex: stageAt(Math.max(0, p.x)),
    stageName: stageName(Math.max(0, p.x)),
    progress: Math.min(1, Math.max(0, p.x / TRACK.length)),
    farmerLabel,
    toast: s.toast,
    toastTimer: s.toastTimer,
    toastColor: s.toastColor,
    flash: s.flash,
    flashTimer: s.flashTimer,
    flashColor: s.flashColor,
    prompt: s.prompt,
    tally: s.tally,
    lite: !!opts.lite,
    endShift: opts.endShift || 0,
  };
}
